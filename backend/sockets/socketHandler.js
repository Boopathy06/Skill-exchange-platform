const { verifyToken } = require("../utils/generateToken");
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { createNotification } = require("../services/notificationService");

const onlineUsers = new Map(); // userId -> Set<socketId>

const parseCookieToken = (cookieHeader = "") => {
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === "sb_token") {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
};

const registerSocketHandlers = (io) => {
  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token;
      if (!token && socket.handshake.headers?.authorization?.startsWith("Bearer ")) {
        token = socket.handshake.headers.authorization.slice(7).trim();
      }
      if (!token && socket.handshake.headers?.cookie) {
        token = parseCookieToken(socket.handshake.headers.cookie);
      }
      if (!token) {
        return next(new Error("Authentication required"));
      }
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select("_id username fullName role status isVerified");
      if (!user || user.status !== "active" || !user.isVerified) {
        return next(new Error("Unauthorized user"));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = String(socket.user._id);
    socket.join(`user:${userId}`);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
      await User.findByIdAndUpdate(userId, { isOnline: true, lastSeenAt: new Date() });
      io.emit("user:status", { userId, isOnline: true, lastSeenAt: new Date() });
    }
    onlineUsers.get(userId).add(socket.id);

    // Provide initial online user ids
    socket.emit("users:online", Array.from(onlineUsers.keys()));

    socket.on("conversation:join", async (conversationId) => {
      if (!conversationId) return;
      try {
        const convo = await Conversation.findById(conversationId).select("participants");
        if (convo && convo.participants.some((p) => String(p) === userId)) {
          socket.join(`conversation:${conversationId}`);
        }
      } catch (_) {}
    });

    socket.on("conversation:leave", (conversationId) => {
      if (conversationId) {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    socket.on("typing:start", async ({ conversationId }) => {
      if (!conversationId) return;
      const convo = await Conversation.findById(conversationId).select("participants").lean();
      if (!convo || !convo.participants.some((p) => String(p) === userId)) return;
      socket.to(`conversation:${conversationId}`).emit("typing:start", {
        conversationId,
        userId,
        name: socket.user.fullName || socket.user.username,
      });
    });

    socket.on("typing:stop", ({ conversationId }) => {
      if (!conversationId) return;
      socket.to(`conversation:${conversationId}`).emit("typing:stop", {
        conversationId,
        userId,
      });
    });

    socket.on("message:send", async ({ conversationId, content }, callback) => {
      try {
        const trimmed = String(content || "").trim();
        if (!conversationId || !trimmed || trimmed.length > 3000) {
          if (typeof callback === "function") callback({ ok: false, message: "Invalid message" });
          return;
        }

        const convo = await Conversation.findById(conversationId);
        if (!convo || !convo.participants.some((p) => String(p) === userId)) {
          if (typeof callback === "function") callback({ ok: false, message: "Forbidden" });
          return;
        }

        const recipientId = convo.participants.find((p) => String(p) !== userId);
        if (!recipientId) {
          if (typeof callback === "function") callback({ ok: false, message: "Recipient missing" });
          return;
        }

        const message = await Message.create({
          conversation: convo._id,
          sender: socket.user._id,
          recipient: recipientId,
          content: trimmed,
          readBy: [socket.user._id],
        });

        const currentUnread = Number(convo.unreadCounts.get(String(recipientId)) || 0);
        convo.lastMessage = message._id;
        convo.lastMessageAt = message.createdAt;
        convo.lastMessageText = trimmed.slice(0, 120);
        convo.unreadCounts.set(String(recipientId), currentUnread + 1);
        await convo.save();

        const populated = await Message.findById(message._id).populate(
          "sender",
          "username fullName avatar"
        );

        io.to(`conversation:${conversationId}`).emit("message:new", populated);
        io.to(`user:${String(recipientId)}`).emit("conversation:updated", {
          conversationId,
          lastMessage: populated,
          lastMessageAt: convo.lastMessageAt,
          lastMessageText: convo.lastMessageText,
          unreadCount: currentUnread + 1,
        });
        io.to(`user:${userId}`).emit("conversation:updated", {
          conversationId,
          lastMessage: populated,
          lastMessageAt: convo.lastMessageAt,
          lastMessageText: convo.lastMessageText,
        });

        await createNotification({
          recipient: recipientId,
          actor: socket.user._id,
          type: "new_message",
          title: "New message",
          message: `${socket.user.fullName || socket.user.username}: ${trimmed.slice(0, 80)}`,
          link: `/messages?conversation=${conversationId}`,
          metadata: { conversationId },
        });

        if (typeof callback === "function") {
          callback({ ok: true, message: populated });
        }
      } catch (error) {
        console.error("Socket message error:", error.message);
        if (typeof callback === "function") callback({ ok: false, message: "Failed to send message" });
      }
    });

    socket.on("message:read", async ({ conversationId }) => {
      try {
        if (!conversationId) return;
        const convo = await Conversation.findById(conversationId);
        if (!convo || !convo.participants.some((p) => String(p) === userId)) return;

        const readAt = new Date();
        await Message.updateMany(
          {
            conversation: convo._id,
            recipient: socket.user._id,
            readBy: { $ne: socket.user._id },
          },
          {
            $addToSet: { readBy: socket.user._id },
            $set: { readAt },
          }
        );

        convo.unreadCounts.set(userId, 0);
        await convo.save();

        io.to(`conversation:${conversationId}`).emit("message:read", {
          conversationId,
          readerId: userId,
          readAt,
        });
      } catch (_) {}
    });

    socket.on("disconnect", async () => {
      const set = onlineUsers.get(userId);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) {
          onlineUsers.delete(userId);
          const lastSeenAt = new Date();
          await User.findByIdAndUpdate(userId, { isOnline: false, lastSeenAt });
          io.emit("user:status", { userId, isOnline: false, lastSeenAt });
        }
      }
    });
  });
};

const isUserOnline = (userId) => onlineUsers.has(String(userId));

module.exports = { registerSocketHandlers, isUserOnline };

