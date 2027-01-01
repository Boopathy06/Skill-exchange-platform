const User = require("../models/User");
const Skill = require("../models/Skill");
const SkillCategory = require("../models/SkillCategory");
const ExchangeRequest = require("../models/ExchangeRequest");
const Session = require("../models/Session");
const Report = require("../models/Report");
const Review = require("../models/Review");
const Bookmark = require("../models/Bookmark");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { createNotification } = require("../services/notificationService");
const { ensureDefaultCategories, slugify } = require("./skillController");

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/admin/overview
const getOverview = asyncHandler(async (req, res) => {
  await ensureDefaultCategories();

  const [
    totalUsers,
    totalAdmins,
    suspendedUsers,
    totalTeachersIds,
    totalStudentsIds,
    totalSkills,
    totalRequests,
    activeSessions,
    completedSessions,
    openReports,
    categoryBreakdown,
  ] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({ status: "suspended" }),
    Skill.distinct("teacher", { isActive: true }),
    ExchangeRequest.distinct("sender"),
    Skill.countDocuments(),
    ExchangeRequest.countDocuments(),
    Session.countDocuments({ status: { $in: ["scheduled", "in_progress", "rescheduled"] } }),
    Session.countDocuments({ status: "completed" }),
    Report.countDocuments({ status: { $in: ["open", "reviewing"] } }),
    Skill.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$categoryName", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
  ]);

  // Platform growth analytics (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [userGrowthAgg, requestGrowthAgg, sessionGrowthAgg] = await Promise.all([
    User.aggregate([
      { $match: { role: "user", createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    ExchangeRequest.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    Session.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const growthSeries = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    growthSeries.push({
      month: monthNames[m - 1],
      users: userGrowthAgg.find((a) => a._id.year === y && a._id.month === m)?.count || 0,
      requests: requestGrowthAgg.find((a) => a._id.year === y && a._id.month === m)?.count || 0,
      sessions: sessionGrowthAgg.find((a) => a._id.year === y && a._id.month === m)?.count || 0,
    });
  }

  const recentUsers = await User.find({ role: "user" })
    .select("username fullName email avatar status isVerified createdAt")
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalUsers,
        totalAdmins,
        suspendedUsers,
        totalTeachers: totalTeachersIds.length,
        totalStudents: totalStudentsIds.length,
        totalSkills,
        totalRequests,
        activeSessions,
        completedSessions,
        openReports,
      },
      growthSeries,
      categoryBreakdown: categoryBreakdown.map((c) => ({
        name: c._id || "Other",
        count: c.count,
      })),
      recentUsers,
    },
  });
});

// GET /api/admin/users
const listUsers = asyncHandler(async (req, res) => {
  const { search = "", role = "", status = "", page = 1, limit = 15 } = req.query;
  const filter = {};

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ username: regex }, { fullName: regex }, { email: regex }];
  }
  if (role && ["user", "admin"].includes(role)) {
    filter.role = role;
  }
  if (status && ["active", "suspended"].includes(status)) {
    filter.status = status;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-password -googleId -avatarPublicId")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    },
  });
});

// PATCH /api/admin/users/:id/status
const updateUserStatus = asyncHandler(async (req, res) => {
  const { status, reason = "" } = req.body;
  if (!["active", "suspended"].includes(status)) {
    throw new ApiError(400, "Status must be 'active' or 'suspended'.");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found.");

  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, "You cannot suspend your own administrator account.");
  }
  if (user.role === "admin" && status === "suspended") {
    throw new ApiError(400, "Cannot suspend another administrator account.");
  }

  user.status = status;
  user.suspensionReason = status === "suspended" ? String(reason).slice(0, 400) : "";
  await user.save();

  await createNotification({
    recipient: user._id,
    actor: req.user._id,
    type: "account_notice",
    title: status === "suspended" ? "Account suspended" : "Account reactivated",
    message:
      status === "suspended"
        ? `Your account was suspended by an administrator.${reason ? ` Reason: ${reason}` : ""}`
        : "Your account has been reactivated. Welcome back!",
    link: "/settings",
  });

  res.status(200).json({
    success: true,
    message: `User account ${status === "suspended" ? "suspended" : "activated"}.`,
    data: { user: user.toSafeObject() },
  });
});

// DELETE /api/admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found.");

  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, "You cannot delete your own account from this panel.");
  }
  if (user.role === "admin") {
    throw new ApiError(400, "Administrator accounts cannot be deleted here.");
  }

  const userSkills = await Skill.distinct("_id", { teacher: user._id });
  await Promise.all([
    Bookmark.deleteMany({ $or: [{ user: user._id }, { skill: { $in: userSkills } }] }),
    Skill.deleteMany({ teacher: user._id }),
    Review.deleteMany({ $or: [{ reviewer: user._id }, { reviewee: user._id }] }),
    ExchangeRequest.deleteMany({ $or: [{ sender: user._id }, { receiver: user._id }] }),
    Session.deleteMany({ $or: [{ teacher: user._id }, { student: user._id }] }),
    Report.deleteMany({ $or: [{ reporter: user._id }, { reportedUser: user._id }] }),
    User.deleteOne({ _id: user._id }),
  ]);

  res.status(200).json({
    success: true,
    message: "User account and associated data deleted.",
  });
});

// GET /api/admin/skills
const listAllSkills = asyncHandler(async (req, res) => {
  const { search = "", moderationStatus = "", page = 1, limit = 15 } = req.query;
  const filter = {};
  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ title: regex }, { categoryName: regex }];
  }
  if (moderationStatus && ["approved", "flagged", "removed"].includes(moderationStatus)) {
    filter.moderationStatus = moderationStatus;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [skills, total] = await Promise.all([
    Skill.find(filter)
      .populate("teacher", "username fullName email avatar status")
      .populate("category", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Skill.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      skills,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    },
  });
});

// PATCH /api/admin/skills/:id/moderate
const moderateSkill = asyncHandler(async (req, res) => {
  const { moderationStatus, moderationNote = "" } = req.body;
  if (!["approved", "flagged", "removed"].includes(moderationStatus)) {
    throw new ApiError(400, "Invalid moderation status.");
  }

  const skill = await Skill.findById(req.params.id);
  if (!skill) throw new ApiError(404, "Skill not found.");

  skill.moderationStatus = moderationStatus;
  skill.moderationNote = String(moderationNote || "").slice(0, 400);
  skill.isActive = moderationStatus !== "removed";
  await skill.save();

  await createNotification({
    recipient: skill.teacher,
    actor: req.user._id,
    type: "account_notice",
    title: `Skill listing ${moderationStatus}`,
    message: `Your listing "${skill.title}" has been marked as ${moderationStatus}.${moderationNote ? ` Note: ${moderationNote}` : ""}`,
    link: "/teacher/skills",
  });

  res.status(200).json({
    success: true,
    message: `Skill listing marked as ${moderationStatus}.`,
    data: { skill },
  });
});

// POST /api/admin/categories
const createCategory = asyncHandler(async (req, res) => {
  const { name, description = "", icon = "Layers" } = req.body;
  if (!name || String(name).trim().length < 2) {
    throw new ApiError(400, "Category name is required.");
  }
  const cleanName = String(name).trim();
  const slug = slugify(cleanName);

  const existing = await SkillCategory.findOne({ $or: [{ name: cleanName }, { slug }] });
  if (existing) throw new ApiError(409, "Category already exists.");

  const category = await SkillCategory.create({
    name: cleanName,
    slug,
    description: String(description).slice(0, 300),
    icon: String(icon).slice(0, 40),
  });

  res.status(201).json({
    success: true,
    message: "Category created.",
    data: { category },
  });
});

// PATCH /api/admin/categories/:id
const updateCategory = asyncHandler(async (req, res) => {
  const category = await SkillCategory.findById(req.params.id);
  if (!category) throw new ApiError(404, "Category not found.");

  if (req.body.name) {
    category.name = String(req.body.name).trim();
    category.slug = slugify(category.name);
  }
  if (req.body.description !== undefined) {
    category.description = String(req.body.description).slice(0, 300);
  }
  if (req.body.isActive !== undefined) {
    category.isActive = Boolean(req.body.isActive);
  }
  await category.save();

  res.status(200).json({
    success: true,
    message: "Category updated.",
    data: { category },
  });
});

// GET /api/admin/reports
const listReports = asyncHandler(async (req, res) => {
  const { status = "" } = req.query;
  const filter = {};
  if (status && ["open", "reviewing", "resolved", "dismissed"].includes(status)) {
    filter.status = status;
  }

  const reports = await Report.find(filter)
    .populate("reporter", "username fullName email")
    .populate("reportedUser", "username fullName email status")
    .populate("reportedSkill", "title categoryName moderationStatus")
    .populate("resolvedBy", "username fullName")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { reports } });
});

// PATCH /api/admin/reports/:id
const resolveReport = asyncHandler(async (req, res) => {
  const { status, adminNote = "" } = req.body;
  if (!["open", "reviewing", "resolved", "dismissed"].includes(status)) {
    throw new ApiError(400, "Invalid report status.");
  }

  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, "Report not found.");

  report.status = status;
  report.adminNote = String(adminNote || "").slice(0, 1000);
  if (["resolved", "dismissed"].includes(status)) {
    report.resolvedBy = req.user._id;
    report.resolvedAt = new Date();
  }
  await report.save();

  res.status(200).json({
    success: true,
    message: `Report updated to ${status}.`,
    data: { report },
  });
});

module.exports = {
  getOverview,
  listUsers,
  updateUserStatus,
  deleteUser,
  listAllSkills,
  moderateSkill,
  createCategory,
  updateCategory,
  listReports,
  resolveReport,
};

