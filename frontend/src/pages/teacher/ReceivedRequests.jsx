import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Calendar, Check, Clock, Inbox, MessageSquare, X } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Avatar, Badge, Button, Card, EmptyState, PageLoader, StatusBadge } from "../../components/common/UI";
import { listReceivedRequests, updateRequestStatus } from "../../services/requestService";
import { startOrGetConversation } from "../../services/chatService";
import { getErrorMessage } from "../../services/api";
import { formatDate } from "../../utils/formatters";

const TABS = ["pending", "accepted", "rejected", "completed", "all"];

export default function ReceivedRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listReceivedRequests(tab === "all" ? "" : tab);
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

  const handleAction = async (id, status) => {
    setBusyId(id);
    try {
      const res = await updateRequestStatus(id, status);
      toast.success(
        status === "accepted" && res.data?.session
          ? "Request accepted and session scheduled!"
          : `Request ${status}.`
      );
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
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
      title="Received Exchange Requests"
      subtitle="Review incoming requests from learners. Accepting automatically schedules the session and opens chat."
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
            icon={Inbox}
            title={`No ${tab === "all" ? "" : tab + " "}requests yet`}
            description="When learners request your skills, they will appear here for you to review."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <Card key={req._id} className="p-5">
              <div className="flex flex-col md:flex-row md:items-start gap-4">
                <Avatar
                  src={req.sender?.avatar}
                  name={req.sender?.fullName || req.sender?.username}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-base font-bold text-[#1E293B]">
                      {req.skillRequested?.title}
                    </span>
                    <StatusBadge status={req.status} />
                    <Badge tone={req.exchangeType === "swap" ? "accent" : "default"}>
                      {req.exchangeType === "swap" ? "Mutual Swap" : "Learning Only"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    From{" "}
                    <Link
                      to={`/profile/${req.sender?._id}`}
                      className="font-semibold text-[#1E293B] hover:underline"
                    >
                      {req.sender?.fullName || req.sender?.username}
                    </Link>{" "}
                    ({req.sender?.experienceLevel}) · {formatDate(req.createdAt)}
                  </p>
                  {(req.skillOffered?.title || req.skillOfferedText) && (
                    <p className="text-xs text-[#174F48] font-semibold mt-2">
                      They offer in return: {req.skillOffered?.title || req.skillOfferedText}
                    </p>
                  )}
                  <p className="text-sm text-[#475569] mt-2 leading-relaxed">{req.message}</p>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#64748B]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> {formatDate(req.proposedDate)} at{" "}
                      {req.proposedTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {req.duration} min
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
                  {req.status === "pending" && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={busyId === req._id}
                        onClick={() => handleAction(req._id, "accepted")}
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busyId === req._id}
                        onClick={() => handleAction(req._id, "rejected")}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <X className="w-3.5 h-3.5" /> Decline
                      </Button>
                    </>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMessage(req.sender._id)}
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Chat
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

