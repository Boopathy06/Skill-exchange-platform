import api from "./api";

export const updateMyProfile = async (data) => {
  const res = await api.put("/users/me", data);
  return res.data;
};

export const uploadMyAvatar = async (file) => {
  const formData = new FormData();
  formData.append("image", file);
  const res = await api.post("/users/me/avatar", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const listTeachers = async (params = {}) => {
  const res = await api.get("/users/teachers", { params });
  return res.data;
};

export const getRecommendations = async (limit = 6) => {
  const res = await api.get("/users/recommendations", { params: { limit } });
  return res.data;
};

export const getStudentDashboard = async () => {
  const res = await api.get("/users/dashboard/student");
  return res.data;
};

export const getTeacherDashboard = async () => {
  const res = await api.get("/users/dashboard/teacher");
  return res.data;
};

export const getPublicProfile = async (id) => {
  const res = await api.get(`/users/${id}`);
  return res.data;
};

