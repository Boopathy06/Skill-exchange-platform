import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Flag,
  GraduationCap,
  Globe,
  MapPin,
  MessageSquare,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { ReportModal } from "../../components/requests/SessionActionsModals";
import {
  Avatar,
  Badge,
  Button,
  Card,
  PageLoader,
  RatingStars,
} from "../../components/common/UI";
import { getPublicProfile } from "../../services/userService";
import { startOrGetConversation } from "../../services/chatService";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";
import { formatDate } from "../../utils/formatters";

export default function PublicProfile() {
  const { id } = useParams();
  const { user: currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [skills, setSkills] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    getPublicProfile(id)
      .then((res) => {
        setProfile(res.data.user);
        setSkills(res.data.skills || []);
        setReviews(res.data.reviews || []);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err, "Profile not found."));
        navigate("/explore");
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const isMe = currentUser && profile && String(currentUser._id) === String(profile._id);

  const handleMessage = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    try {
      const res = await startOrGetConversation(profile._id);
      navigate(`/messages?conversation=${res.data.conversation._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout>
      {loading ? (
        <PageLoader />
      ) : !profile ? null : (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <Avatar
                src={profile.avatar}
                name={profile.fullName || profile.username}
                size="xl"
                online={profile.isOnline}
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-extrabold text-[#1E293B]">
                    {profile.fullName || profile.username}
                  </h1>
                  <Badge tone="primary">{profile.experienceLevel}</Badge>
                </div>
                <p className="text-sm text-[#64748B]">@{profile.username}</p>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#64748B]">
                  {profile.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {profile.location}
                    </span>
                  )}
                  {profile.education && (
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5" /> {profile.education}
                    </span>
                  )}
                  {profile.languages?.length > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5" /> {profile.languages.join(", ")}
                    </span>
                  )}
                </div>
                <div className="mt-3">
                  <RatingStars
                    rating={profile.averageRating}
                    count={profile.totalReviews}
                    showEmpty
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {isMe ? (
                  <Link to="/profile">
                    <Button variant="primary">Edit My Profile</Button>
                  </Link>
                ) : (
                  <>
                    <Button variant="primary" onClick={handleMessage}>
                      <MessageSquare className="w-4 h-4" /> Message
                    </Button>
                    {isAuthenticated && (
                      <Button variant="ghost" onClick={() => setReportOpen(true)}>
                        <Flag className="w-4 h-4" /> Report
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>

            {profile.bio && (
              <p className="mt-6 pt-5 border-t border-slate-100 text-sm text-[#475569] leading-relaxed">
                {profile.bio}
              </p>
            )}

            <div className="mt-5 grid sm:grid-cols-2 gap-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#64748B] mb-2">
                  Skills Offered
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skillsOffered?.length > 0 ? (
                    profile.skillsOffered.map((s) => (
                      <Badge key={s} tone="primary">
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-[#64748B]">None listed yet</span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#64748B] mb-2">
                  Skills Wanted
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skillsWanted?.length > 0 ? (
                    profile.skillsWanted.map((s) => (
                      <Badge key={s} tone="accent">
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-[#64748B]">None listed yet</span>
                  )}
                </div>
              </div>
            </div>
          </Card>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-lg font-bold text-[#1E293B]">
                Active Skill Listings ({skills.length})
              </h2>
              {skills.length === 0 ? (
                <Card className="p-6 text-sm text-[#64748B]">
                  No published skill listings yet.
                </Card>
              ) : (
                skills.map((skill) => (
                  <Link key={skill._id} to={`/skills/${skill._id}`} className="block">
                    <Card hover className="p-5">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Badge tone="primary">{skill.categoryName}</Badge>
                        <RatingStars rating={skill.averageRating} count={skill.totalReviews} size={12} />
                      </div>
                      <h3 className="font-bold text-base text-[#1E293B]">{skill.title}</h3>
                      <p className="text-xs text-[#64748B] mt-1 line-clamp-2">{skill.description}</p>
                    </Card>
                  </Link>
                ))
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-lg font-bold text-[#1E293B]">
                Reviews ({reviews.length})
              </h2>
              <Card className="p-5">
                {reviews.length === 0 ? (
                  <p className="text-sm text-[#64748B]">No reviews received yet.</p>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((rev) => (
                      <div
                        key={rev._id}
                        className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#1E293B]">
                            {rev.reviewer?.fullName || rev.reviewer?.username}
                          </span>
                          <RatingStars rating={rev.rating} size={12} />
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {rev.skill?.title} · {formatDate(rev.createdAt)}
                        </p>
                        <p className="text-sm text-[#475569] mt-2">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>

          <ReportModal
            open={reportOpen}
            onClose={() => setReportOpen(false)}
            targetType="user"
            targetId={profile._id}
            targetLabel={profile.fullName || profile.username}
          />
        </div>
      )}
    </DashboardLayout>
  );
}

