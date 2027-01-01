import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Flag } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Badge, Button, Card, EmptyState, PageLoader, StatusBadge } from "../../components/common/UI";
import { getAdminReports, updateAdminReport } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../utils/formatters";

export default function ManageReports() {
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminReports(statusFilter);
      setReports(res.data.reports || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async (id, nextStatus) => {
    const adminNote = window.prompt(`Optional note for marking as ${nextStatus}:`) || "";
    try {
      await updateAdminReport(id, nextStatus, adminNote);
      toast.success(`Report marked as ${nextStatus}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Reports & Safety"
      subtitle="Review user complaints and moderation reports across the platform."
    >
      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {["", "open", "reviewing", "resolved", "dismissed"].map((st) => (
          <button
            key={st || "all"}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl capitalize cursor-pointer ${
              statusFilter === st
                ? "bg-[#174F48] text-white"
                : "bg-white text-[#475569] border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {st || "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader />
      ) : reports.length === 0 ? (
        <Card>
          <EmptyState
            icon={Flag}
            title="No reports in this queue"
            description="When community members flag users or listings, they will appear here for review."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <Card key={r._id} className="p-5">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="danger">{r.targetType}</Badge>
                    <span className="text-sm font-bold text-[#1E293B]">{r.reason}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Reported by{" "}
                    <strong className="text-[#1E293B]">
                      {r.reporter?.fullName || r.reporter?.username}
                    </strong>{" "}
                    · {formatDateTime(r.createdAt)}
                  </p>
                  <p className="text-xs text-[#475569]">
                    Target:{" "}
                    <strong>
                      {r.targetType === "user"
                        ? r.reportedUser?.fullName || r.reportedUser?.username
                        : r.reportedSkill?.title}
                    </strong>
                  </p>
                  <p className="text-sm text-[#1E293B] pt-1">{r.details}</p>
                  {r.adminNote && (
                    <p className="text-xs text-[#174F48] bg-[#F7F8F5] rounded-xl p-2.5 mt-2">
                      <strong>Admin note:</strong> {r.adminNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {r.status === "open" && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleUpdate(r._id, "reviewing")}
                    >
                      Mark Reviewing
                    </Button>
                  )}
                  {!["resolved", "dismissed"].includes(r.status) && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleUpdate(r._id, "resolved")}
                      >
                        Resolve
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleUpdate(r._id, "dismissed")}
                      >
                        Dismiss
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

