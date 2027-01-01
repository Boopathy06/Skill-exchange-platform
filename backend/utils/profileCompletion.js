const calculateProfileCompletion = (user) => {
  if (!user) return 0;

  const checks = [
    Boolean(user.fullName && user.fullName.trim().length > 0),
    Boolean(user.avatar && user.avatar.trim().length > 0),
    Boolean(user.bio && user.bio.trim().length >= 20),
    Boolean(user.location && user.location.trim().length > 0),
    Boolean(user.education && user.education.trim().length > 0),
    Array.isArray(user.interests) && user.interests.length > 0,
    Array.isArray(user.skillsOffered) && user.skillsOffered.length > 0,
    Array.isArray(user.skillsWanted) && user.skillsWanted.length > 0,
    Boolean(user.experienceLevel),
    Array.isArray(user.availability) && user.availability.length > 0,
    Array.isArray(user.languages) && user.languages.length > 0,
    Boolean(
      user.socialLinks &&
        (user.socialLinks.linkedin || user.socialLinks.github || user.socialLinks.website || user.socialLinks.twitter)
    ),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

module.exports = { calculateProfileCompletion };

