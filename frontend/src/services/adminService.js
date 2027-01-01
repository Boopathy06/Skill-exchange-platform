import api from "./api";

export const getAdminOverview = async () => {
  const res = await api.get("/admin/overview");
  return res.data;
};

export const getAdminUsers = async (params = {}) => {
  const res = await api.get("/admin/users", { params });
  return res.data;
};

export const updateAdminUserStatus = async (id, status, reason = "") => {
  const res = await api.patch(`/admin/users/${id}/status`, { status, reason });
  return res.data;
};

export const deleteAdminUser = async (id) => {
  const res = await api.delete(`/admin/users/${id}`);
  return res.data;
};

export const getAdminSkills = async (params = {}) => {
  const res = await api.get("/admin/skills", { params });
  return res.data;
};

export const moderateAdminSkill = async (id, moderationStatus, moderationNote = "") => {
  const res = await api.patch(`/admin/skills/${id}/moderate`, {
    moderationStatus,
    moderationNote,
  });
  return res.data;
};

export const createAdminCategory = async (data) => {
  const res = await api.post("/admin/categories", data);
  return res.data;
};

export const updateAdminCategory = async (id, data) => {
  const res = await api.patch(`/admin/categories/${id}`, data);
  return res.data;
};

export const getAdminReports = async (status = "") => {
  const res = await api.get("/admin/reports", { params: status ? { status } : {} });
  return res.data;
};

export const updateAdminReport = async (id, status, adminNote = "") => {
  const res = await api.patch(`/admin/reports/${id}`, { status, adminNote });
  return res.data;
};

