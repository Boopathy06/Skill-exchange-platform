import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Upload } from "lucide-react";
import { Modal, Button, InputField, TextareaField, SelectField } from "../common/UI";
import {
  createSkill,
  updateSkill,
  uploadSkillImages,
  removeSkillImage,
} from "../../services/skillService";
import { getErrorMessage } from "../../services/api";
import {
  DAYS_OF_WEEK,
  DURATION_OPTIONS,
  PROFICIENCY_LEVELS,
  TEACHING_MODES,
} from "../../utils/formatters";

function buildInitialForm(initialSkill, categories) {
  if (initialSkill) {
    return {
      title: initialSkill.title || "",
      category: initialSkill.category?._id || initialSkill.category || "",
      description: initialSkill.description || "",
      proficiency: initialSkill.proficiency || "Intermediate",
      yearsOfExperience: initialSkill.yearsOfExperience ?? 1,
      sessionDuration: initialSkill.sessionDuration || 60,
      teachingMode: initialSkill.teachingMode || "Online",
      availabilityStatus: initialSkill.availabilityStatus || "Available",
      learningOutcomesText: (initialSkill.learningOutcomes || []).join("\n"),
      tagsText: (initialSkill.tags || []).join(", "),
      availableSlots:
        initialSkill.availableSlots?.length > 0
          ? initialSkill.availableSlots
          : [{ day: "Monday", startTime: "18:00", endTime: "20:00" }],
    };
  }
  return {
    title: "",
    category: categories[0]?._id || "",
    description: "",
    proficiency: "Intermediate",
    yearsOfExperience: 1,
    sessionDuration: 60,
    teachingMode: "Online",
    availabilityStatus: "Available",
    learningOutcomesText: "",
    tagsText: "",
    availableSlots: [{ day: "Monday", startTime: "18:00", endTime: "20:00" }],
  };
}

function SkillFormBody({ onClose, categories, initialSkill, onSaved }) {
  const [form, setForm] = useState(() => buildInitialForm(initialSkill, categories));
  const [submitting, setSubmitting] = useState(false);
  const [newImages, setNewImages] = useState([]);
  const [existingImages, setExistingImages] = useState(
    () => initialSkill?.portfolioImages || []
  );

  const handleSlotChange = (index, key, value) => {
    setForm((prev) => ({
      ...prev,
      availableSlots: prev.availableSlots.map((slot, i) =>
        i === index ? { ...slot, [key]: value } : slot
      ),
    }));
  };

  const addSlot = () => {
    setForm((prev) => ({
      ...prev,
      availableSlots: [
        ...prev.availableSlots,
        { day: "Wednesday", startTime: "18:00", endTime: "20:00" },
      ],
    }));
  };

  const removeSlot = (index) => {
    setForm((prev) => ({
      ...prev,
      availableSlots: prev.availableSlots.filter((_, i) => i !== index),
    }));
  };

  const handleDeleteExistingImage = async (imageId) => {
    if (!initialSkill?._id) return;
    try {
      const res = await removeSkillImage(initialSkill._id, imageId);
      setExistingImages(res.data.portfolioImages || []);
      toast.success("Image removed.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || form.description.trim().length < 20) {
      toast.error("Please provide a title and a description of at least 20 characters.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      proficiency: form.proficiency,
      yearsOfExperience: Number(form.yearsOfExperience) || 0,
      sessionDuration: Number(form.sessionDuration) || 60,
      teachingMode: form.teachingMode,
      availabilityStatus: form.availabilityStatus,
      learningOutcomes: form.learningOutcomesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10),
      tags: form.tagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10),
      availableSlots: form.availableSlots.filter((s) => s.day && s.startTime && s.endTime),
    };

    setSubmitting(true);
    try {
      const res = initialSkill
        ? await updateSkill(initialSkill._id, payload)
        : await createSkill(payload);
      const savedSkill = res.data.skill;

      if (newImages.length > 0 && savedSkill?._id) {
        await uploadSkillImages(savedSkill._id, newImages);
      }

      toast.success(initialSkill ? "Skill listing updated!" : "Skill listing published!");
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save skill listing."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <InputField
          label="Skill Title"
          placeholder="e.g., React & Modern JavaScript"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <SelectField
          label="Category"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          required
        >
          <option value="">Select category</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </SelectField>
      </div>

      <TextareaField
        label="Description"
        rows={4}
        placeholder="Explain your teaching style, topics covered, and ideal learner level..."
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        hint="Minimum 20 characters."
        required
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <SelectField
          label="Proficiency"
          value={form.proficiency}
          onChange={(e) => setForm({ ...form, proficiency: e.target.value })}
        >
          {PROFICIENCY_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </SelectField>

        <InputField
          label="Experience (yrs)"
          type="number"
          min={0}
          max={60}
          value={form.yearsOfExperience}
          onChange={(e) => setForm({ ...form, yearsOfExperience: e.target.value })}
        />

        <SelectField
          label="Duration (min)"
          value={form.sessionDuration}
          onChange={(e) => setForm({ ...form, sessionDuration: Number(e.target.value) })}
        >
          {DURATION_OPTIONS.map((d) => (
            <option key={d} value={d}>
              {d} mins
            </option>
          ))}
        </SelectField>

        <SelectField
          label="Mode"
          value={form.teachingMode}
          onChange={(e) => setForm({ ...form, teachingMode: e.target.value })}
        >
          {TEACHING_MODES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <SelectField
          label="Availability Status"
          value={form.availabilityStatus}
          onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
        >
          <option value="Available">Available</option>
          <option value="Limited">Limited slots</option>
          <option value="Paused">Paused</option>
        </SelectField>
        <InputField
          label="Tags"
          placeholder="hooks, tailwind, api"
          value={form.tagsText}
          onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
          hint="Comma-separated keywords."
        />
      </div>

      <TextareaField
        label="Learning Outcomes"
        rows={3}
        placeholder={"Build reusable React components\nManage state with Context API\nIntegrate REST APIs securely"}
        value={form.learningOutcomesText}
        onChange={(e) => setForm({ ...form, learningOutcomesText: e.target.value })}
        hint="One outcome per line."
      />

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-[#1E293B]">Available Time Slots</label>
          <Button type="button" variant="ghost" size="sm" onClick={addSlot}>
            <Plus className="w-3.5 h-3.5" /> Add Slot
          </Button>
        </div>
        <div className="space-y-2">
          {form.availableSlots.map((slot, index) => (
            <div key={index} className="grid grid-cols-12 gap-2 items-center">
              <select
                value={slot.day}
                onChange={(e) => handleSlotChange(index, "day", e.target.value)}
                className="col-span-5 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="time"
                value={slot.startTime}
                onChange={(e) => handleSlotChange(index, "startTime", e.target.value)}
                className="col-span-3 px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
              <input
                type="time"
                value={slot.endTime}
                onChange={(e) => handleSlotChange(index, "endTime", e.target.value)}
                className="col-span-3 px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
              <button
                type="button"
                onClick={() => removeSlot(index)}
                className="col-span-1 flex justify-center p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                aria-label="Remove slot"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-[#1E293B] mb-2">
          Portfolio Images (optional)
        </label>
        {existingImages.length > 0 && (
          <div className="flex flex-wrap gap-3 mb-3">
            {existingImages.map((img) => (
              <div key={img._id} className="relative group w-24 h-16 rounded-xl overflow-hidden border border-slate-200">
                <img src={img.url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleDeleteExistingImage(img._id)}
                  className="absolute top-1 right-1 p-1 rounded-md bg-black/60 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                  aria-label="Delete image"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <label className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-300 rounded-xl text-xs font-medium text-[#475569] hover:border-[#236B5E] hover:bg-[#F7F8F5] cursor-pointer transition">
          <Upload className="w-4 h-4" />
          {newImages.length > 0
            ? `${newImages.length} image(s) selected`
            : "Upload JPG, PNG, or WEBP (max 4 at once, 5MB each)"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => setNewImages(Array.from(e.target.files || []).slice(0, 4))}
          />
        </label>
      </div>

      <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={submitting}>
          {initialSkill ? "Save Changes" : "Publish Skill"}
        </Button>
      </div>
    </form>
  );
}

export default function SkillFormModal({ open, onClose, categories = [], initialSkill = null, onSaved }) {
  if (!open) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialSkill ? "Edit Skill Listing" : "Create New Skill Listing"}
      subtitle="Share what you can teach clearly so learners know what to expect."
      size="lg"
    >
      <SkillFormBody
        key={initialSkill?._id || "new"}
        onClose={onClose}
        categories={categories}
        initialSkill={initialSkill}
        onSaved={onSaved}
      />
    </Modal>
  );
}
