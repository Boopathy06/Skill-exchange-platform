import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import AuthLayout from "../../components/layout/AuthLayout";
import { Button, InputField } from "../../components/common/UI";
import { resetPassword } from "../../services/authService";
import { getErrorMessage } from "../../services/api";

const schema = z
  .object({
    email: z.string().trim().email("Valid email required"),
    otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
    newPassword: z
      .string()
      .min(8, "Minimum 8 characters")
      .regex(/[A-Z]/, "Include an uppercase letter")
      .regex(/[a-z]/, "Include a lowercase letter")
      .regex(/\d/, "Include a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      email: location.state?.email || "",
      otp: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values) => {
    try {
      const res = await resetPassword(values);
      toast.success(res.message || "Password reset successfully.");
      navigate("/login");
    } catch (err) {
      toast.error(getErrorMessage(err, "Password reset failed."));
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Enter the 6-digit code from your email along with your new password."
      footer={
        <Link to="/login" className="font-semibold text-[#174F48] hover:text-[#FF6B1A]">
          Back to Sign In
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <InputField
          label="Email Address"
          type="email"
          error={errors.email?.message}
          required
          {...register("email")}
        />
        <InputField
          label="6-Digit Reset Code"
          maxLength={6}
          placeholder="000000"
          error={errors.otp?.message}
          required
          {...register("otp")}
        />
        <InputField
          label="New Password"
          type="password"
          placeholder="At least 8 characters"
          error={errors.newPassword?.message}
          required
          {...register("newPassword")}
        />
        <InputField
          label="Confirm New Password"
          type="password"
          placeholder="Re-enter new password"
          error={errors.confirmPassword?.message}
          required
          {...register("confirmPassword")}
        />
        <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
          Reset Password
        </Button>
      </form>
    </AuthLayout>
  );
}

