import api from "./api";

export const listNotifications = async (limit = 30) => {
  const res = await api.get("/notifications", { params: { limit } });
  return res.data;
};

export const markNotificationRead = async (id) => {
  const res = await api.patch(`/notifications/${id}/read`);
  return res.data;
};

export const markAllNotificationsRead = async () => {
  const res = await api.patch("/notifications/read-all");
  return res.data;
};

export const deleteNotification = async (id) => {
  const res = await api.delete(`/notifications/${id}`);
  return res.data;
};

export const createReview = async (data) => {
  const res = await api.post("/reviews", data);
  return res.data;
};

export const getReviewsForUser = async (userId) => {
  const res = await api.get(`/reviews/user/${userId}`);
  return res.data;
};

export const submitReport = async (data) => {
  const res = await api.post("/reports", data);
  return res.data;
};

