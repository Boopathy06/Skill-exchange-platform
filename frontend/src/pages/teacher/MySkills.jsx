import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { BookOpen, Clock, Edit3, Eye, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import SkillFormModal from "../../components/skills/SkillFormModal";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageLoader,
  RatingStars,
  StatusBadge,
} from "../../components/common/UI";
import { deleteSkill, getCategories, listMySkills } from "../../services/skillService";
import { getErrorMessage } from "../../services/api";

export default function MySkills() {
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [skillsRes, catsRes] = await Promise.all([listMySkills(), getCategories()]);
      setSkills(skillsRes?.data?.skills || []);
      setCategories(catsRes?.data?.categories || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (skill) => {
    if (!window.confirm(`Delete "${skill.title}"? This action cannot be undone.`)) return;
    try {
      await deleteSkill(skill._id);
      setSkills((prev) => prev.filter((s) => s._id !== skill._id));
      toast.success("Skill listing deleted.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="My Skill Listings"
      subtitle="Create and manage the skills you offer to peers on SkillBridge."
      actions={
        <Button
          variant="primary"
          onClick={() => {
            setEditingSkill(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" /> Add New Skill
        </Button>
      }
    >
      {loading ? (
        <PageLoader />
      ) : skills.length === 0 ? (
        <Card>
          <EmptyState
            icon={BookOpen}
            title="You haven't listed any skills yet"
            description="Share what you know best — programming, design, languages, music, or business — and start receiving exchange requests."
            action={
              <Button
                variant="primary"
                onClick={() => {
                  setEditingSkill(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="w-4 h-4" /> Create Your First Listing
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {skills.map((skill) => (
            <Card key={skill._id} className="p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="primary">{skill.categoryName}</Badge>
                  <Badge tone={skill.availabilityStatus === "Available" ? "success" : "warning"}>
                    {skill.availabilityStatus}
                  </Badge>
                </div>
                <StatusBadge status={skill.moderationStatus} />
              </div>

              <h3 className="text-base font-bold text-[#1E293B] line-clamp-1">{skill.title}</h3>
              <p className="text-xs text-[#64748B] mt-1.5 line-clamp-2 flex-1">
                {skill.description}
              </p>

              <div className="mt-4 flex items-center justify-between text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {skill.sessionDuration} min · {skill.teachingMode}
                </span>
                <RatingStars rating={skill.averageRating} count={skill.totalReviews} size={12} />
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                <Link to={`/skills/${skill._id}`} className="flex-1">
                  <Button variant="secondary" size="sm" className="w-full">
                    <Eye className="w-3.5 h-3.5" /> View
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingSkill(skill);
                    setModalOpen(true);
                  }}
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </Button>
                <Button
                  variant="dangerGhost"
                  size="sm"
                  onClick={() => handleDelete(skill)}
                  aria-label="Delete skill"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <SkillFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        initialSkill={editingSkill}
        onSaved={loadData}
      />
    </DashboardLayout>
  );
}

