const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const OTP = require("../models/OTP");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { generateToken, setAuthCookie, clearAuthCookie } = require("../utils/generateToken");
const { generateOTP, hashOTP, compareOTP } = require("../utils/generateOTP");
const { sendOtpEmail } = require("../services/emailService");
const { calculateProfileCompletion } = require("../utils/profileCompletion");

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;

const formatUserResponse = (user) => {
  const safe = user.toSafeObject ? user.toSafeObject() : { ...user };
  delete safe.password;
  delete safe.googleId;
  delete safe.avatarPublicId;
  safe.profileCompletion = calculateProfileCompletion(safe);
  return safe;
};

const issueOtp = async ({ email, username, purpose }) => {
  const existing = await OTP.findOne({ email, purpose }).sort({ createdAt: -1 });
  if (existing && Date.now() - existing.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
    const remainingSec = Math.ceil(
      (OTP_RESEND_COOLDOWN_MS - (Date.now() - existing.lastSentAt.getTime())) / 1000
    );
    throw new ApiError(
      429,
      `Please wait ${remainingSec} seconds before requesting a new OTP.`
    );
  }

  // Delete older OTPs for the same email & purpose
  await OTP.deleteMany({ email, purpose });

  const otp = generateOTP();
  const otpHash = await hashOTP(otp);

  await OTP.create({
    email,
    purpose,
    otpHash,
    expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
    attempts: 0,
    maxAttempts: MAX_OTP_ATTEMPTS,
    lastSentAt: new Date(),
  });

  const emailResult = await sendOtpEmail({ to: email, username, otp, purpose });
  return { emailResult, resendCooldownSeconds: OTP_RESEND_COOLDOWN_MS / 1000 };
};

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { username, fullName, email, mobile, password, acceptedTerms } = req.validatedBody;
  const normalizedUsername = username.toLowerCase();

  const existingEmail = await User.findOne({ email });
  if (existingEmail) {
    if (!existingEmail.isVerified) {
      throw new ApiError(
        409,
        "This email is already registered but not verified. Please verify your email or request a new OTP."
      );
    }
    throw new ApiError(409, "An account with this email already exists.");
  }

  const existingUsername = await User.findOne({ username: normalizedUsername });
  if (existingUsername) {
    throw new ApiError(409, "That username is already taken. Please choose another.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  // Never trust client-supplied role; always assign "user"
  const user = await User.create({
    username: normalizedUsername,
    fullName: fullName || username,
    email,
    mobile,
    password: hashedPassword,
    authProvider: "local",
    role: "user",
    isVerified: false,
    acceptedTerms: Boolean(acceptedTerms),
    acceptedTermsAt: new Date(),
  });

  let mailStatus = { mode: "smtp", delivered: true };
  try {
    const result = await issueOtp({
      email: user.email,
      username: user.fullName || user.username,
      purpose: "verify_email",
    });
    mailStatus = result.emailResult;
  } catch (err) {
    // Clean up unverified user if real SMTP fails so they can retry cleanly
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  res.status(201).json({
    success: true,
    message:
      mailStatus.mode === "console_dev"
        ? "Account created. SMTP is not configured in dev mode — check backend console for the 6-digit OTP."
        : "Registration successful! A 6-digit verification code has been sent to your email.",
    data: {
      email: user.email,
      resendCooldownSeconds: 60,
      otpExpirySeconds: 300,
    },
  });
});

// POST /api/auth/verify-otp
const verifyEmailOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.validatedBody;

  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(404, "No account found with this email address.");
  }
  if (user.isVerified) {
    return res.status(200).json({
      success: true,
      message: "Email is already verified. You can log in now.",
    });
  }

  const record = await OTP.findOne({ email, purpose: "verify_email" }).sort({ createdAt: -1 });
  if (!record) {
    throw new ApiError(400, "No active OTP found or it has expired. Please request a new code.");
  }

  if (record.expiresAt < new Date()) {
    await OTP.deleteOne({ _id: record._id });
    throw new ApiError(400, "OTP has expired. Please request a new verification code.");
  }

  if (record.attempts >= record.maxAttempts) {
    await OTP.deleteOne({ _id: record._id });
    throw new ApiError(
      429,
      "Maximum verification attempts exceeded. Please request a new OTP."
    );
  }

  const isValid = await compareOTP(otp, record.otpHash);
  if (!isValid) {
    record.attempts += 1;
    await record.save();
    const remaining = Math.max(0, record.maxAttempts - record.attempts);
    throw new ApiError(
      400,
      remaining > 0
        ? `Invalid OTP code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
        : "Invalid OTP code. Maximum attempts reached — please request a new OTP."
    );
  }

  user.isVerified = true;
  await user.save();
  await OTP.deleteMany({ email, purpose: "verify_email" });

  res.status(200).json({
    success: true,
    message: "Email verified successfully! You can now sign in.",
  });
});

// POST /api/auth/resend-otp
const resendOtp = asyncHandler(async (req, res) => {
  const { email, purpose } = req.validatedBody;

  const user = await User.findOne({ email });
  if (!user) {
    // Avoid user enumeration for password reset
    if (purpose === "reset_password") {
      return res.status(200).json({
        success: true,
        message: "If an account exists for this email, a verification code has been sent.",
        data: { resendCooldownSeconds: 60 },
      });
    }
    throw new ApiError(404, "No account found with this email address.");
  }

  if (purpose === "verify_email" && user.isVerified) {
    throw new ApiError(400, "This email address is already verified.");
  }

  const { emailResult, resendCooldownSeconds } = await issueOtp({
    email: user.email,
    username: user.fullName || user.username,
    purpose,
  });

  res.status(200).json({
    success: true,
    message:
      emailResult.mode === "console_dev"
        ? "New OTP generated (dev mode). Check the backend console."
        : "A new 6-digit verification code has been sent to your email.",
    data: { resendCooldownSeconds, otpExpirySeconds: 300 },
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validatedBody;

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (!user.password) {
    throw new ApiError(
      400,
      "This account uses Google Sign-In. Please continue with Google or reset your password."
    );
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (!user.isVerified) {
    throw new ApiError(
      403,
      "Please verify your email address before logging in.",
      [{ field: "verification", message: "UNVERIFIED_EMAIL", email: user.email }]
    );
  }

  if (user.status === "suspended") {
    throw new ApiError(403, "Your account has been suspended. Please contact an administrator.");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = generateToken(user._id, user.role);
  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: "Signed in successfully.",
    data: {
      token,
      user: formatUserResponse(user),
    },
  });
});

// POST /api/auth/google
const googleAuth = asyncHandler(async (req, res) => {
  const { credential } = req.validatedBody;
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    throw new ApiError(
      503,
      "Google Sign-In is not configured on the server yet. Please set GOOGLE_CLIENT_ID."
    );
  }

  const client = new OAuth2Client(clientId);
  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch (err) {
    console.error("[GOOGLE AUTH] verifyIdToken failed:", err.message);
    throw new ApiError(401, "Invalid or expired Google authentication token.");
  }

  if (!payload || !payload.email || !payload.email_verified) {
    throw new ApiError(401, "Google account email is not verified.");
  }

  const email = payload.email.toLowerCase();
  const googleId = payload.sub;
  const fullName = payload.name || email.split("@")[0];
  const picture = payload.picture || "";

  let user = await User.findOne({ $or: [{ googleId }, { email }] });

  if (user) {
    if (user.status === "suspended") {
      throw new ApiError(403, "Your account has been suspended.");
    }
    // Safe account linking on verified email match
    if (!user.googleId) {
      user.googleId = googleId;
      user.authProvider = user.authProvider === "local" ? "both" : user.authProvider;
    }
    if (!user.isVerified) {
      user.isVerified = true;
    }
    if (!user.avatar && picture) {
      user.avatar = picture;
    }
    user.lastLoginAt = new Date();
    await user.save();
  } else {
    // Generate unique username from email prefix (always >= 3 chars)
    let baseUsername = email
      .split("@")[0]
      .replace(/[^a-zA-Z0-9_.-]/g, "")
      .slice(0, 20);
    if (baseUsername.length < 3) {
      baseUsername = `${baseUsername || "user"}_sb`;
    }
    let candidate = baseUsername;
    let suffix = 1;
    while (await User.exists({ username: candidate })) {
      candidate = `${baseUsername}${suffix}`;
      suffix += 1;
    }

    user = await User.create({
      username: candidate,
      fullName,
      email,
      googleId,
      authProvider: "google",
      avatar: picture,
      role: "user",
      isVerified: true,
      acceptedTerms: true,
      acceptedTermsAt: new Date(),
      lastLoginAt: new Date(),
    });
  }

  const token = generateToken(user._id, user.role);
  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: "Signed in with Google.",
    data: {
      token,
      user: formatUserResponse(user),
    },
  });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.validatedBody;
  const user = await User.findOne({ email });

  if (user && user.status === "active") {
    await issueOtp({
      email: user.email,
      username: user.fullName || user.username,
      purpose: "reset_password",
    });
  }

  res.status(200).json({
    success: true,
    message: "If an account exists for that email, a 6-digit password reset code has been sent.",
    data: { resendCooldownSeconds: 60 },
  });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.validatedBody;

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new ApiError(400, "Invalid email or verification code.");
  }

  const record = await OTP.findOne({ email, purpose: "reset_password" }).sort({ createdAt: -1 });
  if (!record || record.expiresAt < new Date()) {
    throw new ApiError(400, "Verification code has expired or is invalid. Please request a new one.");
  }

  if (record.attempts >= record.maxAttempts) {
    await OTP.deleteOne({ _id: record._id });
    throw new ApiError(429, "Maximum attempts exceeded. Please request a new code.");
  }

  const isValid = await compareOTP(otp, record.otpHash);
  if (!isValid) {
    record.attempts += 1;
    await record.save();
    throw new ApiError(400, "Invalid verification code.");
  }

  user.password = await bcrypt.hash(newPassword, 12);
  user.isVerified = true;
  if (user.authProvider === "google") {
    user.authProvider = "both";
  }
  await user.save();
  await OTP.deleteMany({ email, purpose: "reset_password" });

  res.status(200).json({
    success: true,
    message: "Password reset successfully. You can now sign in with your new password.",
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User not found.");
  }
  res.status(200).json({
    success: true,
    data: {
      user: formatUserResponse(user),
    },
  });
});

module.exports = {
  register,
  verifyEmailOtp,
  resendOtp,
  login,
  googleAuth,
  forgotPassword,
  resetPassword,
  logout,
  getMe,
  formatUserResponse,
};

