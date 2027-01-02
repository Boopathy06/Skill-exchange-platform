import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { toast } from "sonner";
import { fetchMe, loginUser, logoutUser, googleLogin } from "../services/authService";
import { listNotifications } from "../services/notificationService";
import { updateMyProfile } from "../services/userService";

const AuthContext = createContext(null);

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.DEV ? "http://localhost:5000" : "");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("sb_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("sb_token") || null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(() => new Set());
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [latestNotification, setLatestNotification] = useState(null);

  const persistAuth = useCallback((newToken, newUser) => {
    if (newToken) {
      localStorage.setItem("sb_token", newToken);
      setToken(newToken);
    }
    if (newUser) {
      localStorage.setItem("sb_user", JSON.stringify(newUser));
      setUser(newUser);
    }
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem("sb_token");
    localStorage.removeItem("sb_user");
    setToken(null);
    setUser(null);
    setUnreadNotifications(0);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetchMe();
      if (res?.data?.user) {
        localStorage.setItem("sb_user", JSON.stringify(res.data.user));
        setUser(res.data.user);
        return res.data.user;
      }
    } catch {
      clearAuth();
    }
    return null;
  }, [clearAuth]);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const res = await listNotifications(5);
      setUnreadNotifications(res?.data?.unreadCount || 0);
    } catch {
      // silent
    }
  }, []);

  // Verify existing session on mount
  useEffect(() => {
    let active = true;
    const init = async () => {
      const storedToken = localStorage.getItem("sb_token");
      if (!storedToken) {
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await fetchMe();
        if (active && res?.data?.user) {
          setUser(res.data.user);
          localStorage.setItem("sb_user", JSON.stringify(res.data.user));
          refreshUnreadCount();
        }
      } catch {
        if (active) clearAuth();
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [clearAuth, refreshUnreadCount]);

  // Listen for global 401 unauthorized events
  useEffect(() => {
    const handler = () => {
      clearAuth();
    };
    window.addEventListener("sb:unauthorized", handler);
    return () => window.removeEventListener("sb:unauthorized", handler);
  }, [clearAuth]);

  // Socket.IO connection bound to authenticated user
  useEffect(() => {
    if (!user?._id || !token || !SOCKET_URL) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const s = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
    });

    s.on("users:online", (ids) => {
      setOnlineUsers(new Set(ids || []));
    });

    s.on("user:status", ({ userId, isOnline }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        if (isOnline) next.add(userId);
        else next.delete(userId);
        return next;
      });
    });

    s.on("notification:new", (notification) => {
      setLatestNotification(notification);
      if (notification?.title) {
        toast(notification.title, {
          description: notification.message,
        });
      }
    });

    s.on("notification:unreadCount", ({ count }) => {
      setUnreadNotifications(count || 0);
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id, token]);

  const login = useCallback(
    async (credentials) => {
      const res = await loginUser(credentials);
      persistAuth(res.data.token, res.data.user);
      refreshUnreadCount();
      return res.data.user;
    },
    [persistAuth, refreshUnreadCount]
  );

  const loginWithGoogle = useCallback(
    async (credential) => {
      const res = await googleLogin(credential);
      persistAuth(res.data.token, res.data.user);
      refreshUnreadCount();
      return res.data.user;
    },
    [persistAuth, refreshUnreadCount]
  );

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // proceed clearing client session
    }
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
    clearAuth();
    toast.success("Signed out successfully.");
  }, [clearAuth, socket]);

  const updateUserState = useCallback((updatedUser) => {
    if (!updatedUser) return;
    setUser(updatedUser);
    localStorage.setItem("sb_user", JSON.stringify(updatedUser));
  }, []);

  const switchMode = useCallback(
    async (mode) => {
      if (!["student", "teacher"].includes(mode)) return;
      try {
        const res = await updateMyProfile({ preferredMode: mode });
        if (res?.data?.user) updateUserState(res.data.user);
      } catch {
        // Optimistic update still helpful for navigation
        if (user) updateUserState({ ...user, preferredMode: mode });
      }
    },
    [updateUserState, user]
  );

  const value = {
    user,
    token,
    loading,
    socket,
    onlineUsers,
    unreadNotifications,
    latestNotification,
    setUnreadNotifications,
    refreshUnreadCount,
    login,
    loginWithGoogle,
    logout,
    refreshUser,
    updateUserState,
    switchMode,
    isAuthenticated: Boolean(user && token),
    isAdmin: user?.role === "admin",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

