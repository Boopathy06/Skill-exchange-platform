import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import AuthLayout from "../../components/layout/AuthLayout";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";
import { Button, InputField } from "../../components/common/UI";
import { registerUser } from "../../services/authService";
import { getErrorMessage } from "../../services/api";

const schema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(30, "Username must be at most 30 characters")
      .regex(/^[a-zA-Z0-9_.-]+$/, "Letters, numbers, underscores, dots, and hyphens only"),
    fullName: z.string().trim().min(2, "Full name is required").max(80),
    email: z.string().trim().email("Please enter a valid email address"),
    mobile: z
      .string()
      .trim()
      .regex(/^[+]?[\d\s\-()]{8,18}$/, "Please enter a valid mobile number"),
    password: z
      .string()
      .min(8, "Minimum 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[a-z]/, "Include at least one lowercase letter")
      .regex(/\d/, "Include at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    acceptedTerms: z.boolean().refine((v) => v === true, {
      message: "You must accept the terms and conditions",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export default function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      username: "",
      fullName: "",
      email: "",
      mobile: "",
      password: "",
      confirmPassword: "",
      acceptedTerms: false,
    },
  });

  const onSubmit = async (values) => {
    try {
      const res = await registerUser(values);
      toast.success(res.message || "OTP sent to your email!");
      navigate("/verify-otp", { state: { email: values.email } });
    } catch (err) {
      toast.error(getErrorMessage(err, "Registration failed. Please check your details."));
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join SkillBridge to teach skills you know and learn from peers worldwide."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-[#174F48] hover:text-[#FF6B1A]">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid sm:grid-cols-2 gap-3.5">
          <InputField
            label="Full Name"
            placeholder="Alex Rivera"
            autoComplete="name"
            error={errors.fullName?.message}
            required
            {...register("fullName")}
          />
          <InputField
            label="Username"
            placeholder="alex_rivera"
            autoComplete="username"
            error={errors.username?.message}
            required
            {...register("username")}
          />
        </div>

        <InputField
          label="Email Address"
          type="email"
          placeholder="alex@example.com"
          autoComplete="email"
          error={errors.email?.message}
          required
          {...register("email")}
        />

        <InputField
          label="Mobile Number"
          type="tel"
          placeholder="+1 555 234 5678"
          autoComplete="tel"
          error={errors.mobile?.message}
          required
          {...register("mobile")}
        />

        <div className="relative">
          <InputField
            label="Password"
            type={showPassword ? "text" : "password"}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            hint="Use uppercase, lowercase, and at least one number."
            error={errors.password?.message}
            required
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <InputField
          label="Confirm Password"
          type={showPassword ? "text" : "password"}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          required
          {...register("confirmPassword")}
        />

        <div>
          <label className="flex items-start gap-2.5 text-xs text-[#475569] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#174F48] focus:ring-[#236B5E]"
              {...register("acceptedTerms")}
            />
            <span>
              I agree to the SkillBridge{" "}
              <span className="font-semibold text-[#174F48]">Terms of Service</span> and{" "}
              <span className="font-semibold text-[#174F48]">Community Guidelines</span>.
            </span>
          </label>
          {errors.acceptedTerms && (
            <p className="text-xs text-rose-600 mt-1">{errors.acceptedTerms.message}</p>
          )}
        </div>

        <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
          Create Account
        </Button>
      </form>

      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-white px-3 text-slate-400 font-semibold">Or</span>
        </div>
      </div>

      <GoogleAuthButton
        onSuccess={(user) =>
          navigate(user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard")
        }
      />
    </AuthLayout>
  );
}

