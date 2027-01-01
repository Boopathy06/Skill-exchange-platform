const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { authLimiter, otpLimiter } = require("../middleware/rateLimiters");
const {
  validateBody,
  registerSchema,
  verifyOtpSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleAuthSchema,
} = require("../utils/validators");

router.post("/register", authLimiter, validateBody(registerSchema), authController.register);
router.post("/verify-otp", otpLimiter, validateBody(verifyOtpSchema), authController.verifyEmailOtp);
router.post("/resend-otp", otpLimiter, validateBody(resendOtpSchema), authController.resendOtp);
router.post("/login", authLimiter, validateBody(loginSchema), authController.login);
router.post("/google", authLimiter, validateBody(googleAuthSchema), authController.googleAuth);
router.post("/forgot-password", otpLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
router.post("/reset-password", otpLimiter, validateBody(resetPasswordSchema), authController.resetPassword);
router.post("/logout", authController.logout);
router.get("/me", protect, authController.getMe);

module.exports = router;
