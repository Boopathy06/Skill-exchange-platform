import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, CheckCheck, MessageSquare, Send } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Avatar, Card, EmptyState, PageLoader } from "../../components/common/UI";
import { useAuth } from "../../context/AuthContext";
import {
  getMessages,
  listConversations,
  sendMessageRest,
} from "../../services/chatService";
import { getErrorMessage } from "../../services/api";
import { formatRelativeTime } from "../../utils/formatters";

export default function Messages() {
  const { user, socket, onlineUsers } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialConvoId = searchParams.get("conversation");

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(initialConvoId || null);
  const [messages, setMessages] = useState([]);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState(null);

  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const activeConvo = conversations.find((c) => c._id === activeId) || null;

  const loadConversations = useCallback(async () => {
    try {
      const res = await listConversations();
      const list = res?.data?.conversations || [];
      setConversations(list);
      if (!activeId && list.length > 0 && initialConvoId) {
        setActiveId(initialConvoId);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingConvos(false);
    }
  }, [activeId, initialConvoId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (initialConvoId) setActiveId(initialConvoId);
  }, [initialConvoId]);

  // Fetch messages when active conversation changes
  useEffect(() => {
    if (!activeId) return;
    let mounted = true;
    setLoadingMsgs(true);
    setTypingUser(null);

    getMessages(activeId, 80)
      .then((res) => {
        if (!mounted) return;
        setMessages(res?.data?.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c._id === activeId ? { ...c, unreadCount: 0 } : c))
        );
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => {
        if (mounted) setLoadingMsgs(false);
      });

    if (socket) {
      socket.emit("conversation:join", activeId);
      socket.emit("message:read", { conversationId: activeId });
    }

    return () => {
      mounted = false;
      if (socket) {
        socket.emit("conversation:leave", activeId);
      }
    };
  }, [activeId, socket]);

  // Subscribe to real-time socket events
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg) => {
      if (String(msg.conversation) === String(activeId)) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
        if (String(msg.sender?._id || msg.sender) !== String(user?._id)) {
          socket.emit("message:read", { conversationId: activeId });
        }
      }
    };

    const handleConvoUpdate = ({ conversationId, lastMessageText, lastMessageAt, unreadCount }) => {
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === conversationId);
        if (!exists) {
          loadConversations();
          return prev;
        }
        return prev
          .map((c) =>
            c._id === conversationId
              ? {
                  ...c,
                  lastMessageText,
                  lastMessageAt,
                  unreadCount:
                    conversationId === activeId
                      ? 0
                      : unreadCount !== undefined
                        ? unreadCount
                        : c.unreadCount,
                }
              : c
          )
          .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
      });
    };

    const handleTypingStart = ({ conversationId, userId, name }) => {
      if (conversationId === activeId && String(userId) !== String(user?._id)) {
        setTypingUser(name || "Typing");
      }
    };

    const handleTypingStop = ({ conversationId }) => {
      if (conversationId === activeId) setTypingUser(null);
    };

    const handleRead = ({ conversationId, readerId, readAt }) => {
      if (conversationId === activeId && String(readerId) !== String(user?._id)) {
        setMessages((prev) =>
          prev.map((m) =>
            String(m.sender?._id || m.sender) === String(user?._id)
              ? { ...m, readAt: m.readAt || readAt, readBy: [...new Set([...(m.readBy || []), readerId])] }
              : m
          )
        );
      }
    };

    socket.on("message:new", handleNewMessage);
    socket.on("conversation:updated", handleConvoUpdate);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);
    socket.on("message:read", handleRead);

    return () => {
      socket.off("message:new", handleNewMessage);
      socket.off("conversation:updated", handleConvoUpdate);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
      socket.off("message:read", handleRead);
    };
  }, [socket, activeId, user?._id, loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser]);

  const handleSelectConvo = (id) => {
    setActiveId(id);
    setSearchParams({ conversation: id });
  };

  const handleTextChange = (e) => {
    setText(e.target.value);
    if (!socket || !activeId) return;
    socket.emit("typing:start", { conversationId: activeId });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing:stop", { conversationId: activeId });
    }, 1500);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || !activeId) return;
    setText("");
    setSending(true);

    if (socket && socket.connected) {
      socket.emit("typing:stop", { conversationId: activeId });
      socket.emit("message:send", { conversationId: activeId, content }, (ack) => {
        setSending(false);
        if (!ack?.ok) {
          toast.error(ack?.message || "Failed to send message.");
          setText(content);
        }
      });
    } else {
      try {
        const res = await sendMessageRest(activeId, content);
        setMessages((prev) =>
          prev.some((m) => m._id === res.data.message._id) ? prev : [...prev, res.data.message]
        );
      } catch (err) {
        toast.error(getErrorMessage(err));
        setText(content);
      } finally {
        setSending(false);
      }
    }
  };

  const isPeerOnline = (peer) => {
    if (!peer?._id) return false;
    return onlineUsers.has(String(peer._id)) || Boolean(peer.isOnline);
  };

  return (
    <DashboardLayout
      title="Messages"
      subtitle="Coordinate sessions and exchange ideas in real time."
    >
      {loadingConvos ? (
        <PageLoader />
      ) : (
        <Card className="overflow-hidden grid md:grid-cols-12 h-[calc(100vh-220px)] min-h-[520px]">
          {/* Conversations List */}
          <div
            className={`md:col-span-4 border-r border-slate-200 flex flex-col bg-white ${
              activeId ? "hidden md:flex" : "flex"
            }`}
          >
            <div className="px-4 py-3.5 border-b border-slate-100">
              <p className="text-sm font-bold text-[#1E293B]">
                Conversations ({conversations.length})
              </p>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {conversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#64748B]">
                  No conversations yet. Message a teacher from any skill listing or after an exchange request is accepted.
                </div>
              ) : (
                conversations.map((c) => {
                  const peer = c.otherUser;
                  const active = c._id === activeId;
                  return (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => handleSelectConvo(c._id)}
                      className={`w-full px-4 py-3.5 flex items-center gap-3 text-left transition cursor-pointer ${
                        active ? "bg-[#174F48]/8" : "hover:bg-slate-50"
                      }`}
                    >
                      <Avatar
                        src={peer?.avatar}
                        name={peer?.fullName || peer?.username}
                        size="md"
                        online={isPeerOnline(peer)}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#1E293B] truncate">
                            {peer?.fullName || peer?.username || "User"}
                          </p>
                          <span className="text-[11px] text-[#64748B] shrink-0">
                            {formatRelativeTime(c.lastMessageAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-xs text-[#64748B] truncate">
                            {c.lastMessageText || "Start the conversation"}
                          </p>
                          {c.unreadCount > 0 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#FF6B1A] text-white shrink-0">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Chat Pane */}
          <div
            className={`md:col-span-8 flex flex-col bg-[#F7F8F5] ${
              !activeId ? "hidden md:flex" : "flex"
            }`}
          >
            {!activeConvo ? (
              <div className="flex-1 flex items-center justify-center">
                <EmptyState
                  icon={MessageSquare}
                  title="Select a conversation"
                  description="Choose a peer on the left to view message history and chat live."
                />
              </div>
            ) : (
              <>
                <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(null);
                      setSearchParams({});
                    }}
                    className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <Avatar
                    src={activeConvo.otherUser?.avatar}
                    name={activeConvo.otherUser?.fullName || activeConvo.otherUser?.username}
                    size="sm"
                    online={isPeerOnline(activeConvo.otherUser)}
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/profile/${activeConvo.otherUser?._id}`}
                      className="text-sm font-bold text-[#1E293B] hover:text-[#174F48] truncate block"
                    >
                      {activeConvo.otherUser?.fullName || activeConvo.otherUser?.username}
                    </Link>
                    <p className="text-[11px] text-[#64748B]">
                      {typingUser
                        ? `${typingUser} is typing...`
                        : isPeerOnline(activeConvo.otherUser)
                          ? "Online now"
                          : "Offline"}
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                  {loadingMsgs ? (
                    <PageLoader message="Loading messages..." />
                  ) : messages.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-[#64748B]">
                      No messages yet. Say hello to start planning your exchange!
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = String(msg.sender?._id || msg.sender) === String(user?._id);
                      const isRead =
                        isMine &&
                        (msg.readBy?.length > 1 || Boolean(msg.readAt));
                      return (
                        <div
                          key={msg._id}
                          className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm shadow-xs ${
                              isMine
                                ? "bg-[#174F48] text-white rounded-br-sm"
                                : "bg-white text-[#1E293B] border border-slate-200/80 rounded-bl-sm"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words leading-relaxed">
                              {msg.content}
                            </p>
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                                isMine ? "text-white/70" : "text-slate-400"
                              }`}
                            >
                              <span>
                                {new Date(msg.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                              {isMine && (
                                <CheckCheck
                                  className={`w-3.5 h-3.5 ${
                                    isRead ? "text-[#FF6B1A]" : "text-white/60"
                                  }`}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    value={text}
                    onChange={handleTextChange}
                    placeholder="Type a message..."
                    maxLength={3000}
                    className="flex-1 px-4 py-2.5 text-sm bg-[#F7F8F5] border border-slate-200 rounded-xl focus:bg-white focus:border-[#236B5E] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!text.trim() || sending}
                    className="w-11 h-11 rounded-xl bg-[#174F48] text-white flex items-center justify-center hover:bg-[#236B5E] disabled:opacity-50 transition cursor-pointer shrink-0"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </Card>
      )}
    </DashboardLayout>
  );
}

