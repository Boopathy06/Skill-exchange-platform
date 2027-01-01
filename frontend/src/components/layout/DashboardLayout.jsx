import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Compass,
  Send,
  CalendarDays,
  MessageSquare,
  Bell,
  User,
  Settings,
  BookOpen,
  Inbox,
  LogOut,
  Menu,
  X,
  Search,
  ShieldCheck,
  Users,
  Layers,
  Flag,
  GraduationCap,
  Briefcase,
  Bookmark,
} from "lucide-react";
import BrandLogo from "../common/BrandLogo";
import { Avatar } from "../common/UI";
import { useAuth } from "../../context/AuthContext";

const STUDENT_NAV = [
  { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/explore", label: "Browse Skills", icon: Compass },
  { to: "/student/requests", label: "My Requests", icon: Send },
  { to: "/student/sessions", label: "Learning Sessions", icon: CalendarDays },
  { to: "/bookmarks", label: "Saved Skills", icon: Bookmark },
];

const TEACHER_NAV = [
  { to: "/teacher/dashboard", label: "Teacher Studio", icon: LayoutDashboard },
  { to: "/teacher/skills", label: "My Skills", icon: BookOpen },
  { to: "/teacher/requests", label: "Received Requests", icon: Inbox },
  { to: "/teacher/sessions", label: "Teaching Sessions", icon: CalendarDays },
  { to: "/explore", label: "Marketplace", icon: Compass },
];

const ADMIN_NAV = [
  { to: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/users", label: "Manage Users", icon: Users },
  { to: "/admin/skills", label: "Manage Skills", icon: Layers },
  { to: "/admin/reports", label: "Reports & Safety", icon: Flag },
];

const SHARED_NAV = [
  { to: "/messages", label: "Messages", icon: MessageSquare },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/profile", label: "My Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function DashboardLayout({ children, title, subtitle, actions }) {
  const { user, logout, isAdmin, unreadNotifications, switchMode } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  const currentMode = user?.preferredMode === "teacher" ? "teacher" : "student";

  const handleModeSwitch = async (mode) => {
    await switchMode(mode);
    navigate(mode === "teacher" ? "/teacher/dashboard" : "/student/dashboard");
    setSidebarOpen(false);
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (q) {
      navigate(`/explore?search=${encodeURIComponent(q)}`);
      setSearchTerm("");
    }
  };

  const primaryNav = isAdmin
    ? ADMIN_NAV
    : currentMode === "teacher"
      ? TEACHER_NAV
      : STUDENT_NAV;

  const renderNavLink = (item) => {
    const Icon = item.icon;
    const isNotif = item.to === "/notifications";
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={() => setSidebarOpen(false)}
        className={({ isActive }) =>
          `flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
            isActive
              ? "bg-[#174F48] text-white shadow-xs"
              : "text-[#475569] hover:bg-slate-100 hover:text-[#1E293B]"
          }`
        }
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className="w-[18px] h-[18px] shrink-0" />
          <span className="truncate">{item.label}</span>
        </span>
        {isNotif && unreadNotifications > 0 && (
          <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#FF6B1A] text-white">
            {unreadNotifications > 99 ? "99+" : unreadNotifications}
          </span>
        )}
      </NavLink>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 shrink-0">
        <BrandLogo to={isAdmin ? "/admin/dashboard" : "/student/dashboard"} />
        <button
          type="button"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Mode switcher for standard users (Student <-> Teacher) */}
      {!isAdmin && (
        <div className="px-4 pt-4">
          <div className="p-1 bg-[#F7F8F5] border border-slate-200/80 rounded-xl grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => handleModeSwitch("student")}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                currentMode === "student"
                  ? "bg-white text-[#174F48] shadow-xs border border-slate-200/60"
                  : "text-[#64748B] hover:text-[#1E293B]"
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Learn
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch("teacher")}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                currentMode === "teacher"
                  ? "bg-white text-[#174F48] shadow-xs border border-slate-200/60"
                  : "text-[#64748B] hover:text-[#1E293B]"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Teach
            </button>
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="px-4 pt-4">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#174F48]/8 border border-[#174F48]/15 text-[#174F48]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wide">Admin Console</span>
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        <div className="space-y-0.5">
          <p className="px-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            {isAdmin ? "Moderation" : currentMode === "teacher" ? "Teaching" : "Learning"}
          </p>
          {primaryNav.map(renderNavLink)}
        </div>

        <div className="space-y-0.5">
          <p className="px-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Account
          </p>
          {SHARED_NAV.map(renderNavLink)}
        </div>
      </nav>

      {/* Bottom user card */}
      <div className="p-3 border-t border-slate-100 shrink-0">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F7F8F5]">
          <Avatar src={user?.avatar} name={user?.fullName || user?.username} size="sm" online />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#1E293B] truncate">
              {user?.fullName || user?.username}
            </p>
            <p className="text-xs text-[#64748B] truncate">@{user?.username}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8F5]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-50 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form
              onSubmit={handleGlobalSearch}
              className="hidden sm:flex items-center relative max-w-md w-full"
            >
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search skills, topics, or teachers..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-[#F7F8F5] border border-slate-200/90 rounded-xl text-[#1E293B] placeholder:text-slate-400 focus:bg-white focus:border-[#236B5E] focus:outline-none transition"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/notifications"
              className="relative p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#174F48] transition"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#FF6B1A] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </Link>

            <Link
              to="/messages"
              className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#174F48] transition"
              aria-label="Messages"
            >
              <MessageSquare className="w-5 h-5" />
            </Link>

            <Link
              to="/profile"
              className="hidden sm:flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-xl hover:bg-slate-100 transition"
            >
              <Avatar src={user?.avatar} name={user?.fullName || user?.username} size="xs" />
              <span className="text-sm font-semibold text-[#1E293B] max-w-[120px] truncate">
                {user?.fullName?.split(" ")[0] || user?.username}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {(title || actions) && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                {title && (
                  <h1 className="text-2xl font-extrabold text-[#1E293B] tracking-tight">
                    {title}
                  </h1>
                )}
                {subtitle && <p className="text-sm text-[#64748B] mt-1">{subtitle}</p>}
              </div>
              {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

