import api from "./api";

export const createSession = async (data) => {
  const res = await api.post("/sessions", data);
  return res.data;
};

export const listSessions = async (params = {}) => {
  const res = await api.get("/sessions", { params });
  return res.data;
};

export const rescheduleSession = async (id, data) => {
  const res = await api.patch(`/sessions/${id}/reschedule`, data);
  return res.data;
};

export const cancelSession = async (id, reason = "") => {
  const res = await api.patch(`/sessions/${id}/cancel`, { reason });
  return res.data;
};

export const completeSession = async (id) => {
  const res = await api.patch(`/sessions/${id}/complete`);
  return res.data;
};

