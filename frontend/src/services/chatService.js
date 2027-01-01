import api from "./api";

export const startOrGetConversation = async (recipientId) => {
  const res = await api.post("/chat/conversations", { recipientId });
  return res.data;
};

export const listConversations = async () => {
  const res = await api.get("/chat/conversations");
  return res.data;
};

export const getMessages = async (conversationId, limit = 50) => {
  const res = await api.get(`/chat/conversations/${conversationId}/messages`, {
    params: { limit },
  });
  return res.data;
};

export const sendMessageRest = async (conversationId, content) => {
  const res = await api.post(`/chat/conversations/${conversationId}/messages`, { content });
  return res.data;
};

