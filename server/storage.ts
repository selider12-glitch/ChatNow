import { type ChatUser, type InsertChatUser, type ChatMessage, type InsertChatMessage } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Chat Users
  getChatUser(id: string): Promise<ChatUser | undefined>;
  getChatUserByUsername(username: string): Promise<ChatUser | undefined>;
  createChatUser(user: InsertChatUser): Promise<ChatUser>;
  updateChatUserStatus(username: string, isOnline: boolean): Promise<void>;
  getAllOnlineUsers(): Promise<ChatUser[]>;
  
  // Chat Messages
  addMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getRecentMessages(limit?: number): Promise<ChatMessage[]>;
  
  // Typing indicators
  setUserTyping(username: string, isTyping: boolean): Promise<void>;
  getTypingUsers(): Promise<string[]>;
}

export class MemStorage implements IStorage {
  private chatUsers: Map<string, ChatUser>;
  private messages: ChatMessage[];
  private typingUsers: Set<string>;

  constructor() {
    this.chatUsers = new Map();
    this.messages = [];
    this.typingUsers = new Set();
  }

  async getChatUser(id: string): Promise<ChatUser | undefined> {
    return this.chatUsers.get(id);
  }

  async getChatUserByUsername(username: string): Promise<ChatUser | undefined> {
    return Array.from(this.chatUsers.values()).find(
      (user) => user.username === username,
    );
  }

  async createChatUser(insertUser: InsertChatUser): Promise<ChatUser> {
    const id = randomUUID();
    const user: ChatUser = {
      ...insertUser,
      id,
      isOnline: true,
      lastSeen: Date.now(),
    };
    this.chatUsers.set(id, user);
    return user;
  }

  async updateChatUserStatus(username: string, isOnline: boolean): Promise<void> {
    const user = await this.getChatUserByUsername(username);
    if (user) {
      user.isOnline = isOnline;
      user.lastSeen = Date.now();
      this.chatUsers.set(user.id, user);
    }
  }

  async getAllOnlineUsers(): Promise<ChatUser[]> {
    return Array.from(this.chatUsers.values()).filter(user => user.isOnline);
  }

  async addMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      ...insertMessage,
      id,
      timestamp: Date.now(),
    };
    this.messages.push(message);
    // Keep only last 100 messages to prevent memory issues
    if (this.messages.length > 100) {
      this.messages = this.messages.slice(-100);
    }
    return message;
  }

  async getRecentMessages(limit: number = 50): Promise<ChatMessage[]> {
    return this.messages.slice(-limit);
  }

  async setUserTyping(username: string, isTyping: boolean): Promise<void> {
    if (isTyping) {
      this.typingUsers.add(username);
    } else {
      this.typingUsers.delete(username);
    }
  }

  async getTypingUsers(): Promise<string[]> {
    return Array.from(this.typingUsers);
  }
}

export const storage = new MemStorage();
