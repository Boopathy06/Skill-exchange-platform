import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import AuthLayout from "../../components/layout/AuthLayout";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";
import { Button, InputField } from "../../components/common/UI";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";

const schema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const redirectAfterAuth = (user) => {
    const from = location.state?.from?.pathname;
    if (user?.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
      return;
    }
    if (from && from !== "/login" && from !== "/register") {
      navigate(from, { replace: true });
      return;
    }
    navigate(
      user?.preferredMode === "teacher" ? "/teacher/dashboard" : "/student/dashboard",
      { replace: true }
    );
  };

  const onSubmit = async (values) => {
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.fullName || user.username}!`);
      redirectAfterAuth(user);
    } catch (err) {
      const errDetail = err?.response?.data?.errors?.[0];
      if (errDetail?.message === "UNVERIFIED_EMAIL") {
        toast.warning("Please verify your email first.");
        navigate("/verify-otp", {
          state: { email: errDetail.email || getValues("email") },
        });
        return;
      }
      toast.error(getErrorMessage(err, "Invalid email or password."));
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue teaching, learning, and managing your exchanges."
      footer={
        <>
          New to SkillBridge?{" "}
          <Link to="/register" className="font-semibold text-[#174F48] hover:text-[#FF6B1A]">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <InputField
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          required
          {...register("email")}
        />

        <div className="relative">
          <InputField
            label="Password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete="current-password"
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

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-[#174F48] hover:text-[#FF6B1A]"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
          Sign In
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

      <GoogleAuthButton onSuccess={redirectAfterAuth} />
    </AuthLayout>
  );
}

