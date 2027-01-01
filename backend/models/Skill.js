const mongoose = require("mongoose");

const skillSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Skill title is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SkillCategory",
      required: [true, "Category is required"],
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Skill description is required"],
      trim: true,
      minlength: 20,
      maxlength: 2000,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    proficiency: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced", "Expert"],
      default: "Intermediate",
    },
    yearsOfExperience: {
      type: Number,
      min: 0,
      max: 60,
      default: 1,
    },
    learningOutcomes: {
      type: [String],
      default: [],
    },
    availableSlots: [
      {
        day: {
          type: String,
          enum: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
          required: true,
        },
        startTime: { type: String, required: true }, // HH:mm
        endTime: { type: String, required: true },   // HH:mm
      },
    ],
    sessionDuration: {
      type: Number,
      enum: [30, 45, 60, 90, 120],
      default: 60,
    },
    teachingMode: {
      type: String,
      enum: ["Online", "In-Person", "Hybrid"],
      default: "Online",
    },
    availabilityStatus: {
      type: String,
      enum: ["Available", "Limited", "Paused"],
      default: "Available",
    },
    tags: {
      type: [String],
      default: [],
    },
    portfolioImages: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: "" },
        caption: { type: String, default: "" },
      },
    ],
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    totalSessions: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    moderationStatus: {
      type: String,
      enum: ["approved", "flagged", "removed"],
      default: "approved",
    },
    moderationNote: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

skillSchema.index({ title: "text", description: "text", categoryName: "text", tags: "text" });
skillSchema.index({ category: 1, isActive: 1, moderationStatus: 1 });
skillSchema.index({ averageRating: -1, yearsOfExperience: -1 });
skillSchema.index({ teacher: 1, isActive: 1 });

module.exports = mongoose.model("Skill", skillSchema);

