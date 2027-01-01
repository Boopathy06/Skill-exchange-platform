import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  Compass,
  Send,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import DashboardLayout from "../../components/layout/DashboardLayout";
import {
  Avatar,
  Badge,
  Button,
  Card,
  PageLoader,
  RatingStars,
  StatCard,
  StatusBadge,
} from "../../components/common/UI";
import { getStudentDashboard } from "../../services/userService";
import { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../utils/formatters";

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStudentDashboard()
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Student Dashboard">
        <PageLoader message="Loading your learning overview..." />
      </DashboardLayout>
    );
  }

  const {
    user,
    stats = {},
    recommendations = [],
    activeSessions = [],
    recentRequests = [],
    recentlyViewed = [],
    activitySeries = [],
  } = data || {};

  const completion = user?.profileCompletion || 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <Card
          variant="brand"
          className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
        >
          <div className="space-y-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white/70">
                Student Workspace
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-1">
                Welcome back, {user?.fullName?.split(" ")[0] || user?.username}
              </h1>
              <p className="text-sm text-white/80 mt-1.5 max-w-xl leading-relaxed">
                Continue learning from verified peers, track your upcoming sessions, and discover mutual skill swaps tailored to your goals.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link to="/explore">
                <Button variant="accent" size="md">
                  <Compass className="w-4 h-4" /> Explore Skills
                </Button>
              </Link>
              <Link to="/teacher/skills">
                <Button variant="lightOutline" size="md">
                  Offer a Skill
                </Button>
              </Link>
            </div>
          </div>

          {completion < 100 && (
            <div className="bg-white/10 border border-white/15 rounded-2xl p-4 sm:p-5 min-w-[260px] shrink-0">
              <div className="flex items-center justify-between text-xs font-semibold text-white mb-2.5">
                <span>Profile Completion</span>
                <span className="text-[#FF8A4C]">{completion}%</span>
              </div>
              <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FF6B1A] rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(4, completion)}%` }}
                />
              </div>
              <p className="text-[11px] text-white/75 mt-2.5">
                Add your bio, skills wanted, and availability for stronger peer matches.
              </p>
              <Link
                to="/profile"
                className="inline-flex items-center gap-1 text-xs font-semibold text-white mt-3 hover:text-[#FF8A4C] transition"
              >
                Complete profile <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </Card>

        {/* Stats Row */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Upcoming Sessions"
            value={stats.upcomingSessions || 0}
            icon={CalendarDays}
            tone="primary"
          />
          <StatCard
            label="Pending Requests"
            value={stats.pendingRequests || 0}
            icon={Send}
            tone="accent"
          />
          <StatCard
            label="Completed Sessions"
            value={stats.completedSessions || 0}
            icon={CheckCircle2}
            tone="secondary"
          />
          <StatCard
            label="Exchange Points"
            value={stats.exchangePoints || 0}
            icon={Award}
            tone="amber"
            hint={`${stats.totalSkillsAvailable || 0} skills to browse`}
          />
        </div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Recommended Matches */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#FF6B1A]" />
                  <h2 className="text-base font-bold text-[#1E293B]">Recommended Teachers</h2>
                </div>
                <Link
                  to="/explore"
                  className="text-xs font-semibold text-[#174F48] hover:text-[#FF6B1A]"
                >
                  Browse all
                </Link>
              </div>
              {recommendations.length === 0 ? (
                <div className="text-sm text-[#64748B] py-4">
                  No matching teachers yet. Update your{" "}
                  <Link to="/profile" className="text-[#174F48] font-semibold underline">
                    skills wanted
                  </Link>{" "}
                  or explore the marketplace as more teachers join.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {recommendations.map((rec, idx) => (
                    <Link
                      key={rec.skill?._id || rec.teacher?._id || idx}
                      to={rec.skill ? `/skills/${rec.skill._id}` : `/profile/${rec.teacher._id}`}
                      className="block p-4 rounded-xl border border-slate-200/80 hover:border-[#236B5E]/40 hover:bg-[#F7F8F5] transition"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={rec.teacher?.avatar}
                          name={rec.teacher?.fullName || rec.teacher?.username}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#1E293B] truncate">
                            {rec.teacher?.fullName || rec.teacher?.username}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">
                            {rec.skill?.title || rec.teacher?.skillsOffered?.[0] || "Community peer"}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        {rec.isMutualSwap ? (
                          <Badge tone="accent">Mutual Swap</Badge>
                        ) : (
                          <Badge tone="primary">{rec.skill?.categoryName || "Match"}</Badge>
                        )}
                        <RatingStars
                          rating={rec.skill?.averageRating || rec.teacher?.averageRating}
                          count={rec.skill?.totalReviews || rec.teacher?.totalReviews}
                          size={12}
                        />
                      </div>
                      {rec.matchReasons?.[0] && (
                        <p className="text-[11px] text-[#64748B] mt-2 line-clamp-1">
                          {rec.matchReasons[0]}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            {/* Learning Activity Chart */}
            <Card className="p-6">
              <h2 className="text-base font-bold text-[#1E293B] mb-1">Learning Progress</h2>
              <p className="text-xs text-[#64748B] mb-4">
                Scheduled vs. completed sessions over the last 6 months.
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activitySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #E2E8F0",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="sessions" name="Total Sessions" fill="#236B5E" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#FF6B1A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 space-y-6">
            {/* Upcoming Sessions */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#1E293B]">Upcoming Sessions</h2>
                <Link
                  to="/student/sessions"
                  className="text-xs font-semibold text-[#174F48] hover:text-[#FF6B1A]"
                >
                  View all
                </Link>
              </div>
              {activeSessions.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No upcoming learning sessions scheduled yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeSessions.map((s) => (
                    <div
                      key={s._id}
                      className="p-3.5 rounded-xl bg-[#F7F8F5] border border-slate-200/70"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-[#1E293B]">{s.title}</p>
                        <StatusBadge status={s.status} />
                      </div>
                      <p className="text-xs text-[#64748B] mt-1">
                        with {s.teacher?.fullName || s.teacher?.username}
                      </p>
                      <p className="text-xs text-[#174F48] font-medium mt-1.5">
                        {formatDateTime(s.startTime)} · {s.duration} min
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recent Exchange Requests */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#1E293B]">Recent Exchange Activity</h2>
                <Link
                  to="/student/requests"
                  className="text-xs font-semibold text-[#174F48] hover:text-[#FF6B1A]"
                >
                  Manage
                </Link>
              </div>
              {recentRequests.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No exchange requests yet. Explore skills to start a swap.
                </p>
              ) : (
                <div className="space-y-3">
                  {recentRequests.map((r) => (
                    <div
                      key={r._id}
                      className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1E293B] truncate">
                          {r.skillRequested?.title || "Skill request"}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">
                          {r.receiver?.fullName || r.receiver?.username}
                        </p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recently Viewed Profiles */}
            {recentlyViewed.length > 0 && (
              <Card className="p-6">
                <h2 className="text-base font-bold text-[#1E293B] mb-4">
                  Recently Viewed Profiles
                </h2>
                <div className="space-y-3">
                  {recentlyViewed.map((p) => (
                    <Link
                      key={p._id}
                      to={`/profile/${p._id}`}
                      className="flex items-center gap-3 hover:bg-[#F7F8F5] p-2 -mx-2 rounded-xl transition"
                    >
                      <Avatar src={p.avatar} name={p.fullName || p.username} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#1E293B] truncate">
                          {p.fullName || p.username}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">
                          {p.skillsOffered?.slice(0, 2).join(", ") || p.experienceLevel}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

