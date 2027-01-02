import { useEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export default function GoogleAuthButton({ onSuccess }) {
  const { loginWithGoogle } = useAuth();
  const containerRef = useRef(null);
  const [buttonWidth, setButtonWidth] = useState(320);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const measured = Math.floor(el.getBoundingClientRect().width || 320);
      // Google Identity Services requires a pixel width between 200 and 400 (percentages like "100%" are invalid)
      const clamped = Math.min(Math.max(measured, 200), 400);
      setButtonWidth(clamped);
    };

    updateWidth();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <button
        type="button"
        onClick={() =>
          toast.info("Google Sign-In requires VITE_GOOGLE_CLIENT_ID and backend GOOGLE_CLIENT_ID in your .env files.")
        }
        className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-[#1E293B] hover:bg-slate-50 transition cursor-pointer"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        Continue with Google
      </button>
    );
  }

  return (
    <div ref={containerRef} className="flex justify-center w-full min-h-[44px]">
      <GoogleLogin
        onSuccess={async (credentialResponse) => {
          if (!credentialResponse?.credential) {
            toast.error("Google did not return a valid credential. Please try again.");
            return;
          }
          try {
            const user = await loginWithGoogle(credentialResponse.credential);
            toast.success("Signed in with Google!");
            onSuccess?.(user);
          } catch (err) {
            toast.error(getErrorMessage(err, "Google sign-in failed."));
          }
        }}
        onError={() =>
          toast.error(
            "Google sign-in failed. Confirm this site origin is listed under Authorized JavaScript origins in Google Cloud Console."
          )
        }
        shape="rectangular"
        size="large"
        width={buttonWidth}
        text="continue_with"
      />
    </div>
  );
}
