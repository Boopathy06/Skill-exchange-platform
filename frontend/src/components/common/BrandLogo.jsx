import { Link } from "react-router-dom";

export default function BrandLogo({ dark = false, to = "/" }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 select-none group">
      <span className="w-9 h-9 rounded-xl bg-[#174F48] flex items-center justify-center shadow-xs group-hover:bg-[#236B5E] transition shrink-0">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 15.5C6.2 10.5 9.8 8 14 8C16.2 8 18.2 8.7 20 10"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M20 8.5C17.8 13.5 14.2 16 10 16C7.8 16 5.8 15.3 4 14"
            stroke="#FF6B1A"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="5.5" cy="14.5" r="2" fill="#FF6B1A" />
          <circle cx="18.5" cy="9.5" r="2" fill="#FFFFFF" />
        </svg>
      </span>
      <span
        className={`font-display text-xl font-extrabold tracking-tight ${
          dark ? "text-white" : "text-[#174F48]"
        }`}
      >
        Skill<span className="text-[#FF6B1A]">Bridge</span>
      </span>
    </Link>
  );
}

