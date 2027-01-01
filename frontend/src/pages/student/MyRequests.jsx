import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Calendar, Clock, MessageSquare, Send, XCircle } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Avatar, Badge, Button, Card, EmptyState, PageLoader, StatusBadge } from "../../components/common/UI";
import { listSentRequests, updateRequestStatus } from "../../services/requestService";
import { startOrGetConversation } from "../../services/chatService";
import { getErrorMessage } from "../../services/api";
import { formatDate } from "../../utils/formatters";

const TABS = ["all", "pending", "accepted", "rejected", "cancelled", "completed"];

export default function MyRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listSentRequests(tab === "all" ? "" : tab);
      setRequests(res?.data?.requests || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this exchange request?")) return;
    try {
      await updateRequestStatus(id, "cancelled", "Cancelled by sender.");
      toast.success("Request cancelled.");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleMessage = async (userId) => {
    try {
      const res = await startOrGetConversation(userId);
      navigate(`/messages?conversation=${res.data.conversation._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="My Exchange Requests"
      subtitle="Track learning and skill-swap requests you have sent to teachers."
      actions={
        <Link to="/explore">
          <Button variant="primary">Browse Skills</Button>
        </Link>
      }
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl capitalize whitespace-nowrap transition cursor-pointer ${
              tab === t
                ? "bg-[#174F48] text-white"
                : "bg-white text-[#475569] border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader />
      ) : requests.length === 0 ? (
        <Card>
          <EmptyState
            icon={Send}
            title="No requests found"
            description="Explore the skill marketplace and send your first exchange request to a peer."
            action={
              <Link to="/explore">
                <Button variant="primary">Find a Teacher</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <Card key={req._id} className="p-5">
              <div className="flex flex-col md:flex-row md:items-start gap-4">
                <Avatar
                  src={req.receiver?.avatar}
                  name={req.receiver?.fullName || req.receiver?.username}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Link
                      to={`/skills/${req.skillRequested?._id}`}
                      className="text-base font-bold text-[#1E293B] hover:text-[#174F48]"
                    >
                      {req.skillRequested?.title || "Skill listing"}
                    </Link>
                    <StatusBadge status={req.status} />
                    <Badge tone={req.exchangeType === "swap" ? "accent" : "default"}>
                      {req.exchangeType === "swap" ? "Skill Swap" : "Learning Request"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    To{" "}
                    <Link
                      to={`/profile/${req.receiver?._id}`}
                      className="font-semibold text-[#1E293B] hover:underline"
                    >
                      {req.receiver?.fullName || req.receiver?.username}
                    </Link>{" "}
                    · Sent {formatDate(req.createdAt)}
                  </p>
                  {(req.skillOffered?.title || req.skillOfferedText) && (
                    <p className="text-xs text-[#174F48] font-medium mt-2">
                      Offering in exchange: {req.skillOffered?.title || req.skillOfferedText}
                    </p>
                  )}
                  <p className="text-sm text-[#475569] mt-2 leading-relaxed">{req.message}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#64748B]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> {formatDate(req.proposedDate)} at{" "}
                      {req.proposedTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {req.duration} min
                    </span>
                  </div>
                  {req.responseNote && (
                    <div className="mt-3 p-3 rounded-xl bg-[#F7F8F5] text-xs text-[#475569]">
                      <strong className="text-[#1E293B]">Response note:</strong> {req.responseNote}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMessage(req.receiver._id)}
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Message
                  </Button>
                  {["pending", "accepted"].includes(req.status) && (
                    <Button
                      variant="dangerGhost"
                      size="sm"
                      onClick={() => handleCancel(req._id)}
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </Button>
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

