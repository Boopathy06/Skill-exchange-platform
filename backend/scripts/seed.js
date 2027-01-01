require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const SkillCategory = require("../models/SkillCategory");
const { ensureDefaultCategories } = require("../controllers/skillController");

/**
 * Seeds ONLY:
 * 1. Default SkillCategories (16 platform categories).
 * 2. One Administrator account (if none exists for ADMIN_EMAIL).
 *
 * Does NOT insert fake users, fake reviews, or fake activity so the
 * dashboards always reflect real database data.
 */
const seed = async () => {
  await connectDB();
  await ensureDefaultCategories();
  const catCount = await SkillCategory.countDocuments();
  console.log(`Skill categories ready: ${catCount}`);

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@skillbridge.local").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe!Admin123";

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const hash = await bcrypt.hash(adminPassword, 12);
    admin = await User.create({
      username: "admin",
      fullName: "SkillBridge Administrator",
      email: adminEmail,
      mobile: "+10000000000",
      password: hash,
      role: "admin",
      isVerified: true,
      acceptedTerms: true,
      acceptedTermsAt: new Date(),
      bio: "Platform administrator responsible for moderation, safety, and category curation.",
      location: "Global",
    });
    console.log(`Created admin account: ${admin.email}`);
  } else {
    console.log(`Admin account already exists: ${admin.email}`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});

