const Review = require("../models/Review");
const Session = require("../models/Session");
const Skill = require("../models/Skill");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { createNotification } = require("../services/notificationService");

const recomputeRatings = async (revieweeId, skillId) => {
  const [userAgg, skillAgg] = await Promise.all([
    Review.aggregate([
      { $match: { reviewee: revieweeId } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
    Review.aggregate([
      { $match: { skill: skillId, reviewerRole: "student" } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
  ]);

  await Promise.all([
    User.findByIdAndUpdate(revieweeId, {
      averageRating: userAgg[0] ? Math.round(userAgg[0].avg * 10) / 10 : 0,
      totalReviews: userAgg[0] ? userAgg[0].count : 0,
    }),
    Skill.findByIdAndUpdate(skillId, {
      averageRating: skillAgg[0] ? Math.round(skillAgg[0].avg * 10) / 10 : 0,
      totalReviews: skillAgg[0] ? skillAgg[0].count : 0,
    }),
  ]);
};

// POST /api/reviews
const createReview = asyncHandler(async (req, res) => {
  const { sessionId, rating, comment } = req.validatedBody;

  const session = await Session.findById(sessionId);
  if (!session) throw new ApiError(404, "Session not found.");

  if (session.status !== "completed") {
    throw new ApiError(400, "You can only review a completed session.");
  }

  const isStudent = String(session.student) === String(req.user._id);
  const isTeacher = String(session.teacher) === String(req.user._id);
  if (!isStudent && !isTeacher) {
    throw new ApiError(403, "You can only review sessions you participated in.");
  }

  const existing = await Review.findOne({ session: session._id, reviewer: req.user._id });
  if (existing) {
    throw new ApiError(409, "You have already submitted a review for this session.");
  }

  const revieweeId = isStudent ? session.teacher : session.student;
  const reviewerRole = isStudent ? "student" : "teacher";

  const review = await Review.create({
    session: session._id,
    skill: session.skill,
    reviewer: req.user._id,
    reviewee: revieweeId,
    reviewerRole,
    rating,
    comment,
  });

  if (isStudent) session.studentReviewed = true;
  if (isTeacher) session.teacherReviewed = true;
  await session.save();

  await recomputeRatings(revieweeId, session.skill);

  await createNotification({
    recipient: revieweeId,
    actor: req.user._id,
    type: "new_review",
    title: "New review received",
    message: `${req.user.fullName || req.user.username} gave you a ${rating}-star review.`,
    link: `/profile/${revieweeId}`,
    metadata: { reviewId: review._id, sessionId: session._id },
  });

  const populated = await Review.findById(review._id)
    .populate("reviewer", "username fullName avatar")
    .populate("reviewee", "username fullName avatar")
    .populate("skill", "title");

  res.status(201).json({
    success: true,
    message: "Thank you for your feedback!",
    data: { review: populated },
  });
});

// GET /api/reviews/user/:userId
const getReviewsForUser = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ reviewee: req.params.userId })
    .populate("reviewer", "username fullName avatar")
    .populate("skill", "title categoryName")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { reviews } });
});

module.exports = { createReview, getReviewsForUser };

