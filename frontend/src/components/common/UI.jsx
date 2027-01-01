import { Loader2, Star, X } from "lucide-react";
import { getInitials, STATUS_STYLES } from "../../utils/formatters";

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap";

  const variants = {
    primary: "bg-[#174F48] text-white hover:bg-[#236B5E] shadow-xs active:scale-[0.99]",
    accent: "bg-[#FF6B1A] text-white hover:bg-[#E55A0F] shadow-xs active:scale-[0.99]",
    secondary: "bg-white text-[#1E293B] border border-slate-200 hover:bg-slate-50 hover:border-slate-300",
    ghost: "text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100",
    dangerGhost: "text-rose-600 hover:text-rose-700 hover:bg-rose-50",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
    outline: "border border-[#174F48] text-[#174F48] hover:bg-[#174F48]/5",
    lightOutline: "border border-white/30 bg-white/10 text-white hover:bg-white/20",
  };

  const sizes = {
    sm: "text-xs px-3 py-1.5",
    md: "text-sm px-4 py-2.5",
    lg: "text-sm px-5 py-3",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ children, className = "", hover = false, variant = "default" }) {
  const variants = {
    default: "bg-white border border-slate-200/80 text-[#1E293B]",
    brand: "bg-[#174F48] border border-[#174F48] text-white",
    tinted: "bg-[#F7F8F5] border border-slate-200/80 text-[#1E293B]",
  };
  return (
    <div
      className={`${variants[variant] || variants.default} rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
        hover ? "transition-all duration-200 hover:shadow-[0_6px_20px_rgba(23,79,72,0.08)] hover:border-[#236B5E]/30" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({ children, tone = "default", className = "" }) {
  const tones = {
    default: "bg-slate-100 text-slate-700 border-slate-200",
    primary: "bg-[#174F48]/10 text-[#174F48] border-[#174F48]/20",
    accent: "bg-[#FF6B1A]/10 text-[#D95308] border-[#FF6B1A]/20",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warning: "bg-amber-50 text-amber-700 border-amber-200",
    danger: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
        tones[tone] || tones.default
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200";
  const label = String(status || "unknown").replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full border capitalize ${style}`}
    >
      {label}
    </span>
  );
}

export function Avatar({ src, name = "", size = "md", online = false, className = "" }) {
  const sizes = {
    xs: "w-7 h-7 text-[10px]",
    sm: "w-9 h-9 text-xs",
    md: "w-11 h-11 text-sm",
    lg: "w-16 h-16 text-lg",
    xl: "w-24 h-24 text-2xl",
  };

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name || "User avatar"}
          className={`${sizes[size]} rounded-full object-cover border border-slate-200`}
        />
      ) : (
        <div
          className={`${sizes[size]} rounded-full bg-[#174F48] text-white font-bold flex items-center justify-center border border-[#174F48]/20`}
        >
          {getInitials(name)}
        </div>
      )}
      {online && (
        <span
          className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full"
          title="Online"
        />
      )}
    </div>
  );
}

export function RatingStars({ rating = 0, count, size = 14, showEmpty = false }) {
  const rounded = Math.round(Number(rating) || 0);
  if (!count && !showEmpty && Number(rating) === 0) {
    return <span className="text-xs text-[#64748B]">No ratings yet</span>;
  }
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex items-center">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            size={size}
            className={
              i <= rounded ? "fill-amber-400 text-amber-400" : "text-slate-300"
            }
          />
        ))}
      </span>
      <span className="text-xs font-semibold text-[#1E293B]">
        {Number(rating || 0).toFixed(1)}
      </span>
      {count !== undefined && (
        <span className="text-xs text-[#64748B]">({count})</span>
      )}
    </span>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse bg-slate-200/80 rounded-xl ${className}`} />;
}

export function PageLoader({ message = "Loading..." }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-[#64748B]">
      <Loader2 className="w-8 h-8 animate-spin text-[#174F48]" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-[#174F48]/8 text-[#174F48] flex items-center justify-center mb-4">
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h3 className="text-base font-bold text-[#1E293B] mb-1.5">{title}</h3>
      {description && (
        <p className="text-sm text-[#64748B] max-w-sm mb-5 leading-relaxed">{description}</p>
      )}
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, size = "md" }) {
  if (!open) return null;
  const widths = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full ${widths[size]} bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-[#1E293B]">{title}</h2>
            {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function InputField({ label, error, hint, className = "", ...props }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
          {label}
          {props.required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <input
        className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl text-[#1E293B] placeholder:text-slate-400 transition focus:border-[#236B5E] focus:ring-2 focus:ring-[#236B5E]/15 focus:outline-none ${
          error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200" : "border-slate-200"
        }`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-[#64748B] mt-1">{hint}</p>}
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

export function TextareaField({ label, error, hint, className = "", ...props }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
          {label}
          {props.required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <textarea
        className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl text-[#1E293B] placeholder:text-slate-400 transition focus:border-[#236B5E] focus:ring-2 focus:ring-[#236B5E]/15 focus:outline-none ${
          error ? "border-rose-400" : "border-slate-200"
        }`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-[#64748B] mt-1">{hint}</p>}
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

export function SelectField({ label, error, children, className = "", ...props }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
          {label}
          {props.required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <select
        className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl text-[#1E293B] transition focus:border-[#236B5E] focus:ring-2 focus:ring-[#236B5E]/15 focus:outline-none ${
          error ? "border-rose-400" : "border-slate-200"
        }`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, hint, tone = "primary" }) {
  const tones = {
    primary: "bg-[#174F48]/10 text-[#174F48]",
    accent: "bg-[#FF6B1A]/10 text-[#FF6B1A]",
    secondary: "bg-[#236B5E]/10 text-[#236B5E]",
    slate: "bg-slate-100 text-slate-700",
    rose: "bg-rose-50 text-rose-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <Card className="p-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">{label}</p>
        <p className="text-2xl font-extrabold text-[#1E293B] mt-1.5 tabular-nums">{value}</p>
        {hint && <p className="text-xs text-[#64748B] mt-1">{hint}</p>}
      </div>
      {Icon && (
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${tones[tone]}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </Card>
  );
}

