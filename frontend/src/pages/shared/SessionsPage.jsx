import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  List,
  MessageSquare,
  Star,
  Video,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import {
  CancelSessionModal,
  RescheduleModal,
  ReviewModal,
} from "../../components/requests/SessionActionsModals";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  PageLoader,
  StatusBadge,
} from "../../components/common/UI";
import { completeSession, listSessions } from "../../services/sessionService";
import { startOrGetConversation } from "../../services/chatService";
import { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../utils/formatters";

export default function SessionsPage({ role = "student" }) {
  const isTeacher = role === "teacher";
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [viewMode, setViewMode] = useState("list"); // list | calendar

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listSessions({
        role,
        status: filter === "all" ? undefined : filter,
      });
      setSessions(res?.data?.sessions || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [role, filter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleComplete = async (session) => {
    if (!window.confirm(`Mark "${session.title}" as completed?`)) return;
    try {
      const res = await completeSession(session._id);
      toast.success(res.message || "Session completed!");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleChat = async (otherId) => {
    try {
      const res = await startOrGetConversation(otherId);
      navigate(`/messages?conversation=${res.data.conversation._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // Group sessions by date for calendar-style agenda view
  const groupedByDate = useMemo(() => {
    const map = new Map();
    for (const s of sessions) {
      const key = new Date(s.startTime).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    }
    return Array.from(map.entries());
  }, [sessions]);

  return (
    <DashboardLayout
      title={isTeacher ? "Teaching Sessions" : "Learning Sessions"}
      subtitle={
        isTeacher
          ? "Manage your scheduled teaching sessions, reschedule slots, and mark completions."
          : "Track your upcoming and completed learning sessions and share feedback."
      }
      actions={
        <div className="inline-flex p-1 bg-white border border-slate-200 rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              viewMode === "list" ? "bg-[#174F48] text-white" : "text-[#64748B]"
            }`}
          >
            <List className="w-3.5 h-3.5" /> List
          </button>
          <button
            type="button"
            onClick={() => setViewMode("calendar")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              viewMode === "calendar" ? "bg-[#174F48] text-white" : "text-[#64748B]"
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" /> Agenda
          </button>
        </div>
      }
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5">
        {["all", "scheduled", "rescheduled", "completed", "cancelled"].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl capitalize whitespace-nowrap transition cursor-pointer ${
              filter === f
                ? "bg-[#174F48] text-white"
                : "bg-white text-[#475569] border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader />
      ) : sessions.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarDays}
            title="No sessions found"
            description={
              isTeacher
                ? "Accept incoming exchange requests to schedule teaching sessions automatically."
                : "Send a skill exchange request from the marketplace to schedule your first session."
            }
            action={
              <Link to={isTeacher ? "/teacher/requests" : "/explore"}>
                <Button variant="primary">
                  {isTeacher ? "View Received Requests" : "Browse Skills"}
                </Button>
              </Link>
            }
          />
        </Card>
      ) : viewMode === "calendar" ? (
        <div className="space-y-6">
          {groupedByDate.map(([dateLabel, items]) => (
            <div key={dateLabel}>
              <h3 className="text-sm font-bold text-[#174F48] mb-3 flex items-center gap-2">
                <CalendarDays className="w-4 h-4" /> {dateLabel}
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                {items.map((session) => {
                  const peer = isTeacher ? session.student : session.teacher;
                  return (
                    <Card key={session._id} className="p-4 border-l-4 border-l-[#174F48]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-sm text-[#1E293B]">{session.title}</p>
                          <p className="text-xs text-[#64748B] mt-0.5">
                            with {peer?.fullName || peer?.username}
                          </p>
                        </div>
                        <StatusBadge status={session.status} />
                      </div>
                      <p className="text-xs text-[#475569] mt-2 inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(session.startTime).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        · {session.duration} min · {session.mode}
                      </p>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => {
            const peer = isTeacher ? session.student : session.teacher;
            const alreadyReviewed = isTeacher ? session.teacherReviewed : session.studentReviewed;
            const isActive = ["scheduled", "rescheduled", "in_progress"].includes(session.status);

            return (
              <Card key={session._id} className="p-5">
                <div className="flex flex-col md:flex-row md:items-start gap-4">
                  <Avatar
                    src={peer?.avatar}
                    name={peer?.fullName || peer?.username}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="text-base font-bold text-[#1E293B]">{session.title}</h3>
                      <StatusBadge status={session.status} />
                      <Badge>{session.mode}</Badge>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      {isTeacher ? "Student" : "Teacher"}:{" "}
                      <Link
                        to={`/profile/${peer?._id}`}
                        className="font-semibold text-[#1E293B] hover:underline"
                      >
                        {peer?.fullName || peer?.username}
                      </Link>
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <CalendarDays className="w-3.5 h-3.5 text-[#174F48]" />
                        {formatDateTime(session.startTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#174F48]" />
                        {session.duration} minutes
                      </span>
                      {session.meetingLink && (
                        <a
                          href={session.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#FF6B1A] font-semibold hover:underline"
                        >
                          <Video className="w-3.5 h-3.5" /> Join Meeting
                        </a>
                      )}
                    </div>
                    {session.cancellationReason && (
                      <p className="text-xs text-rose-600 mt-2">
                        Cancellation reason: {session.cancellationReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleChat(peer._id)}
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Chat
                    </Button>

                    {isActive && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleComplete(session)}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setRescheduleTarget(session)}
                        >
                          Reschedule
                        </Button>
                        <Button
                          variant="dangerGhost"
                          size="sm"
                          onClick={() => setCancelTarget(session)}
                        >
                          Cancel
                        </Button>
                      </>
                    )}

                    {session.status === "completed" && !alreadyReviewed && (
                      <Button
                        variant="accent"
                        size="sm"
                        onClick={() => setReviewTarget(session)}
                      >
                        <Star className="w-3.5 h-3.5" /> Leave Review
                      </Button>
                    )}

                    {session.status === "completed" && alreadyReviewed && (
                      <Badge tone="success">Reviewed</Badge>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <RescheduleModal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        session={rescheduleTarget}
        onDone={load}
      />
      <CancelSessionModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        session={cancelTarget}
        onDone={load}
      />
      <ReviewModal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        session={reviewTarget}
        onDone={load}
      />
    </DashboardLayout>
  );
}

