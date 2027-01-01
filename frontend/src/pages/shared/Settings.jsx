import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { KeyRound, Shield } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Button, Card } from "../../components/common/UI";
import { useAuth } from "../../context/AuthContext";
import { updateMyProfile } from "../../services/userService";
import { getErrorMessage } from "../../services/api";

export default function Settings() {
  const { user, updateUserState, isAdmin } = useAuth();
  const [prefs, setPrefs] = useState({
    emailNotifications: user?.notificationPreferences?.emailNotifications ?? true,
    sessionReminders: user?.notificationPreferences?.sessionReminders ?? true,
    messageAlerts: user?.notificationPreferences?.messageAlerts ?? true,
  });
  const [saving, setSaving] = useState(false);

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      const res = await updateMyProfile({ notificationPreferences: prefs });
      updateUserState(res.data.user);
      toast.success("Preferences updated.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Manage your notification preferences and account security."
    >
      <div className="max-w-2xl space-y-6">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1E293B]">Notification Preferences</h2>
          {[
            {
              key: "emailNotifications",
              label: "Email notifications",
              desc: "Receive updates about exchange requests and account notices.",
            },
            {
              key: "sessionReminders",
              label: "Session reminders",
              desc: "Get notified before your scheduled skill exchange sessions.",
            },
            {
              key: "messageAlerts",
              label: "Message alerts",
              desc: "Receive real-time alerts when someone sends you a message.",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-4 py-2 cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-[#1E293B]">{item.label}</p>
                <p className="text-xs text-[#64748B]">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                className="w-4 h-4 mt-1 rounded border-slate-300 text-[#174F48] focus:ring-[#236B5E]"
              />
            </label>
          ))}
          <div className="pt-2">
            <Button variant="primary" size="sm" loading={saving} onClick={handleSavePrefs}>
              Save Preferences
            </Button>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#174F48]" />
            <h2 className="text-base font-bold text-[#1E293B]">Account Security</h2>
          </div>
          <div className="text-sm text-[#475569] space-y-1">
            <p>
              Email: <strong className="text-[#1E293B]">{user?.email}</strong>
            </p>
            <p>
              Sign-in provider:{" "}
              <strong className="capitalize text-[#1E293B]">{user?.authProvider}</strong>
            </p>
            <p>
              Role:{" "}
              <strong className="capitalize text-[#1E293B]">
                {isAdmin ? "Administrator" : "Member (Student & Teacher)"}
              </strong>
            </p>
          </div>
          <div className="pt-2">
            <Link to="/forgot-password">
              <Button variant="outline" size="sm">
                <KeyRound className="w-4 h-4" /> Change / Reset Password via OTP
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}

