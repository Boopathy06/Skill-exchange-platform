const { z } = require("zod");
const ApiError = require("./ApiError");

const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.issues || [];
    const formatted = issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    }));
    return next(
      new ApiError(400, formatted[0]?.message || "Invalid request data.", formatted)
    );
  }
  req.validatedBody = result.data;
  next();
};

const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(30, "Username must be at most 30 characters")
      .regex(/^[a-zA-Z0-9_.-]+$/, "Username can only contain letters, numbers, underscores, dots, and hyphens"),
    fullName: z.string().trim().max(80).optional(),
    email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
    mobile: z
      .string()
      .trim()
      .regex(/^[+]?[\d\s\-()]{8,18}$/, "Please enter a valid mobile number"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100)
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/\d/, "Password must contain at least one number"),
    confirmPassword: z.string().optional(),
    acceptedTerms: z.boolean().refine((v) => v === true, {
      message: "You must accept the terms and conditions",
    }),
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.password === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

const verifyOtpSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit number"),
});

const resendOtpSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  purpose: z.enum(["verify_email", "reset_password"]).default("verify_email"),
});

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
});

const resetPasswordSchema = z
  .object({
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    otp: z.string().trim().regex(/^\d{6}$/, "OTP must be a 6-digit number"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100)
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/\d/, "Password must contain at least one number"),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.newPassword === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

const googleAuthSchema = z.object({
  credential: z.string().min(10, "Google credential token is required"),
});

const skillSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(100),
  category: z.string().trim().min(1, "Category is required"),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(2000),
  proficiency: z.enum(["Beginner", "Intermediate", "Advanced", "Expert"]).default("Intermediate"),
  yearsOfExperience: z.coerce.number().min(0).max(60).default(1),
  learningOutcomes: z.array(z.string().trim().min(1).max(200)).max(10).optional().default([]),
  availableSlots: z
    .array(
      z.object({
        day: z.enum([
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ]),
        startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm format"),
        endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm format"),
      })
    )
    .optional()
    .default([]),
  sessionDuration: z.coerce.number().refine((v) => [30, 45, 60, 90, 120].includes(v), {
    message: "Duration must be 30, 45, 60, 90, or 120 minutes",
  }).default(60),
  teachingMode: z.enum(["Online", "In-Person", "Hybrid"]).default("Online"),
  availabilityStatus: z.enum(["Available", "Limited", "Paused"]).default("Available"),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional().default([]),
});

const requestSchema = z.object({
  skillRequested: z.string().trim().min(1, "Requested skill is required"),
  skillOffered: z.string().trim().optional().nullable(),
  skillOfferedText: z.string().trim().max(120).optional().default(""),
  exchangeType: z.enum(["swap", "learning"]).default("swap"),
  message: z.string().trim().min(10, "Please write a brief message (at least 10 characters)").max(1000),
  proposedDate: z.string().min(1, "Proposed date is required"),
  proposedTime: z.string().regex(/^\d{2}:\d{2}$/, "Time must be in HH:mm format"),
  duration: z.coerce.number().refine((v) => [30, 45, 60, 90, 120].includes(v), {
    message: "Duration must be 30, 45, 60, 90, or 120 minutes",
  }).default(60),
});

const sessionCreateSchema = z.object({
  exchangeRequest: z.string().optional().nullable(),
  skill: z.string().trim().min(1, "Skill is required"),
  student: z.string().optional(),
  teacher: z.string().optional(),
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().max(1000).optional().default(""),
  startTime: z.string().min(1, "Start date and time are required"),
  duration: z.coerce.number().refine((v) => [30, 45, 60, 90, 120].includes(v), {
    message: "Duration must be 30, 45, 60, 90, or 120 minutes",
  }).default(60),
  mode: z.enum(["Online", "In-Person", "Hybrid"]).default("Online"),
  meetingLink: z.string().trim().max(500).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
});

const reviewSchema = z.object({
  sessionId: z.string().trim().min(1, "Session is required"),
  rating: z.coerce.number().int().min(1, "Rating must be 1 to 5").max(5, "Rating must be 1 to 5"),
  comment: z.string().trim().min(5, "Feedback must be at least 5 characters").max(1000),
});

const reportSchema = z.object({
  targetType: z.enum(["user", "skill"]),
  reportedUser: z.string().optional().nullable(),
  reportedSkill: z.string().optional().nullable(),
  reason: z.enum([
    "Spam or misleading",
    "Inappropriate content",
    "Harassment or abuse",
    "No-show or scam",
    "Impersonation",
    "Other",
  ]),
  details: z.string().trim().min(10, "Please provide at least 10 characters of detail").max(1500),
});

module.exports = {
  validateBody,
  registerSchema,
  verifyOtpSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleAuthSchema,
  skillSchema,
  requestSchema,
  sessionCreateSchema,
  reviewSchema,
  reportSchema,
};

