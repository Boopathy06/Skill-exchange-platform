import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Bookmark,
  Clock,
  Compass,
  Filter,
  MapPin,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import BrandLogo from "../../components/common/BrandLogo";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  RatingStars,
  Skeleton,
} from "../../components/common/UI";
import { getCategories, listSkills, toggleBookmark } from "../../services/skillService";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";
import { PROFICIENCY_LEVELS, TEACHING_MODES } from "../../utils/formatters";

export default function BrowseSkills() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [proficiency, setProficiency] = useState("");
  const [teachingMode, setTeachingMode] = useState("");
  const [minRating, setMinRating] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    getCategories()
      .then((res) => setCategories(res?.data?.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const q = searchParams.get("search") || "";
    const cat = searchParams.get("category") || "";
    if (q !== search) setSearch(q);
    if (cat !== category) setCategory(cat);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const loadSkills = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listSkills({
        search: search.trim() || undefined,
        category: category || undefined,
        proficiency: proficiency || undefined,
        teachingMode: teachingMode || undefined,
        minRating: minRating || undefined,
        sort,
        page,
        limit: 12,
      });
      setSkills(res?.data?.skills || []);
      setPagination(res?.data?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load skill listings."));
    } finally {
      setLoading(false);
    }
  }, [search, category, proficiency, teachingMode, minRating, sort, page]);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const handleBookmark = async (e, skillId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info("Please sign in to save skills.");
      navigate("/login");
      return;
    }
    try {
      const res = await toggleBookmark(skillId);
      setSkills((prev) =>
        prev.map((s) =>
          s._id === skillId ? { ...s, isBookmarked: res.data.isBookmarked } : s
        )
      );
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const resetFilters = () => {
    setSearch("");
    setCategory("");
    setProficiency("");
    setTeachingMode("");
    setMinRating("");
    setSort("newest");
    setPage(1);
    setSearchParams({});
  };

  const content = (
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by skill title, teacher name, or keyword..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F7F8F5] border border-slate-200 rounded-xl focus:bg-white focus:border-[#236B5E] focus:outline-none"
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl min-w-[180px]"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl min-w-[160px]"
          >
            <option value="newest">Newest First</option>
            <option value="rating">Highest Rated</option>
            <option value="experience">Most Experienced</option>
            <option value="popular">Most Sessions</option>
          </select>
          <Button
            variant="secondary"
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </Button>
        </div>

        {showFilters && (
          <div className="pt-4 border-t border-slate-100 grid sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Proficiency</label>
              <select
                value={proficiency}
                onChange={(e) => {
                  setProficiency(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
              >
                <option value="">Any Level</option>
                {PROFICIENCY_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Teaching Mode</label>
              <select
                value={teachingMode}
                onChange={(e) => {
                  setTeachingMode(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
              >
                <option value="">Any Mode</option>
                {TEACHING_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Minimum Rating</label>
              <select
                value={minRating}
                onChange={(e) => {
                  setMinRating(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
              >
                <option value="">Any Rating</option>
                <option value="4">4.0+ Stars</option>
                <option value="3">3.0+ Stars</option>
              </select>
            </div>
            <Button variant="ghost" size="md" onClick={resetFilters}>
              Clear All
            </Button>
          </div>
        )}
      </Card>

      {/* Results Header */}
      <div className="flex items-center justify-between text-sm text-[#64748B]">
        <span>
          Showing <strong className="text-[#1E293B]">{skills.length}</strong> of{" "}
          <strong className="text-[#1E293B]">{pagination.total}</strong> skill listing
          {pagination.total === 1 ? "" : "s"}
        </span>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Card key={n} className="p-5 space-y-3">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-10 w-full" />
            </Card>
          ))}
        </div>
      ) : skills.length === 0 ? (
        <Card>
          <EmptyState
            icon={Compass}
            title="No skill listings match your search"
            description="Try widening your filters or be the first to publish a listing in this category."
            action={
              <div className="flex gap-2.5">
                <Button variant="secondary" onClick={resetFilters}>
                  <Filter className="w-4 h-4" /> Reset Filters
                </Button>
                {isAuthenticated && (
                  <Link to="/teacher/skills">
                    <Button variant="primary">Offer a Skill</Button>
                  </Link>
                )}
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {skills.map((skill) => (
            <Link key={skill._id} to={`/skills/${skill._id}`} className="block group">
              <Card hover className="p-5 h-full flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="primary">{skill.categoryName}</Badge>
                    <Badge>{skill.proficiency}</Badge>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleBookmark(e, skill._id)}
                    aria-label={skill.isBookmarked ? "Remove bookmark" : "Bookmark skill"}
                    className={`p-1.5 rounded-lg transition cursor-pointer ${
                      skill.isBookmarked
                        ? "text-[#FF6B1A] bg-[#FF6B1A]/10"
                        : "text-slate-400 hover:bg-slate-100 hover:text-[#174F48]"
                    }`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${skill.isBookmarked ? "fill-[#FF6B1A]" : ""}`}
                    />
                  </button>
                </div>

                <h3 className="text-base font-bold text-[#1E293B] group-hover:text-[#174F48] transition line-clamp-1">
                  {skill.title}
                </h3>
                <p className="text-sm text-[#64748B] mt-1.5 line-clamp-2 flex-1 leading-relaxed">
                  {skill.description}
                </p>

                <div className="mt-4 flex items-center gap-4 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {skill.sessionDuration} min
                  </span>
                  <span>{skill.yearsOfExperience} yr exp</span>
                  <span>{skill.teachingMode}</span>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={skill.teacher?.avatar}
                      name={skill.teacher?.fullName || skill.teacher?.username}
                      size="sm"
                      online={skill.teacher?.isOnline}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1E293B] truncate">
                        {skill.teacher?.fullName || skill.teacher?.username}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {skill.teacher?.location || "Remote"}
                      </p>
                    </div>
                  </div>
                  <RatingStars rating={skill.averageRating} count={skill.totalReviews} size={12} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-xs font-semibold text-[#475569] px-3">
            Page {pagination.page} of {pagination.pages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout
        title="Skill Marketplace"
        subtitle="Discover peers teaching skills you want to learn and request a structured exchange."
      >
        {content}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F5]">
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200/80 h-16 px-4 sm:px-8 flex items-center justify-between">
        <BrandLogo to="/" />
        <div className="flex items-center gap-2">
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-[#1E293B]">Skill Marketplace</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Browse real skills shared by verified community members.
          </p>
        </div>
        {content}
      </main>
    </div>
  );
}

