const User = require("../models/User");
const Skill = require("../models/Skill");
const Review = require("../models/Review");
const ExchangeRequest = require("../models/ExchangeRequest");
const Session = require("../models/Session");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { formatUserResponse } = require("./authController");
const { uploadBuffer, deleteUploadedFile } = require("../services/uploadService");
const { getRecommendedTeachers } = require("../services/recommendationService");

// PUT /api/users/me
const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    "fullName",
    "mobile",
    "bio",
    "location",
    "education",
    "interests",
    "skillsOffered",
    "skillsWanted",
    "experienceLevel",
    "availability",
    "languages",
    "socialLinks",
    "preferredMode",
    "notificationPreferences",
  ];

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      if (["interests", "skillsOffered", "skillsWanted", "languages"].includes(field)) {
        const list = Array.isArray(req.body[field])
          ? req.body[field]
          : String(req.body[field])
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
        user[field] = [...new Set(list.map((s) => String(s).trim()).filter(Boolean))].slice(0, 30);
      } else if (field === "socialLinks" && typeof req.body.socialLinks === "object") {
        user.socialLinks = {
          linkedin: String(req.body.socialLinks.linkedin || "").trim().slice(0, 250),
          github: String(req.body.socialLinks.github || "").trim().slice(0, 250),
          website: String(req.body.socialLinks.website || "").trim().slice(0, 250),
          twitter: String(req.body.socialLinks.twitter || "").trim().slice(0, 250),
        };
      } else if (field === "notificationPreferences" && typeof req.body.notificationPreferences === "object") {
        user.notificationPreferences = {
          emailNotifications: Boolean(req.body.notificationPreferences.emailNotifications),
          sessionReminders: Boolean(req.body.notificationPreferences.sessionReminders),
          messageAlerts: Boolean(req.body.notificationPreferences.messageAlerts),
        };
      } else if (field === "preferredMode") {
        if (["student", "teacher"].includes(req.body.preferredMode)) {
          user.preferredMode = req.body.preferredMode;
        }
      } else if (field === "experienceLevel") {
        if (["Beginner", "Intermediate", "Advanced", "Expert"].includes(req.body.experienceLevel)) {
          user.experienceLevel = req.body.experienceLevel;
        }
      } else {
        user[field] = req.body[field];
      }
    }
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: { user: formatUserResponse(user) },
  });
});

// POST /api/users/me/avatar
const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Please upload an image file.");
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  const uploaded = await uploadBuffer(req.file, "skillbridge-avatars", req);
  if (user.avatarPublicId) {
    await deleteUploadedFile(user.avatarPublicId);
  }

  user.avatar = uploaded.url;
  user.avatarPublicId = uploaded.publicId;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile picture updated.",
    data: { avatar: user.avatar, user: formatUserResponse(user) },
  });
});

// GET /api/users/teachers - Browse teachers with search & filters
const listTeachers = asyncHandler(async (req, res) => {
  const {
    search = "",
    category = "",
    location = "",
    experienceLevel = "",
    minRating = "",
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {
    isVerified: true,
    status: "active",
    role: "user",
  };

  if (req.user) {
    filter._id = { $ne: req.user._id };
  }

  if (search) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { username: regex },
      { fullName: regex },
      { skillsOffered: regex },
      { bio: regex },
    ];
  }

  if (location) {
    filter.location = new RegExp(location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  }

  if (experienceLevel) {
    filter.experienceLevel = experienceLevel;
  }

  if (minRating && !Number.isNaN(Number(minRating))) {
    filter.averageRating = { $gte: Number(minRating) };
  }

  if (category) {
    const skillTeacherIds = await Skill.distinct("teacher", {
      categoryName: new RegExp(category.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
      isActive: true,
      moderationStatus: "approved",
    });
    filter._id = req.user
      ? { $in: skillTeacherIds.filter((id) => String(id) !== String(req.user._id)) }
      : { $in: skillTeacherIds };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [teachers, total] = await Promise.all([
    User.find(filter)
      .select(
        "username fullName avatar bio location education skillsOffered skillsWanted experienceLevel languages availability averageRating totalReviews completedExchanges isOnline lastSeenAt"
      )
      .sort({ averageRating: -1, completedExchanges: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      teachers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    },
  });
});

// GET /api/users/recommendations
const getRecommendations = asyncHandler(async (req, res) => {
  const limit = Math.min(12, Math.max(1, Number(req.query.limit) || 6));
  const recommendations = await getRecommendedTeachers(req.user, limit);

  res.status(200).json({
    success: true,
    data: { recommendations },
  });
});

// GET /api/users/dashboard/student
const getStudentDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();

  const [
    user,
    recommendations,
    activeSessions,
    upcomingSessions,
    pendingRequests,
    recentRequests,
    completedSessionsCount,
    totalSkillsAvailable,
    recentSkills,
  ] = await Promise.all([
    User.findById(userId)
      .populate({
        path: "recentlyViewedProfiles.profile",
        select: "username fullName avatar location experienceLevel skillsOffered averageRating totalReviews",
      }),
    getRecommendedTeachers(req.user, 4),
    Session.find({
      student: userId,
      status: { $in: ["scheduled", "in_progress", "rescheduled"] },
      endTime: { $gte: now },
    })
      .populate("teacher", "username fullName avatar")
      .populate("skill", "title categoryName")
      .sort({ startTime: 1 })
      .limit(5)
      .lean(),
    Session.countDocuments({
      student: userId,
      status: { $in: ["scheduled", "rescheduled"] },
      startTime: { $gte: now },
    }),
    ExchangeRequest.countDocuments({
      sender: userId,
      status: "pending",
    }),
    ExchangeRequest.find({
      $or: [{ sender: userId }, { receiver: userId }],
    })
      .populate("sender", "username fullName avatar")
      .populate("receiver", "username fullName avatar")
      .populate("skillRequested", "title categoryName")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Session.countDocuments({ student: userId, status: "completed" }),
    Skill.countDocuments({
      teacher: { $ne: userId },
      isActive: true,
      moderationStatus: "approved",
    }),
    Skill.find({
      teacher: { $ne: userId },
      isActive: true,
      moderationStatus: "approved",
    })
      .populate("teacher", "username fullName avatar averageRating")
      .sort({ createdAt: -1 })
      .limit(4)
      .lean(),
  ]);

  const recentlyViewed = (user?.recentlyViewedProfiles || [])
    .filter((item) => item.profile)
    .slice(0, 5)
    .map((item) => ({
      ...item.profile.toObject(),
      viewedAt: item.viewedAt,
    }));

  // Monthly learning activity (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const monthlyAgg = await Session.aggregate([
    {
      $match: {
        student: userId,
        createdAt: { $gte: sixMonthsAgo },
      },
    },
    {
      $group: {
        _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
        total: { $sum: 1 },
        completed: {
          $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
        },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const activitySeries = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const hit = monthlyAgg.find((a) => a._id.year === y && a._id.month === m);
    activitySeries.push({
      month: monthNames[m - 1],
      sessions: hit ? hit.total : 0,
      completed: hit ? hit.completed : 0,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      user: formatUserResponse(user),
      stats: {
        upcomingSessions,
        pendingRequests,
        completedSessions: completedSessionsCount,
        totalSkillsAvailable,
        exchangePoints: user.exchangePoints || 0,
      },
      recommendations,
      activeSessions,
      recentRequests,
      recentSkills,
      recentlyViewed,
      activitySeries,
    },
  });
});

// GET /api/users/dashboard/teacher
const getTeacherDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();

  const [
    user,
    mySkills,
    distinctStudents,
    activeTeachingSessions,
    pendingIncomingRequests,
    completedTeachingCount,
    recentReviews,
    upcomingSessionsList,
  ] = await Promise.all([
    User.findById(userId),
    Skill.find({ teacher: userId, isActive: true }).sort({ createdAt: -1 }).lean(),
    Session.distinct("student", { teacher: userId }),
    Session.countDocuments({
      teacher: userId,
      status: { $in: ["scheduled", "in_progress", "rescheduled"] },
      endTime: { $gte: now },
    }),
    ExchangeRequest.find({ receiver: userId, status: "pending" })
      .populate("sender", "username fullName avatar location experienceLevel")
      .populate("skillRequested", "title categoryName")
      .populate("skillOffered", "title categoryName")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Session.countDocuments({ teacher: userId, status: "completed" }),
    Review.find({ reviewee: userId })
      .populate("reviewer", "username fullName avatar")
      .populate("skill", "title")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Session.find({
      teacher: userId,
      status: { $in: ["scheduled", "in_progress", "rescheduled"] },
      endTime: { $gte: now },
    })
      .populate("student", "username fullName avatar")
      .populate("skill", "title categoryName")
      .sort({ startTime: 1 })
      .limit(5)
      .lean(),
  ]);

  const totalPendingCount = await ExchangeRequest.countDocuments({
    receiver: userId,
    status: "pending",
  });

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const monthlyAgg = await Session.aggregate([
    {
      $match: {
        teacher: userId,
        createdAt: { $gte: sixMonthsAgo },
      },
    },
    {
      $group: {
        _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
        total: { $sum: 1 },
        completed: {
          $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
        },
      },
    },
  ]);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const activitySeries = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const hit = monthlyAgg.find((a) => a._id.year === y && a._id.month === m);
    activitySeries.push({
      month: monthNames[m - 1],
      sessions: hit ? hit.total : 0,
      completed: hit ? hit.completed : 0,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      user: formatUserResponse(user),
      stats: {
        totalStudents: distinctStudents.length,
        skillsOffered: mySkills.length,
        activeSessions: activeTeachingSessions,
        pendingRequests: totalPendingCount,
        completedSessions: completedTeachingCount,
        averageRating: user.averageRating || 0,
        totalReviews: user.totalReviews || 0,
        exchangePoints: user.exchangePoints || 0,
      },
      mySkills,
      pendingRequests: pendingIncomingRequests,
      upcomingSessions: upcomingSessionsList,
      recentReviews,
      activitySeries,
    },
  });
});

// GET /api/users/:id - Public profile
const getPublicProfile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id).select(
    "username fullName avatar bio location education interests skillsOffered skillsWanted experienceLevel availability languages socialLinks averageRating totalReviews completedExchanges exchangePoints isOnline lastSeenAt createdAt status role"
  );

  if (!user || user.status === "suspended") {
    throw new ApiError(404, "User profile not found.");
  }

  const [skills, reviews] = await Promise.all([
    Skill.find({ teacher: user._id, isActive: true, moderationStatus: "approved" })
      .sort({ averageRating: -1, createdAt: -1 })
      .lean(),
    Review.find({ reviewee: user._id })
      .populate("reviewer", "username fullName avatar")
      .populate("skill", "title categoryName")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  // Track recently viewed profiles for authenticated viewer
  if (req.user && String(req.user._id) !== String(user._id)) {
    await User.updateOne(
      { _id: req.user._id },
      { $pull: { recentlyViewedProfiles: { profile: user._id } } }
    );
    await User.updateOne(
      { _id: req.user._id },
      {
        $push: {
          recentlyViewedProfiles: {
            $each: [{ profile: user._id, viewedAt: new Date() }],
            $position: 0,
            $slice: 10,
          },
        },
      }
    );
  }

  res.status(200).json({
    success: true,
    data: {
      user: formatUserResponse(user),
      skills,
      reviews,
    },
  });
});

module.exports = {
  updateProfile,
  uploadAvatar,
  listTeachers,
  getRecommendations,
  getStudentDashboard,
  getTeacherDashboard,
  getPublicProfile,
};

