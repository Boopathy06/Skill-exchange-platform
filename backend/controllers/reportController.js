const Report = require("../models/Report");
const User = require("../models/User");
const Skill = require("../models/Skill");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// POST /api/reports
const createReport = asyncHandler(async (req, res) => {
  const { targetType, reportedUser, reportedSkill, reason, details } = req.validatedBody;

  if (targetType === "user") {
    if (!reportedUser) throw new ApiError(400, "Reported user ID is required.");
    if (String(reportedUser) === String(req.user._id)) {
      throw new ApiError(400, "You cannot report yourself.");
    }
    const target = await User.findById(reportedUser);
    if (!target) throw new ApiError(404, "User not found.");
  }

  if (targetType === "skill") {
    if (!reportedSkill) throw new ApiError(400, "Reported skill ID is required.");
    const skill = await Skill.findById(reportedSkill);
    if (!skill) throw new ApiError(404, "Skill listing not found.");
  }

  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    reportedUser: targetType === "user" ? reportedUser : null,
    reportedSkill: targetType === "skill" ? reportedSkill : null,
    reason,
    details,
  });

  res.status(201).json({
    success: true,
    message: "Report submitted. Our moderation team will review it shortly.",
    data: { report },
  });
});

module.exports = { createReport };

