const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    exchangeRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ExchangeRequest",
      default: null,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Skill",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      default: "",
      maxlength: 1000,
    },
    startTime: {
      type: Date,
      required: true,
      index: true,
    },
    endTime: {
      type: Date,
      required: true,
    },
    duration: {
      type: Number,
      enum: [30, 45, 60, 90, 120],
      default: 60,
    },
    mode: {
      type: String,
      enum: ["Online", "In-Person", "Hybrid"],
      default: "Online",
    },
    meetingLink: {
      type: String,
      default: "",
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ["scheduled", "in_progress", "completed", "cancelled", "rescheduled"],
      default: "scheduled",
      index: true,
    },
    notes: {
      type: String,
      default: "",
      maxlength: 1000,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    cancellationReason: {
      type: String,
      default: "",
      maxlength: 400,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    studentReviewed: {
      type: Boolean,
      default: false,
    },
    teacherReviewed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

sessionSchema.index({ teacher: 1, startTime: 1, endTime: 1, status: 1 });
sessionSchema.index({ student: 1, startTime: 1, endTime: 1, status: 1 });

module.exports = mongoose.model("Session", sessionSchema);

