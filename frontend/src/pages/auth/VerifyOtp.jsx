import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { MailCheck, RotateCw } from "lucide-react";
import AuthLayout from "../../components/layout/AuthLayout";
import { Button, InputField } from "../../components/common/UI";
import { verifyOtp, resendOtp } from "../../services/authService";
import { getErrorMessage } from "../../services/api";

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter the email address you registered with.");
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error("Please enter a valid 6-digit OTP code.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await verifyOtp({ email: email.trim(), otp: otp.trim() });
      toast.success(res.message || "Email verified! You can now sign in.");
      navigate("/login");
    } catch (err) {
      toast.error(getErrorMessage(err, "OTP verification failed."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toast.error("Enter your email address first.");
      return;
    }
    setResending(true);
    try {
      const res = await resendOtp({ email: email.trim(), purpose: "verify_email" });
      toast.success(res.message || "A new verification code has been sent.");
      setCooldown(res.data?.resendCooldownSeconds || 60);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not resend OTP."));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle={
        email
          ? `Enter the 6-digit verification code sent to ${email}. Codes expire in 5 minutes.`
          : "Enter your email address and the 6-digit verification code sent to your inbox."
      }
      footer={
        <Link to="/login" className="font-semibold text-[#174F48] hover:text-[#FF6B1A]">
          Back to Sign In
        </Link>
      }
    >
      <div className="flex justify-center mb-5">
        <div className="w-12 h-12 rounded-2xl bg-[#174F48]/10 text-[#174F48] flex items-center justify-center">
          <MailCheck className="w-6 h-6" />
        </div>
      </div>

      <form onSubmit={handleVerify} className="space-y-4">
        {!location.state?.email && (
          <InputField
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        )}

        <div>
          <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
            6-Digit Verification Code
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            className="w-full px-4 py-3 text-center text-2xl font-mono font-bold tracking-[0.5em] bg-[#F7F8F5] border border-slate-200 rounded-xl text-[#174F48] focus:bg-white focus:border-[#236B5E] focus:outline-none transition"
            required
          />
        </div>

        <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
          Verify Email
        </Button>
      </form>

      <div className="mt-5 text-center">
        <p className="text-xs text-[#64748B] mb-2">Didn&apos;t receive the code?</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleResend}
          loading={resending}
          disabled={cooldown > 0}
        >
          <RotateCw className="w-3.5 h-3.5" />
          {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend OTP"}
        </Button>
      </div>
    </AuthLayout>
  );
}

