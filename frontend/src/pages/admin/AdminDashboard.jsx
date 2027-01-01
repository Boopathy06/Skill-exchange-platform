import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Activity,
  Flag,
  Layers,
  Repeat,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Avatar, Card, PageLoader, StatCard, StatusBadge } from "../../components/common/UI";
import { getAdminOverview } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import { formatDate } from "../../utils/formatters";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminOverview()
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Admin Overview">
        <PageLoader message="Loading platform analytics..." />
      </DashboardLayout>
    );
  }

  const { stats = {}, growthSeries = [], categoryBreakdown = [], recentUsers = [] } = data || {};

  return (
    <DashboardLayout
      title="Platform Administration"
      subtitle="Live database metrics, moderation queues, and growth analytics across SkillBridge."
    >
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard label="Users" value={stats.totalUsers || 0} icon={Users} tone="primary" />
          <StatCard label="Students" value={stats.totalStudents || 0} icon={ShieldCheck} tone="secondary" />
          <StatCard label="Teachers" value={stats.totalTeachers || 0} icon={Users} tone="primary" />
          <StatCard label="Skills" value={stats.totalSkills || 0} icon={Layers} tone="slate" />
          <StatCard label="Requests" value={stats.totalRequests || 0} icon={Repeat} tone="amber" />
          <StatCard label="Open Reports" value={stats.openReports || 0} icon={Flag} tone="rose" />
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6">
            <h2 className="text-base font-bold text-[#1E293B] mb-1">Platform Growth (6 Months)</h2>
            <p className="text-xs text-[#64748B] mb-4">New users, exchange requests, and sessions.</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={growthSeries}>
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
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Line type="monotone" dataKey="users" name="New Users" stroke="#174F48" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="requests" name="Requests" stroke="#FF6B1A" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="sessions" name="Sessions" stroke="#236B5E" strokeWidth={2} strokeDasharray="4 4" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-5 p-6">
            <h2 className="text-base font-bold text-[#1E293B] mb-1">Skills by Category</h2>
            <p className="text-xs text-[#64748B] mb-4">Active listings distribution.</p>
            {categoryBreakdown.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-[#64748B]">
                No skill listings created yet.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={100}
                      tick={{ fontSize: 11, fill: "#475569" }}
                    />
                    <Tooltip />
                    <Bar dataKey="count" name="Listings" fill="#174F48" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#1E293B]">Recent Registrations</h2>
              <Link
                to="/admin/users"
                className="text-xs font-semibold text-[#174F48] hover:text-[#FF6B1A]"
              >
                Manage users
              </Link>
            </div>
            {recentUsers.length === 0 ? (
              <p className="text-xs text-[#64748B]">No registered users yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentUsers.map((u) => (
                  <div key={u._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={u.avatar} name={u.fullName || u.username} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1E293B] truncate">
                          {u.fullName || u.username}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">{u.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <StatusBadge status={u.status} />
                      <span className="text-xs text-[#64748B] hidden sm:inline">
                        {formatDate(u.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#174F48]" /> Session Summary
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between p-3 rounded-xl bg-[#F7F8F5]">
                <span className="text-[#64748B]">Active Scheduled Sessions</span>
                <strong className="text-[#1E293B]">{stats.activeSessions || 0}</strong>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#F7F8F5]">
                <span className="text-[#64748B]">Completed Exchanges</span>
                <strong className="text-[#1E293B]">{stats.completedSessions || 0}</strong>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#F7F8F5]">
                <span className="text-[#64748B]">Suspended Accounts</span>
                <strong className="text-rose-600">{stats.suspendedUsers || 0}</strong>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Link
                to="/admin/reports"
                className="flex-1 text-center text-xs font-semibold py-2.5 rounded-xl bg-[#FF6B1A] text-white hover:bg-[#E55A0F] transition"
              >
                Review Reports ({stats.openReports || 0})
              </Link>
              <Link
                to="/admin/skills"
                className="flex-1 text-center text-xs font-semibold py-2.5 rounded-xl border border-slate-200 text-[#1E293B] hover:bg-slate-50 transition"
              >
                Moderate Skills
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

