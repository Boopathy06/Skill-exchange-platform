import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import AuthLayout from "../../components/layout/AuthLayout";
import { Button, InputField } from "../../components/common/UI";
import { forgotPassword } from "../../services/authService";
import { getErrorMessage } from "../../services/api";

const schema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export default function ForgotPassword() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async ({ email }) => {
    try {
      const res = await forgotPassword(email);
      toast.success(res.message || "Reset code sent if your account exists.");
      navigate("/reset-password", { state: { email } });
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to send reset code."));
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your registered email and we'll send you a 6-digit code to reset your password."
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
          placeholder="you@example.com"
          error={errors.email?.message}
          required
          {...register("email")}
        />
        <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
          Send Reset Code
        </Button>
      </form>
    </AuthLayout>
  );
}

