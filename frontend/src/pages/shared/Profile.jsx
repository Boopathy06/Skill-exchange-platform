import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Camera, CheckCircle2, Globe, MapPin, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import {
  Avatar,
  Badge,
  Button,
  Card,
  InputField,
  SelectField,
  TextareaField,
} from "../../components/common/UI";
import { useAuth } from "../../context/AuthContext";
import { updateMyProfile, uploadMyAvatar } from "../../services/userService";
import { getErrorMessage } from "../../services/api";
import { DAYS_OF_WEEK, PROFICIENCY_LEVELS } from "../../utils/formatters";

export default function Profile() {
  const { user, updateUserState } = useAuth();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    bio: "",
    location: "",
    education: "",
    experienceLevel: "Beginner",
    interests: "",
    skillsOffered: "",
    skillsWanted: "",
    languages: "",
    linkedin: "",
    github: "",
    website: "",
    twitter: "",
    availability: [],
  });

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.fullName || "",
      mobile: user.mobile || "",
      bio: user.bio || "",
      location: user.location || "",
      education: user.education || "",
      experienceLevel: user.experienceLevel || "Beginner",
      interests: (user.interests || []).join(", "),
      skillsOffered: (user.skillsOffered || []).join(", "),
      skillsWanted: (user.skillsWanted || []).join(", "),
      languages: (user.languages || []).join(", "),
      linkedin: user.socialLinks?.linkedin || "",
      github: user.socialLinks?.github || "",
      website: user.socialLinks?.website || "",
      twitter: user.socialLinks?.twitter || "",
      availability: user.availability || [],
    });
  }, [user]);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadMyAvatar(file);
      updateUserState(res.data.user);
      toast.success("Profile picture updated!");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to upload avatar."));
    } finally {
      setUploading(false);
    }
  };

  const addAvailability = () => {
    setForm((prev) => ({
      ...prev,
      availability: [
        ...prev.availability,
        { day: "Monday", startTime: "18:00", endTime: "20:00" },
      ],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateMyProfile({
        fullName: form.fullName.trim(),
        mobile: form.mobile.trim(),
        bio: form.bio.trim(),
        location: form.location.trim(),
        education: form.education.trim(),
        experienceLevel: form.experienceLevel,
        interests: form.interests,
        skillsOffered: form.skillsOffered,
        skillsWanted: form.skillsWanted,
        languages: form.languages,
        availability: form.availability,
        socialLinks: {
          linkedin: form.linkedin.trim(),
          github: form.github.trim(),
          website: form.website.trim(),
          twitter: form.twitter.trim(),
        },
      });
      updateUserState(res.data.user);
      toast.success("Profile saved successfully!");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save profile."));
    } finally {
      setSaving(false);
    }
  };

  const completion = user?.profileCompletion || 0;

  return (
    <DashboardLayout
      title="My Profile"
      subtitle="Keep your profile updated so SkillBridge can match you with relevant peers."
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Summary */}
        <div className="lg:col-span-4 space-y-5">
          <Card className="p-6 text-center">
            <div className="relative inline-block">
              <Avatar
                src={user?.avatar}
                name={user?.fullName || user?.username}
                size="xl"
              />
              <label
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#174F48] text-white flex items-center justify-center border-2 border-white shadow cursor-pointer hover:bg-[#236B5E] transition"
                title="Change profile photo"
              >
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarChange}
                  disabled={uploading}
                />
              </label>
            </div>
            <h2 className="text-lg font-bold text-[#1E293B] mt-4">
              {user?.fullName || user?.username}
            </h2>
            <p className="text-xs text-[#64748B]">@{user?.username} · {user?.email}</p>
            {user?.location && (
              <p className="text-xs text-[#64748B] mt-1.5 inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {user.location}
              </p>
            )}

            <div className="mt-5 pt-5 border-t border-slate-100 text-left">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-[#1E293B]">Profile Completion</span>
                <span className="text-[#174F48]">{completion}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#174F48] rounded-full transition-all duration-300"
                  style={{ width: `${completion}%` }}
                />
              </div>
              {completion < 100 && (
                <p className="text-[11px] text-[#64748B] mt-2">
                  Add your bio, skills offered/wanted, availability, and links for better matches.
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 mt-5 pt-5 border-t border-slate-100">
              <div>
                <p className="text-base font-extrabold text-[#1E293B]">
                  {user?.averageRating ? user.averageRating.toFixed(1) : "—"}
                </p>
                <p className="text-[11px] text-[#64748B]">Rating</p>
              </div>
              <div>
                <p className="text-base font-extrabold text-[#1E293B]">
                  {user?.completedExchanges || 0}
                </p>
                <p className="text-[11px] text-[#64748B]">Exchanges</p>
              </div>
              <div>
                <p className="text-base font-extrabold text-[#FF6B1A]">
                  {user?.exchangePoints || 0}
                </p>
                <p className="text-[11px] text-[#64748B]">Points</p>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#1E293B]">Verification Status</h3>
            <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Email verified
            </div>
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <Globe className="w-4 h-4" /> Sign-in method:{" "}
              <span className="capitalize font-medium text-[#1E293B]">{user?.authProvider}</span>
            </div>
            {user?.role === "admin" && <Badge tone="primary">Administrator</Badge>}
          </Card>
        </div>

        {/* Right Edit Form */}
        <div className="lg:col-span-8">
          <Card className="p-6 sm:p-7">
            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">Personal Information</h3>
                <p className="text-xs text-[#64748B] mt-0.5">Visible on your public profile.</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <InputField
                  label="Full Name"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
                <InputField
                  label="Mobile Number"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                />
                <InputField
                  label="Location"
                  placeholder="City, Country"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
                <InputField
                  label="Education / Background"
                  placeholder="B.S. Computer Science, Stanford"
                  value={form.education}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                />
                <SelectField
                  label="Overall Experience Level"
                  value={form.experienceLevel}
                  onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                >
                  {PROFICIENCY_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </SelectField>
                <InputField
                  label="Languages"
                  placeholder="English, Spanish, Hindi"
                  value={form.languages}
                  onChange={(e) => setForm({ ...form, languages: e.target.value })}
                  hint="Comma-separated."
                />
              </div>

              <TextareaField
                label="Bio"
                rows={4}
                placeholder="Tell peers about your background, teaching style, and learning goals..."
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />

              <div className="pt-4 border-t border-slate-100 space-y-4">
                <h3 className="text-base font-bold text-[#1E293B]">Skills &amp; Interests</h3>
                <InputField
                  label="Skills I Can Teach (Offered)"
                  placeholder="React, Node.js, UI/UX Design, Python"
                  value={form.skillsOffered}
                  onChange={(e) => setForm({ ...form, skillsOffered: e.target.value })}
                  hint="Comma-separated. Used for smart mutual swap matching."
                />
                <InputField
                  label="Skills I Want to Learn (Wanted)"
                  placeholder="Machine Learning, Public Speaking, Figma"
                  value={form.skillsWanted}
                  onChange={(e) => setForm({ ...form, skillsWanted: e.target.value })}
                  hint="Comma-separated. Used to recommend relevant teachers."
                />
                <InputField
                  label="Interests"
                  placeholder="Web3, Open Source, Photography"
                  value={form.interests}
                  onChange={(e) => setForm({ ...form, interests: e.target.value })}
                />
              </div>

              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-[#1E293B]">Weekly Availability</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={addAvailability}>
                    <Plus className="w-4 h-4" /> Add Slot
                  </Button>
                </div>
                {form.availability.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No availability slots added yet.</p>
                ) : (
                  <div className="space-y-2">
                    {form.availability.map((slot, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <select
                          value={slot.day}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              availability: prev.availability.map((s, i) =>
                                i === idx ? { ...s, day: e.target.value } : s
                              ),
                            }))
                          }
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
                          value={slot.startTime || "18:00"}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              availability: prev.availability.map((s, i) =>
                                i === idx ? { ...s, startTime: e.target.value } : s
                              ),
                            }))
                          }
                          className="col-span-3 px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                        <input
                          type="time"
                          value={slot.endTime || "20:00"}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              availability: prev.availability.map((s, i) =>
                                i === idx ? { ...s, endTime: e.target.value } : s
                              ),
                            }))
                          }
                          className="col-span-3 px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              availability: prev.availability.filter((_, i) => i !== idx),
                            }))
                          }
                          className="col-span-1 flex justify-center p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-4">
                <h3 className="text-base font-bold text-[#1E293B]">Social Links</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <InputField
                    label="LinkedIn"
                    placeholder="https://linkedin.com/in/..."
                    value={form.linkedin}
                    onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                  />
                  <InputField
                    label="GitHub"
                    placeholder="https://github.com/..."
                    value={form.github}
                    onChange={(e) => setForm({ ...form, github: e.target.value })}
                  />
                  <InputField
                    label="Personal Website"
                    placeholder="https://yoursite.com"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                  />
                  <InputField
                    label="X / Twitter"
                    placeholder="https://x.com/..."
                    value={form.twitter}
                    onChange={(e) => setForm({ ...form, twitter: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <Button type="submit" variant="primary" size="lg" loading={saving}>
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

