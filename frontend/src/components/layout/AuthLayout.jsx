import BrandLogo from "../common/BrandLogo";
import heroIllustration from "../../assets/register-image.png";
import { ShieldCheck, RefreshCw, MessageSquareText } from "lucide-react";

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-[#F7F8F5] grid lg:grid-cols-12">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 flex-col justify-between bg-[#174F48] text-white p-10 xl:p-14 relative overflow-hidden">
        <div className="relative z-10">
          <BrandLogo dark to="/" />
        </div>

        <div className="relative z-10 my-8 flex flex-col items-center">
          <div className="bg-[#FAF8F4] rounded-3xl p-4 shadow-2xl border border-white/15 max-w-lg w-full">
            <img
              src={heroIllustration}
              alt="Peers teaching and learning skills together on SkillBridge"
              className="w-full h-auto rounded-2xl object-cover"
            />
          </div>

          <div className="mt-8 max-w-lg w-full">
            <h2 className="text-2xl xl:text-3xl font-extrabold tracking-tight leading-snug">
              Trade knowledge directly with motivated peers.
            </h2>
            <p className="text-white/80 text-sm mt-2.5 leading-relaxed">
              Teach what you know well, schedule structured sessions, and learn new skills from verified community members.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3 text-xs">
              <div className="bg-white/10 border border-white/10 rounded-xl p-3">
                <RefreshCw className="w-4 h-4 text-[#FF6B1A] mb-1.5" />
                <p className="font-semibold">Mutual Swaps</p>
                <p className="text-white/70 mt-0.5">Teach &amp; learn flexibly</p>
              </div>
              <div className="bg-white/10 border border-white/10 rounded-xl p-3">
                <MessageSquareText className="w-4 h-4 text-[#FF6B1A] mb-1.5" />
                <p className="font-semibold">Live Chat</p>
                <p className="text-white/70 mt-0.5">Coordinate in real time</p>
              </div>
              <div className="bg-white/10 border border-white/10 rounded-xl p-3">
                <ShieldCheck className="w-4 h-4 text-[#FF6B1A] mb-1.5" />
                <p className="font-semibold">Verified Peers</p>
                <p className="text-white/70 mt-0.5">OTP &amp; OAuth security</p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/60">
          © {new Date().getFullYear()} SkillBridge — Peer-to-Peer Skill Exchange Platform
        </p>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-7 xl:col-span-6 flex flex-col justify-center items-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <BrandLogo to="/" />
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_8px_30px_rgba(15,23,42,0.05)] p-7 sm:p-9">
            <div className="mb-6">
              <h1 className="text-2xl font-extrabold text-[#1E293B] tracking-tight">{title}</h1>
              {subtitle && (
                <p className="text-sm text-[#64748B] mt-1.5 leading-relaxed">{subtitle}</p>
              )}
            </div>
            {children}
          </div>

          {footer && <div className="mt-6 text-center text-sm text-[#64748B]">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

