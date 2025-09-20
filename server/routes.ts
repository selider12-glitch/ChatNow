import type { Express } from "express";
import { createServer, type Server } from "http";
import { Server as SocketIOServer } from "socket.io";
import { storage } from "./storage";
import { insertChatUserSchema, insertChatMessageSchema } from "@shared/schema";

interface ConnectedUser {
  socketId: string;
  username: string;
  avatar: string;
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Map to track connected users by socket ID
  const connectedUsers = new Map<string, ConnectedUser>();

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Handle user joining the chat
    socket.on("join", async (data: { username: string; avatar: string }) => {
      try {
        const validation = insertChatUserSchema.parse(data);
        
        // Check if user already exists
        let user = await storage.getChatUserByUsername(validation.username);
        if (!user) {
          user = await storage.createChatUser(validation);
        } else {
          // Update user as online
          await storage.updateChatUserStatus(validation.username, true);
        }

        // Store connection info
        connectedUsers.set(socket.id, {
          socketId: socket.id,
          username: validation.username,
          avatar: validation.avatar
        });

        // Send system message about user joining
        const joinMessage = await storage.addMessage({
          type: "sys",
          text: `${validation.username} se unió al chat`,
          user: "system",
        });
        
        // Send recent messages to the new user
        const recentMessages = await storage.getRecentMessages(20);
        socket.emit("chat:history", recentMessages);
        
        // Broadcast join message to all users
        io.emit("chat:message", joinMessage);
        
        // Send updated user list to all clients
        const onlineUsers = await storage.getAllOnlineUsers();
        io.emit("users:list", onlineUsers);
        
        console.log(`${validation.username} joined the chat`);
      } catch (error) {
        console.error("Error in join:", error);
        socket.emit("error", "Error joining chat");
      }
    });

    // Handle text messages
    socket.on("chat:text", async (text: string) => {
      try {
        const user = connectedUsers.get(socket.id);
        if (!user) {
          socket.emit("error", "Please join the chat first");
          return;
        }

        if (!text || text.trim().length === 0) {
          return;
        }

        const messageData = {
          type: "text" as const,
          text: text.trim(),
          user: user.username,
          avatar: user.avatar,
        };

        const validation = insertChatMessageSchema.parse(messageData);
        const message = await storage.addMessage(validation);
        
        // Broadcast message to all connected users
        io.emit("chat:message", message);
        
        console.log(`Message from ${user.username}: ${text}`);
      } catch (error) {
        console.error("Error in chat:text:", error);
        socket.emit("error", "Error sending message");
      }
    });

    // Handle image messages
    socket.on("chat:image", async (data: { imageData: string; imageName: string; text?: string }) => {
      try {
        const user = connectedUsers.get(socket.id);
        if (!user) {
          socket.emit("error", "Please join the chat first");
          return;
        }

        if (!data.imageData || !data.imageName) {
          socket.emit("error", "Invalid image data");
          return;
        }

        // Basic validation for image data (should be a data URL)
        if (!data.imageData.startsWith('data:image/')) {
          socket.emit("error", "Invalid image format");
          return;
        }

        // Check image size (limit to ~2MB base64, which is about 1.5MB actual image)
        if (data.imageData.length > 2 * 1024 * 1024) {
          socket.emit("error", "Image too large (max 1.5MB)");
          return;
        }

        const messageData = {
          type: "image" as const,
          text: data.text || "",
          imageData: data.imageData,
          imageName: data.imageName,
          user: user.username,
          avatar: user.avatar,
        };

        const validation = insertChatMessageSchema.parse(messageData);
        const message = await storage.addMessage(validation);
        
        // Broadcast message to all connected users
        io.emit("chat:message", message);
        
        console.log(`Image from ${user.username}: ${data.imageName}`);
      } catch (error) {
        console.error("Error in chat:image:", error);
        socket.emit("error", "Error sending image");
      }
    });

    // Handle typing indicators
    socket.on("chat:typing", async (isTyping: boolean) => {
      try {
        const user = connectedUsers.get(socket.id);
        if (!user) return;

        await storage.setUserTyping(user.username, isTyping);
        const typingUsers = await storage.getTypingUsers();
        
        // Broadcast typing status to all users
        io.emit("chat:typing", typingUsers);
      } catch (error) {
        console.error("Error in chat:typing:", error);
      }
    });

    // Handle user disconnection
    socket.on("disconnect", async () => {
      try {
        const user = connectedUsers.get(socket.id);
        if (user) {
          // Update user as offline
          await storage.updateChatUserStatus(user.username, false);
          
          // Remove from typing if they were typing
          await storage.setUserTyping(user.username, false);
          
          // Remove from connected users
          connectedUsers.delete(socket.id);
          
          // Send system message about user leaving
          const leaveMessage = await storage.addMessage({
            type: "sys",
            text: `${user.username} salió del chat`,
            user: "system",
          });
          
          // Broadcast leave message
          io.emit("chat:message", leaveMessage);
          
          // Send updated user list
          const onlineUsers = await storage.getAllOnlineUsers();
          io.emit("users:list", onlineUsers);
          
          // Update typing indicators
          const typingUsers = await storage.getTypingUsers();
          io.emit("chat:typing", typingUsers);
          
          console.log(`${user.username} disconnected`);
        }
      } catch (error) {
        console.error("Error in disconnect:", error);
      }
    });
  });

  return httpServer;
}
