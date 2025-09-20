import { z } from "zod";

// Chat User (simplified - no password needed for this chat)
export const chatUserSchema = z.object({
  id: z.string(),
  username: z.string().min(1).max(50),
  avatar: z.string(), // base64 data URL
  isOnline: z.boolean().default(true),
  lastSeen: z.number(), // timestamp
});

export const insertChatUserSchema = chatUserSchema.omit({ id: true, isOnline: true, lastSeen: true });

// Chat Message
export const chatMessageSchema = z.object({
  id: z.string(),
  type: z.enum(["text", "sys", "image"]), // text, system, or image message
  text: z.string().optional(), // optional for image messages
  imageData: z.string().optional(), // base64 image data for image messages
  imageName: z.string().optional(), // original filename for image messages
  user: z.string(), // username
  avatar: z.string().optional(), // sender avatar
  timestamp: z.number(), // timestamp
});

export const insertChatMessageSchema = chatMessageSchema.omit({ id: true, timestamp: true });

// Typing indicator
export const typingIndicatorSchema = z.object({
  username: z.string(),
  isTyping: z.boolean(),
});

export type ChatUser = z.infer<typeof chatUserSchema>;
export type InsertChatUser = z.infer<typeof insertChatUserSchema>;
export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type TypingIndicator = z.infer<typeof typingIndicatorSchema>;

// Legacy user schema (keeping for compatibility)
export const userSchema = z.object({
  id: z.string(),
  username: z.string(),
  password: z.string(),
});

export const insertUserSchema = userSchema.omit({ id: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = z.infer<typeof userSchema>;
