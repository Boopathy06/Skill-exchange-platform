import { useState } from "react";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { Modal, Button, InputField, TextareaField, SelectField } from "../common/UI";
import { rescheduleSession, cancelSession } from "../../services/sessionService";
import { createReview, submitReport } from "../../services/notificationService";
import { getErrorMessage } from "../../services/api";
import { DURATION_OPTIONS } from "../../utils/formatters";

export function RescheduleModal({ open, onClose, session, onDone }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("18:00");
  const [duration, setDuration] = useState(session?.duration || 60);
  const [meetingLink, setMeetingLink] = useState(session?.meetingLink || "");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!date || !time) {
      toast.error("Please choose a new date and time.");
      return;
    }
    setLoading(true);
    try {
      const startTime = new Date(`${date}T${time}:00`).toISOString();
      await rescheduleSession(session._id, { startTime, duration: Number(duration), meetingLink });
      toast.success("Session rescheduled!");
      onDone?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Reschedule Session" subtitle={session?.title} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <InputField
            label="New Date"
            type="date"
            min={new Date().toISOString().split("T")[0]}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          <InputField
            label="New Time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
          />
        </div>
        <SelectField
          label="Duration"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
        >
          {DURATION_OPTIONS.map((d) => (
            <option key={d} value={d}>
              {d} minutes
            </option>
          ))}
        </SelectField>
        <InputField
          label="Meeting Link (optional)"
          placeholder="https://meet.google.com/..."
          value={meetingLink}
          onChange={(e) => setMeetingLink(e.target.value)}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            Save Schedule
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function CancelSessionModal({ open, onClose, session, onDone }) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await cancelSession(session._id, reason);
      toast.success("Session cancelled.");
      setReason("");
      onDone?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Cancel Session" subtitle={session?.title} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextareaField
          label="Reason (optional)"
          rows={3}
          placeholder="Let the other participant know why you need to cancel..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Keep Session
          </Button>
          <Button type="submit" variant="danger" loading={loading}>
            Confirm Cancellation
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function ReviewModal({ open, onClose, session, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (comment.trim().length < 5) {
      toast.error("Please write at least a brief review.");
      return;
    }
    setLoading(true);
    try {
      await createReview({
        sessionId: session._id,
        rating,
        comment: comment.trim(),
      });
      toast.success("Review submitted! Thank you.");
      setComment("");
      setRating(5);
      onDone?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Leave a Review" subtitle={session?.title} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-[#1E293B] mb-2">Rating</label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                className="p-1 cursor-pointer transition-transform hover:scale-110"
                aria-label={`Rate ${value} star${value > 1 ? "s" : ""}`}
              >
                <Star
                  className={`w-7 h-7 ${
                    value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                  }`}
                />
              </button>
            ))}
            <span className="text-sm font-semibold text-[#1E293B] ml-2">{rating} / 5</span>
          </div>
        </div>
        <TextareaField
          label="Your Feedback"
          rows={4}
          placeholder="How was the session? Was it helpful, clear, and well-paced?"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          required
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            Submit Review
          </Button>
        </div>
      </form>
    </Modal>
  );
}

const REPORT_REASONS = [
  "Spam or misleading",
  "Inappropriate content",
  "Harassment or abuse",
  "No-show or scam",
  "Impersonation",
  "Other",
];

export function ReportModal({ open, onClose, targetType = "user", targetId, targetLabel = "" }) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (details.trim().length < 10) {
      toast.error("Please provide at least 10 characters explaining the report.");
      return;
    }
    setLoading(true);
    try {
      await submitReport({
        targetType,
        reportedUser: targetType === "user" ? targetId : null,
        reportedSkill: targetType === "skill" ? targetId : null,
        reason,
        details: details.trim(),
      });
      toast.success("Report submitted for admin review.");
      setDetails("");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Report ${targetType === "skill" ? "Skill Listing" : "User"}`}
      subtitle={targetLabel}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <SelectField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
          {REPORT_REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </SelectField>
        <TextareaField
          label="Details"
          rows={4}
          placeholder="Describe what happened so our moderation team can investigate..."
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          required
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={loading}>
            Submit Report
          </Button>
        </div>
      </form>
    </Modal>
  );
}

