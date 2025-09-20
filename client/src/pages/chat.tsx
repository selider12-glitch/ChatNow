import { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Moon, Sun, Send, Search, MoreHorizontal, Edit, X } from "lucide-react";

interface ChatUser {
  id: string;
  username: string;
  avatar: string;
  isOnline: boolean;
  lastSeen: number;
}

interface ChatMessage {
  id: string;
  type: "text" | "sys";
  text: string;
  user: string;
  avatar?: string;
  timestamp: number;
}

export default function ChatPage() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [showOnboard, setShowOnboard] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("ciro_theme");
      return saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    }
    return false;
  });

  // User data
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");

  // Chat data
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [typingUsers, setTypingUsers] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<NodeJS.Timeout>();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Theme effect
  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    localStorage.setItem("ciro_theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  // Socket connection
  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [socket]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Selecciona una imagen");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Imagen > 5MB");
      return;
    }

    setAvatarFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setAvatarPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const generateDefaultAvatar = (name: string): string => {
    const initial = name.charAt(0).toUpperCase() || "U";
    const svgString = `
      <svg xmlns='http://www.w3.org/2000/svg' width='128' height='128'>
        <rect width='100%' height='100%' fill='hsl(217, 91%, 60%)'/>
        <text x='50%' y='58%' font-size='64' text-anchor='middle' fill='white' font-family='Inter, sans-serif' font-weight='700'>${initial}</text>
      </svg>
    `;
    return `data:image/svg+xml;base64,${btoa(svgString)}`;
  };

  const handleJoinChat = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const finalUsername = nameInput.trim() || "Anónimo";
    let finalAvatar = avatarPreview;
    
    if (!finalAvatar) {
      finalAvatar = generateDefaultAvatar(finalUsername);
    }

    setUsername(finalUsername);
    setAvatar(finalAvatar);

    // Initialize socket connection
    const newSocket = io({ autoConnect: false });
    
    newSocket.on("connect", () => {
      setIsConnected(true);
      newSocket.emit("join", { username: finalUsername, avatar: finalAvatar });
    });

    newSocket.on("disconnect", () => {
      setIsConnected(false);
    });

    newSocket.on("users:list", (userList: ChatUser[]) => {
      setUsers(userList);
    });

    newSocket.on("chat:message", (message: ChatMessage) => {
      setMessages(prev => [...prev, message]);
    });

    newSocket.on("chat:history", (history: ChatMessage[]) => {
      setMessages(history);
    });

    newSocket.on("chat:typing", (typingList: string[]) => {
      setTypingUsers(typingList);
    });

    newSocket.on("error", (error: string) => {
      console.error("Socket error:", error);
      alert(`Error: ${error}`);
    });

    setSocket(newSocket);
    newSocket.connect();
    setShowOnboard(false);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = messageInput.trim();
    if (!text || !socket) return;

    socket.emit("chat:text", text);
    setMessageInput("");
  };

  const handleTyping = () => {
    if (!socket) return;
    
    socket.emit("chat:typing", true);
    
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit("chat:typing", false);
    }, 900);
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (showOnboard) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm grid place-items-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <h3 className="text-lg font-semibold">Bienvenido a Ciro</h3>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoinChat} className="space-y-4">
              <div className="flex items-center gap-4">
                <label className="relative cursor-pointer">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                    data-testid="input-avatar"
                  />
                  <Avatar className="w-16 h-16">
                    <AvatarImage src={avatarPreview} />
                    <AvatarFallback className="bg-primary/10">
                      {nameInput ? nameInput[0]?.toUpperCase() : "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 bg-primary text-white rounded-full p-1">
                    <Edit className="w-4 h-4" />
                  </div>
                </label>
                <div className="flex-1">
                  <label className="text-sm text-muted-foreground">Tu nombre</label>
                  <Input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Ej. Eliver"
                    className="mt-1"
                    data-testid="input-username"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" data-testid="button-join-chat">
                Entrar al chat
              </Button>
              <p className="text-xs text-muted-foreground">
                Puedes cambiar tu avatar más tarde recargando la página.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      {/* SIDEBAR IZQUIERDA */}
      <aside className="w-64 bg-sidebar flex-shrink-0 flex flex-col border-r border-sidebar-border">
        <div className="p-4 flex items-center justify-between border-b border-sidebar-border">
          <div className="flex items-center">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">
              C
            </div>
            <span className="ml-2 font-bold text-lg">Ciro</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            title="Tema"
            data-testid="button-theme-toggle"
          >
            {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
        </div>

        {/* Perfil propio */}
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center">
            <div className="relative">
              <Avatar className="w-10 h-10">
                <AvatarImage src={avatar} />
                <AvatarFallback>{username[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-status-online ring-2 ring-sidebar"></span>
            </div>
            <div className="ml-2">
              <p className="text-sm font-semibold" data-testid="text-my-username">{username}</p>
              <p className="text-xs text-muted-foreground">
                {isConnected ? "Conectado" : "Desconectado"}
              </p>
            </div>
          </div>
        </div>

        {/* Usuarios conectados */}
        <div className="px-4 pt-4 flex-1">
          <div className="flex items-center justify-between px-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            <span>Usuarios</span>
            <Badge variant="secondary" className="text-xs">{users.length}</Badge>
          </div>
          <ul className="mt-3 space-y-1 max-h-[55vh] overflow-y-auto" data-testid="list-users">
            {users.map((user) => (
              <li
                key={user.id}
                className="flex items-center gap-2 px-2 py-2 rounded hover-elevate"
                data-testid={`user-item-${user.username}`}
              >
                <div className="relative">
                  <Avatar className="w-7 h-7">
                    <AvatarImage src={user.avatar} />
                    <AvatarFallback className="text-xs">
                      {user.username[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className={`absolute bottom-0 right-0 h-2 w-2 rounded-full ring-2 ring-sidebar ${
                    user.isOnline ? "bg-status-online" : "bg-status-offline"
                  }`}></span>
                </div>
                <span className="text-sm truncate">{user.username}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* PANEL CENTRAL */}
      <section className="flex-1 flex flex-col">
        <header className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center">
            <span className="font-bold text-muted-foreground text-xl leading-none">#</span>
            <span className="ml-2 font-semibold">General</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-primary h-4" data-testid="text-typing">
              {typingUsers.length > 0 && (
                `${typingUsers.filter(u => u !== username).join(", ")} está escribiendo...`
              )}
            </span>
            <Button variant="ghost" size="icon">
              <Search className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6" data-testid="messages-container">
          <div className="text-center text-xs text-muted-foreground my-2">
            Bienvenido al chat global
          </div>
          
          {messages.map((message) => {
            if (message.type === "sys") {
              return (
                <div
                  key={message.id}
                  className="text-center text-xs text-muted-foreground my-2"
                  data-testid={`message-system-${message.id}`}
                >
                  {message.text} • {formatTime(message.timestamp)}
                </div>
              );
            }

            const isMyMessage = message.user === username;
            
            return (
              <div
                key={message.id}
                className={`flex mb-4 ${isMyMessage ? "justify-end" : "items-start gap-2"}`}
                data-testid={`message-${message.id}`}
              >
                {isMyMessage ? (
                  <div className="max-w-[78%] bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-4 py-3 shadow border border-black/10">
                    <div className="leading-relaxed">{message.text}</div>
                    <div className="text-xs opacity-80 text-right mt-1">
                      {formatTime(message.timestamp)}
                    </div>
                  </div>
                ) : (
                  <>
                    <Avatar className="w-8 h-8 mt-1">
                      <AvatarImage src={message.avatar} />
                      <AvatarFallback className="text-xs">
                        {message.user[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="text-xs text-muted-foreground mb-1">
                        {message.user}
                      </div>
                      <div className="max-w-[78%] bg-card rounded-2xl rounded-bl-sm px-3 py-3 border border-card-border">
                        <div className="leading-relaxed">{message.text}</div>
                        <div className="text-xs text-muted-foreground text-right mt-1">
                          {formatTime(message.timestamp)}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </main>

        <footer className="p-4">
          <Card>
            <CardContent className="p-2">
              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <Input
                  value={messageInput}
                  onChange={(e) => {
                    setMessageInput(e.target.value);
                    handleTyping();
                  }}
                  placeholder="Escribe un mensaje…"
                  className="border-none focus-visible:ring-0 bg-transparent"
                  data-testid="input-message"
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  disabled={!messageInput.trim()}
                  data-testid="button-send"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>
        </footer>
      </section>

      {/* SIDEBAR DERECHA */}
      <aside className="w-80 bg-sidebar flex-shrink-0 border-l border-sidebar-border hidden md:flex md:flex-col">
        <header className="p-4 flex items-center justify-between border-b border-sidebar-border">
          <h2 className="font-semibold">Group Detail</h2>
          <Button variant="ghost" size="icon">
            <X className="h-5 w-5" />
          </Button>
        </header>
        <div className="flex-1 p-4 text-sm text-muted-foreground">
          <p>
            Comparte mensajes en tiempo real. Tu avatar y estado se muestran a todos.
          </p>
          <div className="mt-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider">Estadísticas</div>
            <div className="text-xs">
              <div>Usuarios conectados: {users.length}</div>
              <div>Mensajes totales: {messages.length}</div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}