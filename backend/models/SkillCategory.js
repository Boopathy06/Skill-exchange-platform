const mongoose = require("mongoose");

const SKILL_CATEGORIES = [
  "Programming",
  "Web Development",
  "App Development",
  "Artificial Intelligence",
  "Machine Learning",
  "Data Science",
  "UI/UX Design",
  "Graphic Design",
  "Communication",
  "Languages",
  "Business",
  "Marketing",
  "Finance",
  "Photography",
  "Music",
  "Other",
];

const skillCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      maxlength: 60,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      maxlength: 300,
    },
    icon: {
      type: String,
      default: "Layers",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

skillCategorySchema.statics.DEFAULT_CATEGORIES = SKILL_CATEGORIES;

module.exports = mongoose.model("SkillCategory", skillCategorySchema);

