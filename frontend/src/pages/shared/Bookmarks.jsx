import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Bookmark, Clock } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Avatar, Badge, Button, Card, EmptyState, PageLoader, RatingStars } from "../../components/common/UI";
import { listBookmarks, toggleBookmark } from "../../services/skillService";
import { getErrorMessage } from "../../services/api";

export default function Bookmarks() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listBookmarks()
      .then((res) => setSkills(res?.data?.skills || []))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (skillId) => {
    try {
      await toggleBookmark(skillId);
      setSkills((prev) => prev.filter((s) => s._id !== skillId));
      toast.success("Removed from saved skills.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Saved Skills"
      subtitle="Skill listings you bookmarked to revisit later."
    >
      {loading ? (
        <PageLoader />
      ) : skills.length === 0 ? (
        <Card>
          <EmptyState
            icon={Bookmark}
            title="No saved skills yet"
            description="Bookmark skills from the marketplace to keep track of teachers you'd like to exchange with."
            action={
              <Link to="/explore">
                <Button variant="primary">Browse Marketplace</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {skills.map((skill) => (
            <Card key={skill._id} hover className="p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-3">
                <Badge tone="primary">{skill.categoryName}</Badge>
                <button
                  type="button"
                  onClick={() => handleRemove(skill._id)}
                  className="p-1.5 rounded-lg text-[#FF6B1A] bg-[#FF6B1A]/10 hover:bg-[#FF6B1A]/20 cursor-pointer"
                  aria-label="Remove bookmark"
                >
                  <Bookmark className="w-4 h-4 fill-[#FF6B1A]" />
                </button>
              </div>
              <Link to={`/skills/${skill._id}`} className="font-bold text-base text-[#1E293B] hover:text-[#174F48]">
                {skill.title}
              </Link>
              <p className="text-xs text-[#64748B] mt-1.5 line-clamp-2 flex-1">{skill.description}</p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar src={skill.teacher?.avatar} name={skill.teacher?.fullName || skill.teacher?.username} size="xs" />
                  <span className="text-xs font-medium text-[#475569] truncate">
                    {skill.teacher?.fullName || skill.teacher?.username}
                  </span>
                </div>
                <span className="text-xs text-[#64748B] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {skill.sessionDuration}m
                </span>
              </div>
              <div className="mt-2">
                <RatingStars rating={skill.averageRating} count={skill.totalReviews} size={12} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

