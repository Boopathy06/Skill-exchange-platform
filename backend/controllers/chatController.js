const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const User = require("../models/User");
const ExchangeRequest = require("../models/ExchangeRequest");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { getSocketIO, createNotification } = require("../services/notificationService");

// POST /api/chat/conversations
const startOrGetConversation = asyncHandler(async (req, res) => {
  const { recipientId } = req.body;
  if (!recipientId) {
    throw new ApiError(400, "Recipient ID is required.");
  }
  if (String(recipientId) === String(req.user._id)) {
    throw new ApiError(400, "You cannot start a conversation with yourself.");
  }

  const recipient = await User.findById(recipientId).select("username fullName avatar status isVerified");
  if (!recipient || recipient.status !== "active" || !recipient.isVerified) {
    throw new ApiError(404, "User not found or unavailable.");
  }

  const participantKey = Conversation.buildKey(req.user._id, recipient._id);
  let convo = await Conversation.findOne({ participantKey })
    .populate("participants", "username fullName avatar isOnline lastSeenAt")
    .populate("lastMessage");

  if (!convo) {
    // Allow messaging if users share a request/session OR when contacting an active teacher
    const existingReq = await ExchangeRequest.findOne({
      $or: [
        { sender: req.user._id, receiver: recipient._id },
        { sender: recipient._id, receiver: req.user._id },
      ],
    }).select("_id");

    convo = await Conversation.create({
      participants: [req.user._id, recipient._id],
      participantKey,
      relatedRequest: existingReq?._id || null,
      unreadCounts: {
        [String(req.user._id)]: 0,
        [String(recipient._id)]: 0,
      },
    });
    convo = await Conversation.findById(convo._id)
      .populate("participants", "username fullName avatar isOnline lastSeenAt")
      .populate("lastMessage");
  }

  res.status(200).json({
    success: true,
    data: { conversation: convo },
  });
});

// GET /api/chat/conversations
const listConversations = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  const convos = await Conversation.find({ participants: req.user._id })
    .populate("participants", "username fullName avatar isOnline lastSeenAt experienceLevel")
    .populate("lastMessage")
    .sort({ lastMessageAt: -1 })
    .lean();

  const formatted = convos.map((c) => {
    const otherUser = (c.participants || []).find((p) => String(p._id) !== userId) || null;
    const unreadCountsObj = c.unreadCounts || {};
    const unreadCount =
      unreadCountsObj instanceof Map
        ? unreadCountsObj.get(userId) || 0
        : unreadCountsObj[userId] || 0;
    return {
      ...c,
      otherUser,
      unreadCount,
    };
  });

  res.status(200).json({ success: true, data: { conversations: formatted } });
});

// GET /api/chat/conversations/:id/messages
const getMessages = asyncHandler(async (req, res) => {
  const convo = await Conversation.findById(req.params.id);
  if (!convo) throw new ApiError(404, "Conversation not found.");

  const userId = String(req.user._id);
  if (!convo.participants.some((p) => String(p) === userId)) {
    throw new ApiError(403, "You are not a participant in this conversation.");
  }

  const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 50));
  const messages = await Message.find({ conversation: convo._id })
    .populate("sender", "username fullName avatar")
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  // Mark unread messages as read
  const readAt = new Date();
  await Message.updateMany(
    { conversation: convo._id, recipient: req.user._id, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id }, $set: { readAt } }
  );

  convo.unreadCounts.set(userId, 0);
  await convo.save();

  const io = getSocketIO();
  if (io) {
    io.to(`conversation:${convo._id}`).emit("message:read", {
      conversationId: String(convo._id),
      readerId: userId,
      readAt,
    });
  }

  res.status(200).json({
    success: true,
    data: { messages: messages.reverse() },
  });
});

// POST /api/chat/conversations/:id/messages
const sendMessage = asyncHandler(async (req, res) => {
  const content = String(req.body.content || "").trim();
  if (!content) throw new ApiError(400, "Message cannot be empty.");
  if (content.length > 3000) throw new ApiError(400, "Message is too long (max 3000 characters).");

  const convo = await Conversation.findById(req.params.id);
  if (!convo) throw new ApiError(404, "Conversation not found.");

  const userId = String(req.user._id);
  if (!convo.participants.some((p) => String(p) === userId)) {
    throw new ApiError(403, "You are not a participant in this conversation.");
  }

  const recipientId = convo.participants.find((p) => String(p) !== userId);
  const message = await Message.create({
    conversation: convo._id,
    sender: req.user._id,
    recipient: recipientId,
    content,
    readBy: [req.user._id],
  });

  const currentUnread = Number(convo.unreadCounts.get(String(recipientId)) || 0);
  convo.lastMessage = message._id;
  convo.lastMessageAt = message.createdAt;
  convo.lastMessageText = content.slice(0, 120);
  convo.unreadCounts.set(String(recipientId), currentUnread + 1);
  await convo.save();

  const populated = await Message.findById(message._id).populate(
    "sender",
    "username fullName avatar"
  );

  const io = getSocketIO();
  if (io) {
    io.to(`conversation:${convo._id}`).emit("message:new", populated);
    io.to(`user:${String(recipientId)}`).emit("conversation:updated", {
      conversationId: String(convo._id),
      lastMessage: populated,
      lastMessageAt: convo.lastMessageAt,
      lastMessageText: convo.lastMessageText,
      unreadCount: currentUnread + 1,
    });
    io.to(`user:${userId}`).emit("conversation:updated", {
      conversationId: String(convo._id),
      lastMessage: populated,
      lastMessageAt: convo.lastMessageAt,
      lastMessageText: convo.lastMessageText,
    });
  }

  await createNotification({
    recipient: recipientId,
    actor: req.user._id,
    type: "new_message",
    title: "New message",
    message: `${req.user.fullName || req.user.username}: ${content.slice(0, 80)}`,
    link: `/messages?conversation=${convo._id}`,
    metadata: { conversationId: convo._id },
  });

  res.status(201).json({
    success: true,
    data: { message: populated },
  });
});

module.exports = {
  startOrGetConversation,
  listConversations,
  getMessages,
  sendMessage,
};

