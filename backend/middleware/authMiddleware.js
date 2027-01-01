const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyToken } = require("../utils/generateToken");

const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.sb_token) {
    return req.cookies.sb_token;
  }
  return null;
};

const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new ApiError(401, "Authentication required. Please log in.");
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    throw new ApiError(401, "Invalid or expired session. Please log in again.");
  }

  const user = await User.findById(decoded.id).select("-password");
  if (!user) {
    throw new ApiError(401, "Account associated with this token no longer exists.");
  }

  if (user.status === "suspended") {
    throw new ApiError(403, "Your account has been suspended. Contact support for assistance.");
  }

  if (!user.isVerified) {
    throw new ApiError(403, "Please verify your email address to access this resource.");
  }

  req.user = user;
  next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select("-password");
    if (user && user.status === "active" && user.isVerified) {
      req.user = user;
    }
  } catch (_) {
    // ignore invalid optional token
  }
  next();
});

module.exports = { protect, optionalAuth, extractToken };

