const User = require("../models/User");
const Skill = require("../models/Skill");

const normalizeTerms = (arr = []) => {
  return arr
    .filter(Boolean)
    .map((s) => String(s).trim().toLowerCase())
    .filter((s) => s.length >= 2);
};

const matchesTerm = (target, terms) => {
  if (!target || terms.length === 0) return false;
  const hay = String(target).toLowerCase();
  return terms.some((t) => hay.includes(t) || t.includes(hay));
};

/**
 * Transparent rule-based recommendation engine:
 * 1. Matches skills the current user wants to learn with skills other users offer.
 * 2. Boosts mutual/complementary swaps (the other user wants something this user offers).
 * 3. Adds modest weight for verified high ratings and teaching experience.
 */
const getRecommendedMatches = async (currentUser, limit = 6) => {
  if (!currentUser) return [];

  const wanted = normalizeTerms(currentUser.skillsWanted);
  const offered = normalizeTerms(currentUser.skillsOffered);
  const interests = normalizeTerms(currentUser.interests);

  const candidates = await Skill.find({
    teacher: { $ne: currentUser._id },
    isActive: true,
    moderationStatus: "approved",
    availabilityStatus: { $ne: "Paused" },
  })
    .populate(
      "teacher",
      "username fullName avatar location experienceLevel skillsOffered skillsWanted averageRating totalReviews completedExchanges isOnline status"
    )
    .sort({ averageRating: -1, yearsOfExperience: -1 })
    .limit(100)
    .lean();

  const scored = [];
  const seenTeachers = new Set();

  for (const skill of candidates) {
    if (!skill.teacher || skill.teacher.status === "suspended") continue;

    let score = 0;
    const reasons = [];

    const skillText = `${skill.title} ${skill.categoryName} ${(skill.tags || []).join(" ")}`;

    if (wanted.length > 0 && matchesTerm(skillText, wanted)) {
      score += 50;
      reasons.push(`Matches your interest in learning ${skill.title}`);
    } else if (interests.length > 0 && matchesTerm(skillText, interests)) {
      score += 20;
      reasons.push(`Aligned with your interests (${skill.categoryName})`);
    }

    const teacherWanted = normalizeTerms(skill.teacher.skillsWanted);
    if (offered.length > 0 && teacherWanted.length > 0) {
      const mutual = offered.find((mine) => matchesTerm(mine, teacherWanted));
      if (mutual) {
        score += 35;
        reasons.push(`Mutual swap: they want to learn ${mutual}`);
      }
    }

    if (skill.averageRating >= 4) {
      score += 10;
    } else if (skill.averageRating >= 3) {
      score += 5;
    }

    if (skill.yearsOfExperience >= 3) {
      score += 5;
    }

    if (reasons.length === 0) {
      reasons.push(`Top-rated in ${skill.categoryName}`);
    }

    scored.push({
      skill,
      teacher: skill.teacher,
      matchScore: Math.min(score, 100),
      isMutualSwap: score >= 80 || reasons.some((r) => r.startsWith("Mutual swap")),
      matchReasons: reasons,
    });
  }

  scored.sort((a, b) => b.matchScore - a.matchScore || (b.skill.averageRating || 0) - (a.skill.averageRating || 0));

  const results = [];
  for (const item of scored) {
    const teacherId = String(item.teacher._id);
    if (seenTeachers.has(teacherId) && results.length < limit) continue;
    seenTeachers.add(teacherId);
    results.push(item);
    if (results.length >= limit) break;
  }

  // If fewer unique teachers matched, fill remaining from top scored
  if (results.length < limit) {
    for (const item of scored) {
      if (results.some((r) => String(r.skill._id) === String(item.skill._id))) continue;
      results.push(item);
      if (results.length >= limit) break;
    }
  }

  return results;
};

const getRecommendedTeachers = async (currentUser, limit = 6) => {
  const matches = await getRecommendedMatches(currentUser, limit);
  if (matches.length > 0) return matches;

  const fallbackTeachers = await User.find({
    _id: { $ne: currentUser?._id },
    isVerified: true,
    status: "active",
    role: "user",
  })
    .select(
      "username fullName avatar location experienceLevel skillsOffered skillsWanted averageRating totalReviews completedExchanges isOnline"
    )
    .sort({ averageRating: -1, completedExchanges: -1 })
    .limit(limit)
    .lean();

  return fallbackTeachers.map((teacher) => ({
    skill: null,
    teacher,
    matchScore: 0,
    isMutualSwap: false,
    matchReasons: ["Active community member"],
  }));
};

module.exports = { getRecommendedMatches, getRecommendedTeachers };

