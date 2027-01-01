const ExchangeRequest = require("../models/ExchangeRequest");
const Skill = require("../models/Skill");
const Session = require("../models/Session");
const Conversation = require("../models/Conversation");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { createNotification } = require("../services/notificationService");

const combineDateAndTime = (dateStr, timeStr) => {
  const base = new Date(dateStr);
  if (Number.isNaN(base.getTime())) return null;
  const [hours, minutes] = String(timeStr || "10:00").split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  base.setHours(hours, minutes, 0, 0);
  return base;
};

// POST /api/requests
const createRequest = asyncHandler(async (req, res) => {
  const {
    skillRequested,
    skillOffered,
    skillOfferedText,
    exchangeType,
    message,
    proposedDate,
    proposedTime,
    duration,
  } = req.validatedBody;

  const targetSkill = await Skill.findById(skillRequested).populate(
    "teacher",
    "username fullName email status"
  );
  if (!targetSkill || !targetSkill.isActive || targetSkill.moderationStatus !== "approved") {
    throw new ApiError(404, "Requested skill listing is no longer available.");
  }

  if (String(targetSkill.teacher._id) === String(req.user._id)) {
    throw new ApiError(400, "You cannot send an exchange request to yourself.");
  }

  if (targetSkill.teacher.status === "suspended") {
    throw new ApiError(400, "This teacher's account is currently unavailable.");
  }

  const startDateTime = combineDateAndTime(proposedDate, proposedTime);
  if (!startDateTime || startDateTime < new Date()) {
    throw new ApiError(400, "Proposed date and time must be in the future.");
  }

  // Validate optional offered skill belongs to current user
  let verifiedOfferedSkill = null;
  if (skillOffered) {
    verifiedOfferedSkill = await Skill.findOne({
      _id: skillOffered,
      teacher: req.user._id,
    });
    if (!verifiedOfferedSkill) {
      throw new ApiError(400, "Offered skill must be one of your own skill listings.");
    }
  }

  // Prevent duplicate active requests for the same skill
  const duplicate = await ExchangeRequest.findOne({
    sender: req.user._id,
    receiver: targetSkill.teacher._id,
    skillRequested: targetSkill._id,
    status: { $in: ["pending", "accepted"] },
  });
  if (duplicate) {
    throw new ApiError(
      409,
      "You already have an active request with this teacher for this skill."
    );
  }

  const request = await ExchangeRequest.create({
    sender: req.user._id,
    receiver: targetSkill.teacher._id,
    skillRequested: targetSkill._id,
    skillOffered: verifiedOfferedSkill ? verifiedOfferedSkill._id : null,
    skillOfferedText: skillOfferedText || verifiedOfferedSkill?.title || "",
    exchangeType,
    message,
    proposedDate: startDateTime,
    proposedTime,
    duration,
    status: "pending",
  });

  const populated = await ExchangeRequest.findById(request._id)
    .populate("sender", "username fullName avatar location experienceLevel")
    .populate("receiver", "username fullName avatar location experienceLevel")
    .populate("skillRequested", "title categoryName sessionDuration teachingMode")
    .populate("skillOffered", "title categoryName");

  await createNotification({
    recipient: targetSkill.teacher._id,
    actor: req.user._id,
    type: "request_received",
    title: "New exchange request",
    message: `${req.user.fullName || req.user.username} requested to learn ${targetSkill.title}.`,
    link: "/teacher/requests",
    metadata: { requestId: request._id },
  });

  res.status(201).json({
    success: true,
    message: "Exchange request sent successfully.",
    data: { request: populated },
  });
});

// GET /api/requests/sent
const listSentRequests = asyncHandler(async (req, res) => {
  const { status = "" } = req.query;
  const filter = { sender: req.user._id };
  if (status && ["pending", "accepted", "rejected", "cancelled", "completed"].includes(status)) {
    filter.status = status;
  }

  const requests = await ExchangeRequest.find(filter)
    .populate("receiver", "username fullName avatar location experienceLevel averageRating")
    .populate("skillRequested", "title categoryName sessionDuration teachingMode")
    .populate("skillOffered", "title categoryName")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { requests } });
});

// GET /api/requests/received
const listReceivedRequests = asyncHandler(async (req, res) => {
  const { status = "" } = req.query;
  const filter = { receiver: req.user._id };
  if (status && ["pending", "accepted", "rejected", "cancelled", "completed"].includes(status)) {
    filter.status = status;
  }

  const requests = await ExchangeRequest.find(filter)
    .populate("sender", "username fullName avatar location experienceLevel averageRating")
    .populate("skillRequested", "title categoryName sessionDuration teachingMode")
    .populate("skillOffered", "title categoryName")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { requests } });
});

// PATCH /api/requests/:id/status
const updateRequestStatus = asyncHandler(async (req, res) => {
  const { status, responseNote = "" } = req.body;
  const allowed = ["accepted", "rejected", "cancelled", "completed"];
  if (!allowed.includes(status)) {
    throw new ApiError(400, "Invalid request status update.");
  }

  const request = await ExchangeRequest.findById(req.params.id)
    .populate("skillRequested", "title teachingMode categoryName")
    .populate("sender", "username fullName")
    .populate("receiver", "username fullName");

  if (!request) {
    throw new ApiError(404, "Exchange request not found.");
  }

  const isSender = String(request.sender._id) === String(req.user._id);
  const isReceiver = String(request.receiver._id) === String(req.user._id);

  if (!isSender && !isReceiver) {
    throw new ApiError(403, "You are not authorized to update this request.");
  }

  if (status === "accepted" || status === "rejected") {
    if (!isReceiver) {
      throw new ApiError(403, "Only the recipient can accept or reject this request.");
    }
    if (request.status !== "pending") {
      throw new ApiError(400, `Cannot ${status} a request that is already ${request.status}.`);
    }
  }

  if (status === "cancelled") {
    if (!isSender && !isReceiver) {
      throw new ApiError(403, "Unauthorized to cancel this request.");
    }
    if (!["pending", "accepted"].includes(request.status)) {
      throw new ApiError(400, `Cannot cancel a request that is already ${request.status}.`);
    }
  }

  if (status === "completed") {
    if (request.status !== "accepted") {
      throw new ApiError(400, "Only accepted requests can be marked as completed.");
    }
  }

  request.status = status;
  request.responseNote = String(responseNote || "").slice(0, 500);
  request.respondedAt = new Date();
  await request.save();

  let createdSession = null;

  if (status === "accepted") {
    // Ensure a conversation exists so both peers can chat immediately
    const participantKey = Conversation.buildKey(request.sender._id, request.receiver._id);
    await Conversation.findOneAndUpdate(
      { participantKey },
      {
        $setOnInsert: {
          participants: [request.sender._id, request.receiver._id],
          participantKey,
          relatedRequest: request._id,
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    // Automatically schedule the proposed session if no time conflict exists
    const startTime = combineDateAndTime(request.proposedDate, request.proposedTime);
    if (startTime && startTime > new Date()) {
      const endTime = new Date(startTime.getTime() + request.duration * 60 * 1000);
      const conflict = await Session.findOne({
        $or: [{ teacher: request.receiver._id }, { student: request.sender._id }],
        status: { $in: ["scheduled", "in_progress", "rescheduled"] },
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
      });

      if (!conflict) {
        createdSession = await Session.create({
          exchangeRequest: request._id,
          teacher: request.receiver._id,
          student: request.sender._id,
          skill: request.skillRequested._id,
          title: `${request.skillRequested.title} Session`,
          description: request.message,
          startTime,
          endTime,
          duration: request.duration,
          mode: request.skillRequested.teachingMode || "Online",
          status: "scheduled",
        });
      }
    }

    await createNotification({
      recipient: request.sender._id,
      actor: req.user._id,
      type: "request_accepted",
      title: "Exchange request accepted",
      message: `${request.receiver.fullName || request.receiver.username} accepted your request for ${request.skillRequested.title}.${createdSession ? " A session has been scheduled." : ""}`,
      link: createdSession ? "/student/sessions" : "/student/requests",
      metadata: { requestId: request._id, sessionId: createdSession?._id },
    });
  } else if (status === "rejected") {
    await createNotification({
      recipient: request.sender._id,
      actor: req.user._id,
      type: "request_rejected",
      title: "Exchange request declined",
      message: `${request.receiver.fullName || request.receiver.username} declined your request for ${request.skillRequested.title}.`,
      link: "/student/requests",
      metadata: { requestId: request._id },
    });
  } else if (status === "cancelled") {
    const notifyTarget = isSender ? request.receiver._id : request.sender._id;
    await createNotification({
      recipient: notifyTarget,
      actor: req.user._id,
      type: "request_cancelled",
      title: "Exchange request cancelled",
      message: `${req.user.fullName || req.user.username} cancelled the request for ${request.skillRequested.title}.`,
      link: isSender ? "/teacher/requests" : "/student/requests",
      metadata: { requestId: request._id },
    });
  }

  const populated = await ExchangeRequest.findById(request._id)
    .populate("sender", "username fullName avatar")
    .populate("receiver", "username fullName avatar")
    .populate("skillRequested", "title categoryName")
    .populate("skillOffered", "title categoryName");

  res.status(200).json({
    success: true,
    message: `Request ${status} successfully.`,
    data: { request: populated, session: createdSession },
  });
});

module.exports = {
  createRequest,
  listSentRequests,
  listReceivedRequests,
  updateRequestStatus,
};

