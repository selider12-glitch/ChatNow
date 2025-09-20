import { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

interface ChatUser {
  id: string;
  username: string;
  avatar: string;
  isOnline: boolean;
  lastSeen: number;
}

interface ChatMessage {
  id: string;
  type: "text" | "sys" | "image";
  text?: string;
  imageData?: string;
  imageName?: string;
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
      return saved === "dark";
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
  const imageInputRef = useRef<HTMLInputElement>(null);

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
        <rect width='100%' height='100%' fill='#FF4500'/>
        <text x='50%' y='58%' font-size='64' text-anchor='middle' fill='white' font-family='Inter' font-weight='700'>${initial}</text>
      </svg>
    `;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svgString)}`;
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
      setMessages(prev => {
        // Avoid duplicates by checking if message already exists
        if (prev.find(m => m.id === message.id)) {
          return prev;
        }
        return [...prev, message];
      });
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

  const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !socket) return;

    if (!file.type.startsWith("image/")) {
      alert("Por favor selecciona una imagen");
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      alert("Imagen demasiado grande (máximo 1.5MB)");
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageData = e.target?.result as string;
        if (imageData) {
          socket.emit("chat:image", {
            imageData,
            imageName: file.name,
            text: messageInput.trim() || undefined
          });
          setMessageInput("");
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error reading image:", error);
      alert("Error al procesar la imagen");
    }

    // Reset file input
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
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

  const esc = (s: string) => {
    return String(s).replace(/[&<>"]/g, (m) => {
      const map: { [key: string]: string } = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
      };
      return map[m];
    });
  };

  if (showOnboard) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm grid place-items-center">
        <div className="w-full max-w-md bg-sidebar-light dark:bg-sidebar-dark rounded-2xl p-6 border border-border-light dark:border-border-dark">
          <h3 className="text-lg font-semibold mb-4">Bienvenido a Ciro</h3>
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
                <img 
                  className="w-16 h-16 rounded-full object-cover bg-primary/10"
                  src={avatarPreview}
                  alt="avatar"
                />
                <span className="absolute -bottom-1 -right-1 bg-primary text-white rounded-full p-1 material-icons" style={{fontSize: '16px'}}>
                  edit
                </span>
              </label>
              <div className="flex-1">
                <label className="text-sm text-muted-light dark:text-muted-dark">Tu nombre</label>
                <input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="mt-1 w-full rounded-md bg-background-light dark:bg-[#2a2b2e] border border-border-light dark:border-border-dark px-3 py-2 focus:ring-primary focus:border-primary"
                  placeholder="Ej. Eliver"
                  data-testid="input-username"
                />
              </div>
            </div>
            <button type="submit" className="w-full py-2 rounded-lg bg-primary text-white hover:bg-primary/90" data-testid="button-join-chat">
              Entrar al chat
            </button>
            <p className="text-xs text-muted-light dark:text-muted-dark">
              Puedes cambiar tu avatar más tarde recargando la página.
            </p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="font-display bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark">
      <div className="flex h-screen">
        {/* SIDEBAR IZQUIERDA */}
        <aside className="w-64 bg-sidebar-light dark:bg-sidebar-dark flex-shrink-0 flex flex-col border-r border-border-light dark:border-border-dark">
          <div className="p-4 flex items-center justify-between border-b border-border-light dark:border-border-dark">
            <div className="flex items-center">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">C</div>
              <span className="ml-2 font-bold text-lg">Ciro</span>
            </div>
            <button 
              onClick={toggleTheme}
              className="text-muted-light dark:text-muted-dark hover:text-text-light dark:hover:text-text-dark" 
              title="Tema"
              data-testid="button-theme-toggle"
            >
              <span className="material-icons">dark_mode</span>
            </button>
          </div>

          {/* Perfil propio */}
          <div className="p-4 border-b border-border-light dark:border-border-dark">
            <div className="flex items-center">
              <div className="relative">
                <img 
                  alt="Me" 
                  className="w-10 h-10 rounded-full object-cover bg-primary/20" 
                  src={avatar}
                />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-sidebar-light dark:ring-sidebar-dark"></span>
              </div>
              <div className="ml-2">
                <p className="text-sm font-semibold" data-testid="text-my-username">{username}</p>
                <p className="text-xs text-muted-light dark:text-muted-dark">
                  {isConnected ? "Conectado" : "Desconectado"}
                </p>
              </div>
            </div>
          </div>

          {/* Usuarios conectados */}
          <div className="px-4 pt-4">
            <div className="flex items-center justify-between px-2 text-xs font-semibold text-muted-light dark:text-muted-dark uppercase tracking-wider">
              <span>Usuarios</span>
            </div>
            <ul className="mt-3 space-y-1 max-h-[55vh] overflow-y-auto nice-scroll" data-testid="list-users">
              {users.map((user) => (
                <li
                  key={user.id}
                  className="flex items-center gap-2 px-2 py-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                  data-testid={`user-item-${user.username}`}
                >
                  <div className="relative">
                    <img 
                      className="w-7 h-7 rounded-full object-cover" 
                      src={user.avatar} 
                      alt={esc(user.username)}
                    />
                    <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-green-500 ring-2 ring-sidebar-light dark:ring-sidebar-dark"></span>
                  </div>
                  <span className="text-sm">{esc(user.username)}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* PANEL CENTRAL */}
        <section className="flex-1 flex flex-col">
          <header className="flex items-center justify-between p-4 border-b border-border-light dark:border-border-dark">
            <div className="flex items-center">
              <span className="font-bold text-muted-light dark:text-muted-dark text-xl leading-none">#</span>
              <span className="ml-2 text-text-light dark:text-text-dark font-semibold">General</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-primary h-4" data-testid="text-typing">
                {typingUsers.length > 0 && 
                  typingUsers.filter(u => u !== username).length > 0 &&
                  `${typingUsers.filter(u => u !== username).join(", ")} está escribiendo...`
                }
              </span>
              <button className="text-muted-light dark:text-muted-dark hover:text-text-light dark:hover:text-text-dark">
                <span className="material-icons">search</span>
              </button>
              <button className="text-muted-light dark:text-muted-dark hover:text-text-light dark:hover:text-text-dark">
                <span className="material-icons">more_horiz</span>
              </button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-6 nice-scroll" data-testid="messages-container">
            <div className="text-center text-[11px] text-muted-light dark:text-muted-dark my-2">
              Bienvenido al chat global
            </div>
            
            {messages.map((message) => {
              if (message.type === "sys") {
                return (
                  <div
                    key={message.id}
                    className="text-center text-[11px] text-muted-light dark:text-muted-dark my-2"
                    data-testid={`message-system-${message.id}`}
                  >
                    {message.text} • {formatTime(message.timestamp)}
                  </div>
                );
              }

              const isMyMessage = message.user === username;
              
              if (isMyMessage) {
                return (
                  <div key={message.id} className="flex justify-end mb-4" data-testid={`message-${message.id}`}>
                    <div className="bubble bg-primary text-white rounded-2xl rounded-br-sm px-4 py-3 shadow border border-black/10">
                      {message.type === "image" && message.imageData && (
                        <div className="mb-2">
                          <img 
                            src={message.imageData} 
                            alt={message.imageName || "Imagen"}
                            className="max-w-xs max-h-64 rounded-lg object-cover"
                          />
                          {message.imageName && (
                            <div className="text-[10px] text-white/60 mt-1">{message.imageName}</div>
                          )}
                        </div>
                      )}
                      {message.text && (
                        <div className="leading-relaxed">{esc(message.text)}</div>
                      )}
                      <div className="text-[10px] text-white/80 text-right mt-1">
                        {formatTime(message.timestamp)}
                      </div>
                    </div>
                  </div>
                );
              } else {
                return (
                  <div key={message.id} className="flex items-start gap-2 mb-4" data-testid={`message-${message.id}`}>
                    <div>
                      <div className="text-xs text-muted-light dark:text-muted-dark mb-1">
                        {esc(message.user)}
                      </div>
                      <div className="bubble bg-sidebar-light dark:bg-[#303338] rounded-2xl rounded-bl-sm px-3 py-3 border border-border-light dark:border-border-dark">
                        {message.type === "image" && message.imageData && (
                          <div className="mb-2">
                            <img 
                              src={message.imageData} 
                              alt={message.imageName || "Imagen"}
                              className="max-w-xs max-h-64 rounded-lg object-cover"
                            />
                            {message.imageName && (
                              <div className="text-[10px] text-muted-light dark:text-muted-dark mt-1">{message.imageName}</div>
                            )}
                          </div>
                        )}
                        {message.text && (
                          <div className="leading-relaxed">{esc(message.text)}</div>
                        )}
                        <div className="text-[10px] text-muted-light dark:text-muted-dark text-right mt-1">
                          {formatTime(message.timestamp)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }
            })}
            <div ref={messagesEndRef} />
          </main>

          <footer className="p-4">
            <div className="bg-sidebar-light dark:bg-sidebar-dark rounded-lg px-4 pt-2">
              <form onSubmit={handleSendMessage} className="flex items-center">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  data-testid="input-image"
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="mr-2 p-1.5 rounded-md text-muted-light dark:text-muted-dark hover:text-text-light dark:hover:text-text-dark hover:bg-gray-100 dark:hover:bg-gray-700"
                  title="Enviar imagen"
                  data-testid="button-image"
                >
                  <span className="material-icons">image</span>
                </button>
                <input
                  value={messageInput}
                  onChange={(e) => {
                    setMessageInput(e.target.value);
                    handleTyping();
                  }}
                  className="flex-grow bg-transparent border-none focus:ring-0 text-sm placeholder-muted-light dark:placeholder-muted-dark pl-0"
                  placeholder="Escribe un mensaje…"
                  type="text"
                  autoComplete="off"
                  data-testid="input-message"
                />
                <button 
                  type="submit"
                  className="ml-2 p-1.5 rounded-md bg-primary text-white hover:bg-primary/90" 
                  title="Enviar"
                  data-testid="button-send"
                >
                  <span className="material-icons">send</span>
                </button>
              </form>
            </div>
          </footer>
        </section>

        {/* SIDEBAR DERECHA (información) */}
        <aside className="w-80 bg-sidebar-light dark:bg-sidebar-dark flex-shrink-0 border-l border-border-light dark:border-border-dark hidden md:flex md:flex-col">
          <header className="p-4 flex items-center justify-between border-b border-border-light dark:border-border-dark">
            <h2 className="font-semibold">Group Detail</h2>
            <button className="text-muted-light dark:text-muted-dark hover:text-text-light dark:hover:text-text-dark">
              <span className="material-icons">close</span>
            </button>
          </header>
          <div className="flex-1 p-4 text-sm text-muted-light dark:text-muted-dark">
            <p>Comparte mensajes en tiempo real. Tu avatar y estado se muestran a todos.</p>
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
    </div>
  );
}