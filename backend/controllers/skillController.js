const mongoose = require("mongoose");
const Skill = require("../models/Skill");
const SkillCategory = require("../models/SkillCategory");
const Bookmark = require("../models/Bookmark");
const Review = require("../models/Review");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { uploadBuffer, deleteUploadedFile } = require("../services/uploadService");

const slugify = (str) =>
  String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Ensure default categories exist on first query
const ensureDefaultCategories = async () => {
  const count = await SkillCategory.countDocuments();
  if (count === 0) {
    const defaults = SkillCategory.DEFAULT_CATEGORIES.map((name) => ({
      name,
      slug: slugify(name),
      description: `Learn and teach ${name} skills with peers.`,
      isActive: true,
    }));
    await SkillCategory.insertMany(defaults, { ordered: false }).catch(() => {});
  }
};

// GET /api/skills/categories
const listCategories = asyncHandler(async (req, res) => {
  await ensureDefaultCategories();
  const includeInactive = req.user?.role === "admin" && req.query.all === "true";
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await SkillCategory.find(filter).sort({ name: 1 }).lean();

  const counts = await Skill.aggregate([
    { $match: { isActive: true, moderationStatus: "approved" } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const data = categories.map((cat) => ({
    ...cat,
    skillCount: countMap.get(String(cat._id)) || 0,
  }));

  res.status(200).json({ success: true, data: { categories: data } });
});

// GET /api/skills
const listSkills = asyncHandler(async (req, res) => {
  await ensureDefaultCategories();
  const {
    search = "",
    category = "",
    proficiency = "",
    minRating = "",
    minExperience = "",
    teachingMode = "",
    availability = "",
    location = "",
    sort = "newest",
    page = 1,
    limit = 12,
    teacher = "",
  } = req.query;

  const filter = {
    isActive: true,
    moderationStatus: "approved",
  };

  if (teacher && mongoose.isValidObjectId(teacher)) {
    filter.teacher = teacher;
  }

  if (category) {
    if (mongoose.isValidObjectId(category)) {
      filter.category = category;
    } else {
      filter.categoryName = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }
  }

  if (proficiency) {
    filter.proficiency = proficiency;
  }

  if (teachingMode) {
    filter.teachingMode = teachingMode;
  }

  if (availability) {
    filter.availabilityStatus = availability;
  }

  if (minRating && !Number.isNaN(Number(minRating))) {
    filter.averageRating = { $gte: Number(minRating) };
  }

  if (minExperience && !Number.isNaN(Number(minExperience))) {
    filter.yearsOfExperience = { $gte: Number(minExperience) };
  }

  if (location) {
    const teacherIds = await User.distinct("_id", {
      location: new RegExp(escapeRegex(location.trim()), "i"),
      status: "active",
    });
    filter.teacher = filter.teacher
      ? filter.teacher
      : { $in: teacherIds };
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    const matchingTeachers = await User.distinct("_id", {
      $or: [{ username: regex }, { fullName: regex }],
      status: "active",
    });
    filter.$or = [
      { title: regex },
      { description: regex },
      { categoryName: regex },
      { tags: regex },
      { teacher: { $in: matchingTeachers } },
    ];
  }

  let sortObj = { createdAt: -1 };
  if (sort === "rating") sortObj = { averageRating: -1, totalReviews: -1 };
  else if (sort === "experience") sortObj = { yearsOfExperience: -1, averageRating: -1 };
  else if (sort === "popular") sortObj = { totalSessions: -1, averageRating: -1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [skills, total] = await Promise.all([
    Skill.find(filter)
      .populate(
        "teacher",
        "username fullName avatar location experienceLevel averageRating totalReviews completedExchanges isOnline status"
      )
      .populate("category", "name slug")
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Skill.countDocuments(filter),
  ]);

  let bookmarkedIds = new Set();
  if (req.user) {
    const bookmarks = await Bookmark.find({
      user: req.user._id,
      skill: { $in: skills.map((s) => s._id) },
    }).select("skill");
    bookmarkedIds = new Set(bookmarks.map((b) => String(b.skill)));
  }

  const enriched = skills
    .filter((s) => s.teacher && s.teacher.status !== "suspended")
    .map((s) => ({
      ...s,
      isBookmarked: bookmarkedIds.has(String(s._id)),
    }));

  res.status(200).json({
    success: true,
    data: {
      skills: enriched,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    },
  });
});

// GET /api/skills/mine
const listMySkills = asyncHandler(async (req, res) => {
  const skills = await Skill.find({ teacher: req.user._id })
    .populate("category", "name slug")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { skills } });
});

// GET /api/skills/bookmarks
const listBookmarks = asyncHandler(async (req, res) => {
  const bookmarks = await Bookmark.find({ user: req.user._id })
    .populate({
      path: "skill",
      populate: [
        { path: "teacher", select: "username fullName avatar location averageRating totalReviews" },
        { path: "category", select: "name slug" },
      ],
    })
    .sort({ createdAt: -1 })
    .lean();

  const skills = bookmarks
    .map((b) => b.skill)
    .filter((s) => s && s.isActive && s.moderationStatus === "approved")
    .map((s) => ({ ...s, isBookmarked: true }));

  res.status(200).json({ success: true, data: { skills } });
});

// GET /api/skills/:id
const getSkillById = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id)
    .populate(
      "teacher",
      "username fullName avatar bio location education skillsOffered skillsWanted experienceLevel languages availability averageRating totalReviews completedExchanges isOnline lastSeenAt"
    )
    .populate("category", "name slug")
    .lean();

  if (!skill || (!skill.isActive && String(skill.teacher?._id) !== String(req.user?._id) && req.user?.role !== "admin")) {
    throw new ApiError(404, "Skill listing not found.");
  }

  const [reviews, bookmark] = await Promise.all([
    Review.find({ skill: skill._id })
      .populate("reviewer", "username fullName avatar")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    req.user ? Bookmark.findOne({ user: req.user._id, skill: skill._id }).lean() : null,
  ]);

  res.status(200).json({
    success: true,
    data: {
      skill: { ...skill, isBookmarked: Boolean(bookmark) },
      reviews,
    },
  });
});

// POST /api/skills
const createSkill = asyncHandler(async (req, res) => {
  await ensureDefaultCategories();
  const data = req.validatedBody;

  let catDoc = null;
  if (mongoose.isValidObjectId(data.category)) {
    catDoc = await SkillCategory.findById(data.category);
  }
  if (!catDoc) {
    catDoc = await SkillCategory.findOne({
      name: new RegExp(`^${escapeRegex(data.category)}$`, "i"),
    });
  }
  if (!catDoc) {
    throw new ApiError(400, "Selected skill category does not exist.");
  }

  const skill = await Skill.create({
    ...data,
    category: catDoc._id,
    categoryName: catDoc.name,
    teacher: req.user._id,
  });

  // Also ensure skill title is represented in user's skillsOffered for recommendation matching
  await User.findByIdAndUpdate(req.user._id, {
    $addToSet: { skillsOffered: data.title },
  });

  const populated = await Skill.findById(skill._id)
    .populate("category", "name slug")
    .populate("teacher", "username fullName avatar");

  res.status(201).json({
    success: true,
    message: "Skill listing created successfully.",
    data: { skill: populated },
  });
});

// PUT /api/skills/:id
const updateSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) {
    throw new ApiError(404, "Skill listing not found.");
  }

  if (String(skill.teacher) !== String(req.user._id) && req.user.role !== "admin") {
    throw new ApiError(403, "You can only edit your own skill listings.");
  }

  const data = req.validatedBody;
  if (data.category) {
    let catDoc = null;
    if (mongoose.isValidObjectId(data.category)) {
      catDoc = await SkillCategory.findById(data.category);
    }
    if (!catDoc) {
      catDoc = await SkillCategory.findOne({
        name: new RegExp(`^${escapeRegex(data.category)}$`, "i"),
      });
    }
    if (!catDoc) {
      throw new ApiError(400, "Selected skill category does not exist.");
    }
    skill.category = catDoc._id;
    skill.categoryName = catDoc.name;
  }

  skill.title = data.title;
  skill.description = data.description;
  skill.proficiency = data.proficiency;
  skill.yearsOfExperience = data.yearsOfExperience;
  skill.learningOutcomes = data.learningOutcomes;
  skill.availableSlots = data.availableSlots;
  skill.sessionDuration = data.sessionDuration;
  skill.teachingMode = data.teachingMode;
  skill.availabilityStatus = data.availabilityStatus;
  skill.tags = data.tags;

  await skill.save();

  const populated = await Skill.findById(skill._id)
    .populate("category", "name slug")
    .populate("teacher", "username fullName avatar");

  res.status(200).json({
    success: true,
    message: "Skill listing updated successfully.",
    data: { skill: populated },
  });
});

// POST /api/skills/:id/images
const uploadSkillImages = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) {
    throw new ApiError(404, "Skill listing not found.");
  }
  if (String(skill.teacher) !== String(req.user._id) && req.user.role !== "admin") {
    throw new ApiError(403, "You can only upload images to your own skill listings.");
  }
  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, "Please select at least one image.");
  }
  if (skill.portfolioImages.length + req.files.length > 6) {
    throw new ApiError(400, "A skill listing can have at most 6 portfolio images.");
  }

  const uploaded = [];
  for (const file of req.files) {
    const result = await uploadBuffer(file, "skillbridge-portfolio", req);
    uploaded.push({ url: result.url, publicId: result.publicId, caption: "" });
  }

  skill.portfolioImages.push(...uploaded);
  await skill.save();

  res.status(200).json({
    success: true,
    message: "Portfolio images uploaded.",
    data: { portfolioImages: skill.portfolioImages },
  });
});

// DELETE /api/skills/:id/images/:imageId
const removeSkillImage = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) throw new ApiError(404, "Skill listing not found.");
  if (String(skill.teacher) !== String(req.user._id) && req.user.role !== "admin") {
    throw new ApiError(403, "Unauthorized.");
  }
  const img = skill.portfolioImages.id(req.params.imageId);
  if (!img) throw new ApiError(404, "Image not found.");
  await deleteUploadedFile(img.publicId);
  img.deleteOne();
  await skill.save();
  res.status(200).json({
    success: true,
    message: "Image removed.",
    data: { portfolioImages: skill.portfolioImages },
  });
});

// DELETE /api/skills/:id
const deleteSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) {
    throw new ApiError(404, "Skill listing not found.");
  }
  if (String(skill.teacher) !== String(req.user._id) && req.user.role !== "admin") {
    throw new ApiError(403, "You can only delete your own skill listings.");
  }

  for (const img of skill.portfolioImages || []) {
    await deleteUploadedFile(img.publicId);
  }
  await Bookmark.deleteMany({ skill: skill._id });
  await Skill.deleteOne({ _id: skill._id });

  res.status(200).json({
    success: true,
    message: "Skill listing deleted successfully.",
  });
});

// POST /api/skills/:id/bookmark
const toggleBookmark = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill || !skill.isActive) {
    throw new ApiError(404, "Skill listing not found.");
  }

  const existing = await Bookmark.findOne({ user: req.user._id, skill: skill._id });
  if (existing) {
    await Bookmark.deleteOne({ _id: existing._id });
    return res.status(200).json({
      success: true,
      message: "Removed from saved skills.",
      data: { isBookmarked: false },
    });
  }

  await Bookmark.create({ user: req.user._id, skill: skill._id });
  res.status(201).json({
    success: true,
    message: "Skill saved to your bookmarks.",
    data: { isBookmarked: true },
  });
});

module.exports = {
  ensureDefaultCategories,
  listCategories,
  listSkills,
  listMySkills,
  listBookmarks,
  getSkillById,
  createSkill,
  updateSkill,
  uploadSkillImages,
  removeSkillImage,
  deleteSkill,
  toggleBookmark,
  slugify,
};

