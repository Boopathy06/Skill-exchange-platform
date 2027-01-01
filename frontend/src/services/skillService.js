import api from "./api";

export const getCategories = async (params = {}) => {
  const res = await api.get("/skills/categories", { params });
  return res.data;
};

export const listSkills = async (params = {}) => {
  const res = await api.get("/skills", { params });
  return res.data;
};

export const listMySkills = async () => {
  const res = await api.get("/skills/mine");
  return res.data;
};

export const listBookmarks = async () => {
  const res = await api.get("/skills/bookmarks");
  return res.data;
};

export const getSkillById = async (id) => {
  const res = await api.get(`/skills/${id}`);
  return res.data;
};

export const createSkill = async (data) => {
  const res = await api.post("/skills", data);
  return res.data;
};

export const updateSkill = async (id, data) => {
  const res = await api.put(`/skills/${id}`, data);
  return res.data;
};

export const deleteSkill = async (id) => {
  const res = await api.delete(`/skills/${id}`);
  return res.data;
};

export const toggleBookmark = async (id) => {
  const res = await api.post(`/skills/${id}/bookmark`);
  return res.data;
};

export const uploadSkillImages = async (id, files) => {
  const formData = new FormData();
  Array.from(files).forEach((file) => formData.append("images", file));
  const res = await api.post(`/skills/${id}/images`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const removeSkillImage = async (id, imageId) => {
  const res = await api.delete(`/skills/${id}/images/${imageId}`);
  return res.data;
};

