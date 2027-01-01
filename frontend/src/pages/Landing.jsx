import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import BrandLogo from "../components/common/BrandLogo";
import { Button, Card, Badge, Avatar } from "../components/common/UI";
import { listSkills, getCategories } from "../services/skillService";
import { useAuth } from "../context/AuthContext";
import heroIllustration from "../assets/register-image.png";

export default function Landing() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [featuredSkills, setFeaturedSkills] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([listSkills({ limit: 6, sort: "rating" }), getCategories()])
      .then(([skillRes, catRes]) => {
        if (!active) return;
        setFeaturedSkills(skillRes?.data?.skills || []);
        setCategories((catRes?.data?.categories || []).slice(0, 8));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const dashboardHref = isAdmin ? "/admin/dashboard" : "/student/dashboard";

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#1E293B]">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo to="/" />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]">
            <Link to="/explore" className="hover:text-[#174F48] transition">
              Explore Skills
            </Link>
            <a href="#how-it-works" className="hover:text-[#174F48] transition">
              How It Works
            </a>
            <a href="#categories" className="hover:text-[#174F48] transition">
              Categories
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to={dashboardHref}>
                <Button variant="primary" size="md">
                  Open Dashboard <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="md">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="accent" size="md">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <Badge tone="primary" className="mb-5 px-3 py-1">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6B1A]" />
              Peer-to-Peer Skill Exchange
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-[#1E293B] tracking-tight leading-[1.12]">
              Teach what you know.{" "}
              <span className="text-[#174F48]">Learn what you need.</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl">
              SkillBridge connects developers, designers, mentors, and lifelong learners for structured 1-on-1 skill swaps—complete with smart matching, scheduling, live chat, and verified reviews.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to={isAuthenticated ? dashboardHref : "/register"}>
                <Button variant="primary" size="lg">
                  {isAuthenticated ? "Go to Workspace" : "Create Free Account"}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/explore">
                <Button variant="secondary" size="lg">
                  Browse Marketplace
                </Button>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#236B5E]" />
                Email OTP &amp; Google Verified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#236B5E]" />
                Both Student &amp; Teacher Modes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#236B5E]" />
                Real-Time Chat &amp; Calendar
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-[#FAF8F4] rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_20px_50px_rgba(23,79,72,0.09)]">
              <img
                src={heroIllustration}
                alt="SkillBridge peer-to-peer skill sharing illustration"
                className="w-full h-auto rounded-2xl object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white border-y border-slate-200/80 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B1A]">
              How SkillBridge Works
            </p>
            <h2 className="text-3xl font-extrabold text-[#1E293B] mt-2 tracking-tight">
              From discovery to your first live session
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Users,
                step: "01",
                title: "Build Your Profile",
                desc: "List the skills you can teach and the skills you want to learn so peers can discover you.",
              },
              {
                icon: RefreshCw,
                step: "02",
                title: "Send Exchange Requests",
                desc: "Propose a skill swap or learning request with a date, time, and introductory message.",
              },
              {
                icon: CalendarCheck,
                step: "03",
                title: "Schedule & Chat",
                desc: "Once accepted, sessions are tracked on your calendar and real-time chat opens automatically.",
              },
              {
                icon: ShieldCheck,
                step: "04",
                title: "Complete & Review",
                desc: "Mark completed sessions, earn exchange points, and leave verified peer feedback.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#174F48]/10 text-[#174F48] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-extrabold text-slate-300">{item.step}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#1E293B] mb-2">{item.title}</h3>
                  <p className="text-sm text-[#64748B] leading-relaxed">{item.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#236B5E]">
              Skill Marketplace
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E293B] mt-1 tracking-tight">
              Explore active skill categories
            </h2>
          </div>
          <Link
            to="/explore"
            className="text-sm font-semibold text-[#174F48] hover:text-[#FF6B1A] inline-flex items-center gap-1 transition"
          >
            View all skills <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.length > 0
            ? categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/explore?category=${encodeURIComponent(cat.name)}`}
                  className="bg-white border border-slate-200/80 rounded-2xl p-5 hover:border-[#236B5E]/40 hover:shadow-md transition group"
                >
                  <p className="font-bold text-sm text-[#1E293B] group-hover:text-[#174F48]">
                    {cat.name}
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">
                    {cat.skillCount || 0} active listing{cat.skillCount === 1 ? "" : "s"}
                  </p>
                </Link>
              ))
            : [
                "Web Development",
                "Programming",
                "UI/UX Design",
                "Data Science",
                "Artificial Intelligence",
                "Languages",
                "Business",
                "Photography",
              ].map((name) => (
                <Link
                  key={name}
                  to={`/explore?category=${encodeURIComponent(name)}`}
                  className="bg-white border border-slate-200/80 rounded-2xl p-5 hover:border-[#236B5E]/40 hover:shadow-md transition group"
                >
                  <p className="font-bold text-sm text-[#1E293B] group-hover:text-[#174F48]">
                    {name}
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">Browse listings</p>
                </Link>
              ))}
        </div>

        {/* Live Featured Skills from Database (only shown when real listings exist) */}
        {featuredSkills.length > 0 && (
          <div className="mt-14">
            <h3 className="text-xl font-bold text-[#1E293B] mb-5">Latest Community Listings</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredSkills.map((skill) => (
                <Link key={skill._id} to={`/skills/${skill._id}`}>
                  <Card hover className="p-5 h-full flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <Badge tone="primary">{skill.categoryName}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E293B]">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {skill.totalReviews > 0 ? skill.averageRating.toFixed(1) : "New"}
                      </span>
                    </div>
                    <h4 className="font-bold text-base text-[#1E293B] line-clamp-1">
                      {skill.title}
                    </h4>
                    <p className="text-xs text-[#64748B] mt-1.5 line-clamp-2 flex-1">
                      {skill.description}
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2.5">
                      <Avatar
                        src={skill.teacher?.avatar}
                        name={skill.teacher?.fullName || skill.teacher?.username}
                        size="xs"
                      />
                      <span className="text-xs font-medium text-[#475569] truncate">
                        {skill.teacher?.fullName || skill.teacher?.username}
                      </span>
                      <span className="ml-auto text-xs text-[#64748B]">
                        {skill.sessionDuration} min
                      </span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Bottom CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="bg-[#174F48] rounded-3xl p-8 sm:p-12 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready to exchange your first skill?
            </h2>
            <p className="text-white/80 text-sm sm:text-base mt-2 leading-relaxed">
              Join SkillBridge in under a minute, verify your email, and connect with peers who want to learn what you know.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/register">
              <Button variant="accent" size="lg">
                Join SkillBridge <MessageSquare className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="lightOutline" size="lg">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <BrandLogo to="/" />
          <p>© {new Date().getFullYear()} SkillBridge — Peer-to-Peer Skill Exchange Platform.</p>
        </div>
      </footer>
    </div>
  );
}

