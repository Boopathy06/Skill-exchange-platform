import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  Globe,
  MapPin,
  MessageSquare,
  Send,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import BrandLogo from "../../components/common/BrandLogo";
import ExchangeRequestModal from "../../components/requests/ExchangeRequestModal";
import { ReportModal } from "../../components/requests/SessionActionsModals";
import {
  Avatar,
  Badge,
  Button,
  Card,
  PageLoader,
  RatingStars,
} from "../../components/common/UI";
import { getSkillById, toggleBookmark } from "../../services/skillService";
import { startOrGetConversation } from "../../services/chatService";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";
import { formatDate } from "../../utils/formatters";

export default function SkillDetail() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [skill, setSkill] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const loadSkill = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSkillById(id);
      setSkill(res.data.skill);
      setReviews(res.data.reviews || []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Skill listing not found."));
      navigate("/explore");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadSkill();
  }, [loadSkill]);

  const isOwner = user && skill?.teacher && String(user._id) === String(skill.teacher._id);

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    try {
      const res = await toggleBookmark(skill._id);
      setSkill((prev) => ({ ...prev, isBookmarked: res.data.isBookmarked }));
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleMessageTeacher = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    try {
      const res = await startOrGetConversation(skill.teacher._id);
      navigate(`/messages?conversation=${res.data.conversation._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const body = loading ? (
    <PageLoader message="Loading skill details..." />
  ) : !skill ? null : (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#174F48]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleBookmark}>
            <Bookmark
              className={`w-4 h-4 ${skill.isBookmarked ? "fill-[#FF6B1A] text-[#FF6B1A]" : ""}`}
            />
            {skill.isBookmarked ? "Saved" : "Save"}
          </Button>
          {isAuthenticated && !isOwner && (
            <Button variant="ghost" size="sm" onClick={() => setReportOpen(true)}>
              <Flag className="w-4 h-4" /> Report
            </Button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge tone="primary">{skill.categoryName}</Badge>
              <Badge>{skill.proficiency}</Badge>
              <Badge tone={skill.availabilityStatus === "Available" ? "success" : "warning"}>
                {skill.availabilityStatus}
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E293B] tracking-tight">
              {skill.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[#64748B]">
              <RatingStars rating={skill.averageRating} count={skill.totalReviews} showEmpty />
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> {skill.sessionDuration} min sessions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-4 h-4" /> {skill.teachingMode}
              </span>
              <span>{skill.yearsOfExperience} years experience</span>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100">
              <h2 className="text-base font-bold text-[#1E293B] mb-2.5">About this skill</h2>
              <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                {skill.description}
              </p>
            </div>

            {skill.learningOutcomes?.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h2 className="text-base font-bold text-[#1E293B] mb-3">What you&apos;ll learn</h2>
                <ul className="grid sm:grid-cols-2 gap-2.5">
                  {skill.learningOutcomes.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[#475569]">
                      <CheckCircle2 className="w-4 h-4 text-[#236B5E] mt-0.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {skill.availableSlots?.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h2 className="text-base font-bold text-[#1E293B] mb-3">Typical Availability</h2>
                <div className="flex flex-wrap gap-2">
                  {skill.availableSlots.map((slot, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F8F5] border border-slate-200 text-xs font-medium text-[#1E293B]"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#174F48]" />
                      {slot.day}: {slot.startTime} – {slot.endTime}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {skill.tags?.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {skill.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-600"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </Card>

          {skill.portfolioImages?.length > 0 && (
            <Card className="p-6">
              <h2 className="text-base font-bold text-[#1E293B] mb-4">Portfolio Samples</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {skill.portfolioImages.map((img) => (
                  <img
                    key={img._id}
                    src={img.url}
                    alt={skill.title}
                    className="w-full h-52 object-cover rounded-xl border border-slate-200"
                  />
                ))}
              </div>
            </Card>
          )}

          {/* Reviews */}
          <Card className="p-6">
            <h2 className="text-base font-bold text-[#1E293B] mb-4">
              Student Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No reviews yet. Be the first to complete a session and share feedback.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          src={rev.reviewer?.avatar}
                          name={rev.reviewer?.fullName || rev.reviewer?.username}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#1E293B]">
                            {rev.reviewer?.fullName || rev.reviewer?.username}
                          </p>
                          <p className="text-xs text-[#64748B]">{formatDate(rev.createdAt)}</p>
                        </div>
                      </div>
                      <RatingStars rating={rev.rating} />
                    </div>
                    <p className="text-sm text-[#475569] mt-2.5 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Teacher Sidebar */}
        <div className="lg:col-span-4 space-y-5">
          <Card className="p-6 sticky top-24">
            <div className="flex items-center gap-3.5">
              <Avatar
                src={skill.teacher?.avatar}
                name={skill.teacher?.fullName || skill.teacher?.username}
                size="lg"
                online={skill.teacher?.isOnline}
              />
              <div className="min-w-0">
                <Link
                  to={`/profile/${skill.teacher?._id}`}
                  className="text-base font-bold text-[#1E293B] hover:text-[#174F48] truncate block"
                >
                  {skill.teacher?.fullName || skill.teacher?.username}
                </Link>
                <p className="text-xs text-[#64748B]">@{skill.teacher?.username}</p>
                {skill.teacher?.location && (
                  <p className="text-xs text-[#64748B] mt-1 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {skill.teacher.location}
                  </p>
                )}
              </div>
            </div>

            {skill.teacher?.bio && (
              <p className="text-xs text-[#475569] mt-4 leading-relaxed line-clamp-4">
                {skill.teacher.bio}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2 my-5 text-center">
              <div className="bg-[#F7F8F5] rounded-xl p-2.5">
                <p className="text-base font-extrabold text-[#1E293B]">
                  {skill.teacher?.averageRating ? skill.teacher.averageRating.toFixed(1) : "—"}
                </p>
                <p className="text-[11px] text-[#64748B]">Rating</p>
              </div>
              <div className="bg-[#F7F8F5] rounded-xl p-2.5">
                <p className="text-base font-extrabold text-[#1E293B]">
                  {skill.teacher?.completedExchanges || 0}
                </p>
                <p className="text-[11px] text-[#64748B]">Sessions</p>
              </div>
              <div className="bg-[#F7F8F5] rounded-xl p-2.5">
                <p className="text-base font-extrabold text-[#1E293B]">
                  {skill.yearsOfExperience}y
                </p>
                <p className="text-[11px] text-[#64748B]">Exp</p>
              </div>
            </div>

            {skill.teacher?.skillsWanted?.length > 0 && (
              <div className="mb-5">
                <p className="text-xs font-semibold text-[#1E293B] mb-2">
                  Interested in learning in return:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {skill.teacher.skillsWanted.slice(0, 6).map((w) => (
                    <Badge key={w} tone="accent">
                      {w}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {isOwner ? (
              <Link to="/teacher/skills" className="block">
                <Button variant="secondary" className="w-full">
                  Manage in Teacher Studio
                </Button>
              </Link>
            ) : (
              <div className="space-y-2.5">
                <Button
                  variant="accent"
                  size="lg"
                  className="w-full"
                  onClick={() => {
                    if (!isAuthenticated) {
                      navigate("/login");
                      return;
                    }
                    setRequestModalOpen(true);
                  }}
                >
                  <Send className="w-4 h-4" /> Request Skill Exchange
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  className="w-full"
                  onClick={handleMessageTeacher}
                >
                  <MessageSquare className="w-4 h-4" /> Message Teacher
                </Button>
              </div>
            )}

            <Link
              to={`/profile/${skill.teacher?._id}`}
              className="block text-center text-xs font-semibold text-[#174F48] hover:text-[#FF6B1A] mt-4"
            >
              View full profile
            </Link>
          </Card>
        </div>
      </div>

      <ExchangeRequestModal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        skill={skill}
      />
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="skill"
        targetId={skill._id}
        targetLabel={skill.title}
      />
    </div>
  );

  if (isAuthenticated) {
    return <DashboardLayout>{body}</DashboardLayout>;
  }

  return (
    <div className="min-h-screen bg-[#F7F8F5]">
      <header className="bg-white border-b border-slate-200/80 h-16 px-4 sm:px-8 flex items-center justify-between">
        <BrandLogo to="/" />
        <div className="flex gap-2">
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Sign In
            </Button>
          </Link>
          <Link to="/register">
            <Button variant="accent" size="sm">
              Get Started
            </Button>
          </Link>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{body}</main>
    </div>
  );
}

