import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Modal, Button, InputField, TextareaField, SelectField } from "../common/UI";
import { createRequest } from "../../services/requestService";
import { listMySkills } from "../../services/skillService";
import { getErrorMessage } from "../../services/api";
import { DURATION_OPTIONS } from "../../utils/formatters";

function getTomorrowIso() {
  return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0];
}

function ExchangeRequestForm({ onClose, skill, onSent }) {
  const [mySkills, setMySkills] = useState([]);
  const [exchangeType, setExchangeType] = useState("swap");
  const [skillOffered, setSkillOffered] = useState("");
  const [skillOfferedText, setSkillOfferedText] = useState("");
  const [proposedDate, setProposedDate] = useState(getTomorrowIso);
  const [proposedTime, setProposedTime] = useState("18:00");
  const [duration, setDuration] = useState(skill?.sessionDuration || 60);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    listMySkills()
      .then((res) => {
        if (active) setMySkills(res?.data?.skills || []);
      })
      .catch(() => {
        if (active) setMySkills([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!skill?._id) return;
    if (message.trim().length < 10) {
      toast.error("Please include a short note (at least 10 characters).");
      return;
    }

    setSubmitting(true);
    try {
      await createRequest({
        skillRequested: skill._id,
        skillOffered: exchangeType === "swap" && skillOffered ? skillOffered : null,
        skillOfferedText: exchangeType === "swap" ? skillOfferedText : "",
        exchangeType,
        proposedDate,
        proposedTime,
        duration: Number(duration),
        message: message.trim(),
      });
      toast.success("Exchange request sent!");
      onSent?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to send exchange request."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7F8F5] rounded-xl border border-slate-200/80">
        <button
          type="button"
          onClick={() => setExchangeType("swap")}
          className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
            exchangeType === "swap"
              ? "bg-white text-[#174F48] shadow-xs"
              : "text-[#64748B]"
          }`}
        >
          Mutual Skill Swap
        </button>
        <button
          type="button"
          onClick={() => setExchangeType("learning")}
          className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
            exchangeType === "learning"
              ? "bg-white text-[#174F48] shadow-xs"
              : "text-[#64748B]"
          }`}
        >
          Learning Session Only
        </button>
      </div>

      {exchangeType === "swap" && (
        <div className="space-y-3">
          {mySkills.length > 0 && (
            <SelectField
              label="Offer one of your skill listings"
              value={skillOffered}
              onChange={(e) => setSkillOffered(e.target.value)}
            >
              <option value="">Select a skill (or describe below)</option>
              {mySkills.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.title} ({s.categoryName})
                </option>
              ))}
            </SelectField>
          )}
          <InputField
            label={mySkills.length > 0 ? "Or specify another skill you can offer" : "Skill you can teach in return"}
            placeholder="e.g., Java, SQL, Figma, Public Speaking"
            value={skillOfferedText}
            onChange={(e) => setSkillOfferedText(e.target.value)}
          />
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-3.5">
        <InputField
          label="Proposed Date"
          type="date"
          min={new Date().toISOString().split("T")[0]}
          value={proposedDate}
          onChange={(e) => setProposedDate(e.target.value)}
          required
        />
        <InputField
          label="Proposed Time"
          type="time"
          value={proposedTime}
          onChange={(e) => setProposedTime(e.target.value)}
          required
        />
        <SelectField
          label="Duration"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
        >
          {DURATION_OPTIONS.map((d) => (
            <option key={d} value={d}>
              {d} mins
            </option>
          ))}
        </SelectField>
      </div>

      <TextareaField
        label="Introduction Message"
        rows={4}
        placeholder="Introduce yourself, mention your current level, and share what you'd like to focus on..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        required
      />

      <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="accent" loading={submitting}>
          Send Request
        </Button>
      </div>
    </form>
  );
}

export default function ExchangeRequestModal({ open, onClose, skill, onSent }) {
  if (!open || !skill) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send Skill Exchange Request"
      subtitle={`Request to learn "${skill.title}" from ${skill.teacher?.fullName || skill.teacher?.username}`}
      size="md"
    >
      <ExchangeRequestForm
        key={skill._id}
        onClose={onClose}
        skill={skill}
        onSent={onSent}
      />
    </Modal>
  );
}
