import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Award,
  BookOpen,
  CalendarDays,
  Inbox,
  Plus,
  Star,
  Users,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import DashboardLayout from "../../components/layout/DashboardLayout";
import SkillFormModal from "../../components/skills/SkillFormModal";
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
import { getTeacherDashboard } from "../../services/userService";
import { getCategories } from "../../services/skillService";
import { getErrorMessage } from "../../services/api";
import { formatDate, formatDateTime } from "../../utils/formatters";

export default function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [dashRes, catRes] = await Promise.all([getTeacherDashboard(), getCategories()]);
      setData(dashRes.data);
      setCategories(catRes?.data?.categories || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <DashboardLayout title="Teacher Studio">
        <PageLoader message="Loading your teaching metrics..." />
      </DashboardLayout>
    );
  }

  const {
    user,
    stats = {},
    mySkills = [],
    pendingRequests = [],
    upcomingSessions = [],
    recentReviews = [],
    activitySeries = [],
  } = data || {};

  return (
    <DashboardLayout
      title={`Teacher Studio`}
      subtitle={`Welcome, ${user?.fullName || user?.username}. Manage listings, requests, and scheduled sessions.`}
      actions={
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" /> Add Skill Listing
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Stats Row */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Students"
            value={stats.totalStudents || 0}
            icon={Users}
            tone="primary"
          />
          <StatCard
            label="Skills Offered"
            value={stats.skillsOffered || 0}
            icon={BookOpen}
            tone="secondary"
          />
          <StatCard
            label="Pending Requests"
            value={stats.pendingRequests || 0}
            icon={Inbox}
            tone="accent"
          />
          <StatCard
            label="Average Rating"
            value={stats.totalReviews > 0 ? stats.averageRating.toFixed(1) : "—"}
            icon={Star}
            tone="amber"
            hint={`${stats.totalReviews || 0} review${stats.totalReviews === 1 ? "" : "s"} · ${stats.exchangePoints || 0} pts`}
          />
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            {/* Teaching Activity Chart */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-[#1E293B]">Teaching Activity</h2>
                  <p className="text-xs text-[#64748B]">Sessions hosted over the last 6 months.</p>
                </div>
                <Badge tone="primary">
                  <Award className="w-3.5 h-3.5" /> {stats.completedSessions || 0} completed
                </Badge>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activitySeries}>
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
                    <Area
                      type="monotone"
                      dataKey="sessions"
                      name="Sessions"
                      stroke="#174F48"
                      fill="#174F48"
                      fillOpacity={0.12}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="completed"
                      name="Completed"
                      stroke="#FF6B1A"
                      fill="#FF6B1A"
                      fillOpacity={0.12}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Skill Listings Snapshot */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#1E293B]">Your Skill Listings</h2>
                <Link
                  to="/teacher/skills"
                  className="text-xs font-semibold text-[#174F48] hover:text-[#FF6B1A]"
                >
                  Manage all
                </Link>
              </div>
              {mySkills.length === 0 ? (
                <div className="text-sm text-[#64748B] py-4">
                  You haven&apos;t published any skill listings yet.{" "}
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="text-[#174F48] font-semibold underline cursor-pointer"
                  >
                    Create your first one
                  </button>
                  .
                </div>
              ) : (
                <div className="space-y-3">
                  {mySkills.slice(0, 4).map((skill) => (
                    <Link
                      key={skill._id}
                      to={`/skills/${skill._id}`}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F8F5] hover:bg-slate-100 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1E293B] truncate">{skill.title}</p>
                        <p className="text-xs text-[#64748B]">
                          {skill.categoryName} · {skill.sessionDuration} min · {skill.totalSessions || 0} sessions
                        </p>
                      </div>
                      <RatingStars rating={skill.averageRating} count={skill.totalReviews} size={12} />
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="lg:col-span-5 space-y-6">
            {/* Pending Requests */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#1E293B]">Pending Requests</h2>
                <Link
                  to="/teacher/requests"
                  className="text-xs font-semibold text-[#174F48] hover:text-[#FF6B1A]"
                >
                  Review all
                </Link>
              </div>
              {pendingRequests.length === 0 ? (
                <p className="text-xs text-[#64748B]">No pending requests right now.</p>
              ) : (
                <div className="space-y-3">
                  {pendingRequests.map((r) => (
                    <div
                      key={r._id}
                      className="flex items-center gap-3 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                    >
                      <Avatar
                        src={r.sender?.avatar}
                        name={r.sender?.fullName || r.sender?.username}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#1E293B] truncate">
                          {r.sender?.fullName || r.sender?.username}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">
                          wants {r.skillRequested?.title}
                        </p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Upcoming Sessions */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#1E293B]">Upcoming Sessions</h2>
                <Link
                  to="/teacher/sessions"
                  className="text-xs font-semibold text-[#174F48] hover:text-[#FF6B1A]"
                >
                  Schedule
                </Link>
              </div>
              {upcomingSessions.length === 0 ? (
                <p className="text-xs text-[#64748B]">No upcoming teaching sessions.</p>
              ) : (
                <div className="space-y-3">
                  {upcomingSessions.map((s) => (
                    <div
                      key={s._id}
                      className="p-3.5 rounded-xl bg-[#F7F8F5] border border-slate-200/70"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#1E293B] truncate">{s.title}</p>
                        <CalendarDays className="w-4 h-4 text-[#174F48] shrink-0" />
                      </div>
                      <p className="text-xs text-[#64748B] mt-1">
                        Student: {s.student?.fullName || s.student?.username}
                      </p>
                      <p className="text-xs font-medium text-[#174F48] mt-1">
                        {formatDateTime(s.startTime)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recent Reviews */}
            <Card className="p-6">
              <h2 className="text-base font-bold text-[#1E293B] mb-4">Recent Feedback</h2>
              {recentReviews.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  Reviews from completed sessions will appear here.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {recentReviews.map((rev) => (
                    <div
                      key={rev._id}
                      className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-[#1E293B]">
                          {rev.reviewer?.fullName || rev.reviewer?.username}
                        </p>
                        <RatingStars rating={rev.rating} size={11} />
                      </div>
                      <p className="text-xs text-[#475569] mt-1 line-clamp-2">{rev.comment}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {rev.skill?.title} · {formatDate(rev.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>

      <SkillFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        categories={categories}
        onSaved={load}
      />
    </DashboardLayout>
  );
}

