const mongoose = require("mongoose");

const exchangeRequestSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    skillRequested: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Skill",
      required: true,
    },
    skillOffered: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Skill",
      default: null,
    },
    skillOfferedText: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    exchangeType: {
      type: String,
      enum: ["swap", "learning"],
      default: "swap",
    },
    message: {
      type: String,
      required: [true, "Please include a message with your request"],
      trim: true,
      maxlength: 1000,
    },
    proposedDate: {
      type: Date,
      required: [true, "Proposed date is required"],
    },
    proposedTime: {
      type: String, // HH:mm
      required: [true, "Proposed time is required"],
    },
    duration: {
      type: Number,
      enum: [30, 45, 60, 90, 120],
      default: 60,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "cancelled", "completed"],
      default: "pending",
      index: true,
    },
    responseNote: {
      type: String,
      default: "",
      maxlength: 500,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

exchangeRequestSchema.index(
  { sender: 1, receiver: 1, skillRequested: 1, status: 1 },
  { name: "duplicate_request_lookup" }
);

module.exports = mongoose.model("ExchangeRequest", exchangeRequestSchema);

