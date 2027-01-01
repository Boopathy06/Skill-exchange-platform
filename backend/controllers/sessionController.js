const Session = require("../models/Session");
const Skill = require("../models/Skill");
const User = require("../models/User");
const ExchangeRequest = require("../models/ExchangeRequest");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { createNotification } = require("../services/notificationService");

const hasOverlap = async ({ teacherId, studentId, startTime, endTime, excludeSessionId = null }) => {
  const query = {
    $or: [
      { teacher: teacherId },
      { student: teacherId },
      { teacher: studentId },
      { student: studentId },
    ],
    status: { $in: ["scheduled", "in_progress", "rescheduled"] },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };
  if (excludeSessionId) {
    query._id = { $ne: excludeSessionId };
  }
  return Session.findOne(query).lean();
};

// POST /api/sessions
const createSession = asyncHandler(async (req, res) => {
  const {
    exchangeRequest,
    skill: skillId,
    student: studentIdInput,
    teacher: teacherIdInput,
    title,
    description,
    startTime: startStr,
    duration,
    mode,
    meetingLink,
    notes,
  } = req.validatedBody;

  const skill = await Skill.findById(skillId);
  if (!skill || !skill.isActive) {
    throw new ApiError(404, "Skill not found.");
  }

  let teacherId = String(skill.teacher);
  let studentId = String(studentIdInput || req.user._id);

  if (teacherIdInput && String(teacherIdInput) !== teacherId) {
    throw new ApiError(400, "Teacher must match the owner of the selected skill.");
  }

  if (teacherId === studentId) {
    throw new ApiError(400, "You cannot book a session with yourself.");
  }

  if (String(req.user._id) !== teacherId && String(req.user._id) !== studentId) {
    throw new ApiError(403, "You can only schedule sessions involving yourself.");
  }

  if (exchangeRequest) {
    const reqDoc = await ExchangeRequest.findById(exchangeRequest);
    if (!reqDoc || reqDoc.status !== "accepted") {
      throw new ApiError(400, "Referenced exchange request must be accepted before scheduling.");
    }
  }

  const startTime = new Date(startStr);
  if (Number.isNaN(startTime.getTime()) || startTime < new Date()) {
    throw new ApiError(400, "Session start time must be a valid future date and time.");
  }
  const endTime = new Date(startTime.getTime() + duration * 60 * 1000);

  const conflict = await hasOverlap({ teacherId, studentId, startTime, endTime });
  if (conflict) {
    throw new ApiError(
      409,
      "This time slot conflicts with another scheduled session for one of the participants."
    );
  }

  const session = await Session.create({
    exchangeRequest: exchangeRequest || null,
    teacher: teacherId,
    student: studentId,
    skill: skill._id,
    title: title || `${skill.title} Session`,
    description,
    startTime,
    endTime,
    duration,
    mode: mode || skill.teachingMode || "Online",
    meetingLink,
    notes,
    status: "scheduled",
  });

  const populated = await Session.findById(session._id)
    .populate("teacher", "username fullName avatar")
    .populate("student", "username fullName avatar")
    .populate("skill", "title categoryName");

  const notifyRecipient = String(req.user._id) === teacherId ? studentId : teacherId;
  await createNotification({
    recipient: notifyRecipient,
    actor: req.user._id,
    type: "session_scheduled",
    title: "New session scheduled",
    message: `${req.user.fullName || req.user.username} scheduled "${session.title}" for ${startTime.toLocaleString()}.`,
    link: String(notifyRecipient) === teacherId ? "/teacher/sessions" : "/student/sessions",
    metadata: { sessionId: session._id },
  });

  res.status(201).json({
    success: true,
    message: "Session scheduled successfully.",
    data: { session: populated },
  });
});

// GET /api/sessions
const listSessions = asyncHandler(async (req, res) => {
  const { role = "all", status = "", upcoming = "" } = req.query;
  const userId = req.user._id;

  const filter = {};
  if (role === "teacher") filter.teacher = userId;
  else if (role === "student") filter.student = userId;
  else filter.$or = [{ teacher: userId }, { student: userId }];

  if (status && ["scheduled", "in_progress", "completed", "cancelled", "rescheduled"].includes(status)) {
    filter.status = status;
  }

  if (upcoming === "true") {
    filter.endTime = { $gte: new Date() };
    filter.status = { $in: ["scheduled", "in_progress", "rescheduled"] };
  }

  const sessions = await Session.find(filter)
    .populate("teacher", "username fullName avatar location averageRating")
    .populate("student", "username fullName avatar location averageRating")
    .populate("skill", "title categoryName teachingMode")
    .sort({ startTime: upcoming === "true" ? 1 : -1 })
    .lean();

  res.status(200).json({ success: true, data: { sessions } });
});

// PATCH /api/sessions/:id/reschedule
const rescheduleSession = asyncHandler(async (req, res) => {
  const { startTime: startStr, duration, meetingLink, notes } = req.body;
  const session = await Session.findById(req.params.id);
  if (!session) throw new ApiError(404, "Session not found.");

  const isParticipant =
    String(session.teacher) === String(req.user._id) ||
    String(session.student) === String(req.user._id);
  if (!isParticipant) throw new ApiError(403, "Not authorized to modify this session.");

  if (!["scheduled", "rescheduled"].includes(session.status)) {
    throw new ApiError(400, `Cannot reschedule a ${session.status} session.`);
  }

  const newDuration = [30, 45, 60, 90, 120].includes(Number(duration))
    ? Number(duration)
    : session.duration;
  const newStart = new Date(startStr);
  if (Number.isNaN(newStart.getTime()) || newStart < new Date()) {
    throw new ApiError(400, "New start time must be in the future.");
  }
  const newEnd = new Date(newStart.getTime() + newDuration * 60 * 1000);

  const conflict = await hasOverlap({
    teacherId: session.teacher,
    studentId: session.student,
    startTime: newStart,
    endTime: newEnd,
    excludeSessionId: session._id,
  });
  if (conflict) {
    throw new ApiError(409, "The new time slot conflicts with an existing session.");
  }

  session.startTime = newStart;
  session.endTime = newEnd;
  session.duration = newDuration;
  session.status = "rescheduled";
  if (meetingLink !== undefined) session.meetingLink = String(meetingLink).slice(0, 500);
  if (notes !== undefined) session.notes = String(notes).slice(0, 1000);
  await session.save();

  const otherId =
    String(session.teacher) === String(req.user._id) ? session.student : session.teacher;

  await createNotification({
    recipient: otherId,
    actor: req.user._id,
    type: "session_rescheduled",
    title: "Session rescheduled",
    message: `"${session.title}" was moved to ${newStart.toLocaleString()}.`,
    link: String(otherId) === String(session.teacher) ? "/teacher/sessions" : "/student/sessions",
    metadata: { sessionId: session._id },
  });

  const populated = await Session.findById(session._id)
    .populate("teacher", "username fullName avatar")
    .populate("student", "username fullName avatar")
    .populate("skill", "title categoryName");

  res.status(200).json({
    success: true,
    message: "Session rescheduled successfully.",
    data: { session: populated },
  });
});

// PATCH /api/sessions/:id/cancel
const cancelSession = asyncHandler(async (req, res) => {
  const { reason = "" } = req.body;
  const session = await Session.findById(req.params.id);
  if (!session) throw new ApiError(404, "Session not found.");

  const isParticipant =
    String(session.teacher) === String(req.user._id) ||
    String(session.student) === String(req.user._id);
  if (!isParticipant) throw new ApiError(403, "Not authorized to cancel this session.");

  if (["completed", "cancelled"].includes(session.status)) {
    throw new ApiError(400, `Session is already ${session.status}.`);
  }

  session.status = "cancelled";
  session.cancelledBy = req.user._id;
  session.cancellationReason = String(reason || "").slice(0, 400);
  await session.save();

  const otherId =
    String(session.teacher) === String(req.user._id) ? session.student : session.teacher;

  await createNotification({
    recipient: otherId,
    actor: req.user._id,
    type: "session_cancelled",
    title: "Session cancelled",
    message: `${req.user.fullName || req.user.username} cancelled "${session.title}".`,
    link: String(otherId) === String(session.teacher) ? "/teacher/sessions" : "/student/sessions",
    metadata: { sessionId: session._id },
  });

  res.status(200).json({
    success: true,
    message: "Session cancelled.",
    data: { session },
  });
});

// PATCH /api/sessions/:id/complete
const completeSession = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id);
  if (!session) throw new ApiError(404, "Session not found.");

  const isParticipant =
    String(session.teacher) === String(req.user._id) ||
    String(session.student) === String(req.user._id);
  if (!isParticipant) throw new ApiError(403, "Not authorized.");

  if (session.status === "completed") {
    throw new ApiError(400, "Session is already marked as completed.");
  }
  if (session.status === "cancelled") {
    throw new ApiError(400, "Cancelled sessions cannot be marked as completed.");
  }

  session.status = "completed";
  session.completedAt = new Date();
  await session.save();

  // Increment real stats
  await Promise.all([
    Skill.findByIdAndUpdate(session.skill, { $inc: { totalSessions: 1 } }),
    User.findByIdAndUpdate(session.teacher, {
      $inc: { completedExchanges: 1, exchangePoints: 20 },
    }),
    User.findByIdAndUpdate(session.student, {
      $inc: { completedExchanges: 1, exchangePoints: 10 },
    }),
    session.exchangeRequest
      ? ExchangeRequest.findByIdAndUpdate(session.exchangeRequest, { status: "completed" })
      : Promise.resolve(),
  ]);

  const otherId =
    String(session.teacher) === String(req.user._id) ? session.student : session.teacher;

  await createNotification({
    recipient: otherId,
    actor: req.user._id,
    type: "session_completed",
    title: "Session completed",
    message: `"${session.title}" is marked complete. Leave a review to share your feedback!`,
    link: String(otherId) === String(session.teacher) ? "/teacher/sessions" : "/student/sessions",
    metadata: { sessionId: session._id },
  });

  res.status(200).json({
    success: true,
    message: "Session marked as completed! You earned exchange points.",
    data: { session },
  });
});

module.exports = {
  createSession,
  listSessions,
  rescheduleSession,
  cancelSession,
  completeSession,
};

