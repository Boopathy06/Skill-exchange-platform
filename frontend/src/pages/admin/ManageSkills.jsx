import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Search } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Badge, Button, Card, InputField, PageLoader, StatusBadge } from "../../components/common/UI";
import {
  createAdminCategory,
  getAdminSkills,
  moderateAdminSkill,
  updateAdminCategory,
} from "../../services/adminService";
import { getCategories } from "../../services/skillService";
import { getErrorMessage } from "../../services/api";

export default function ManageSkills() {
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [modFilter, setModFilter] = useState("");
  const [newCatName, setNewCatName] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        getAdminSkills({ search: search || undefined, moderationStatus: modFilter || undefined }),
        getCategories({ all: "true" }),
      ]);
      setSkills(sRes.data.skills || []);
      setCategories(cRes.data.categories || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, modFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleModerate = async (skillId, status) => {
    try {
      await moderateAdminSkill(skillId, status);
      toast.success(`Skill marked as ${status}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await createAdminCategory({ name: newCatName.trim() });
      setNewCatName("");
      toast.success("Category created.");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggleCategory = async (cat) => {
    try {
      await updateAdminCategory(cat._id, { isActive: !cat.isActive });
      toast.success("Category updated.");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Manage Skills & Categories"
      subtitle="Moderate community skill listings and curate marketplace categories."
    >
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          <Card className="p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search skill listings..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-[#F7F8F5] border border-slate-200 rounded-xl"
              />
            </div>
            <select
              value={modFilter}
              onChange={(e) => setModFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
            >
              <option value="">All Status</option>
              <option value="approved">Approved</option>
              <option value="flagged">Flagged</option>
              <option value="removed">Removed</option>
            </select>
          </Card>

          {loading ? (
            <PageLoader />
          ) : (
            <Card className="divide-y divide-slate-100 overflow-hidden">
              {skills.length === 0 ? (
                <p className="p-6 text-sm text-[#64748B]">No skill listings found.</p>
              ) : (
                skills.map((s) => (
                  <div
                    key={s._id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <p className="text-sm font-bold text-[#1E293B]">{s.title}</p>
                        <Badge tone="primary">{s.categoryName}</Badge>
                        <StatusBadge status={s.moderationStatus} />
                      </div>
                      <p className="text-xs text-[#64748B]">
                        Teacher: {s.teacher?.fullName || s.teacher?.username} ({s.teacher?.email})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      {s.moderationStatus !== "approved" && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleModerate(s._id, "approved")}
                        >
                          Approve
                        </Button>
                      )}
                      {s.moderationStatus !== "flagged" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleModerate(s._id, "flagged")}
                        >
                          Flag
                        </Button>
                      )}
                      {s.moderationStatus !== "removed" && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleModerate(s._id, "removed")}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </Card>
          )}
        </div>

        {/* Category Manager */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="p-5">
            <h2 className="text-base font-bold text-[#1E293B] mb-3">Skill Categories</h2>
            <form onSubmit={handleAddCategory} className="flex gap-2 mb-4">
              <InputField
                placeholder="New category name"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" variant="primary" size="md">
                <Plus className="w-4 h-4" />
              </Button>
            </form>
            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F7F8F5] text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1E293B]">{cat.name}</p>
                    <p className="text-[#64748B]">{cat.skillCount || 0} listings</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                      cat.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {cat.isActive ? "Active" : "Hidden"}
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

