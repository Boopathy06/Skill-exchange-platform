import api from "./api";

export const createRequest = async (data) => {
  const res = await api.post("/requests", data);
  return res.data;
};

export const listSentRequests = async (status = "") => {
  const res = await api.get("/requests/sent", { params: status ? { status } : {} });
  return res.data;
};

export const listReceivedRequests = async (status = "") => {
  const res = await api.get("/requests/received", { params: status ? { status } : {} });
  return res.data;
};

export const updateRequestStatus = async (id, status, responseNote = "") => {
  const res = await api.patch(`/requests/${id}/status`, { status, responseNote });
  return res.data;
};

