import React, { useEffect, useMemo, useState } from "react";
import { Routes, Route, useNavigate, useParams, Link } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from "firebase/firestore";
import {
  Menu,
  X,
  Sun,
  Moon,
  FileText,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Home,
  Bookmark,
  Clock,
  CheckCircle2,
  User,
  Upload,
  BarChart3,
  LogOut,
  Search,
  ArrowLeft,
  ExternalLink,
  Share2,
  Archive,
  ArchiveRestore,
  Trash2,
  MapPin,
  Briefcase,
  Code2,
  Trophy,
  Sparkles,
  Wrench,
  GraduationCap,
  Building2,
  Layers
} from "lucide-react";
import { auth, db, isFirebaseConfigured } from "./lib/firebase";
import {
  CATEGORIES,
  DOMAINS,
  TYPES,
  DEFAULT_LOCATIONS,
  YEAR_OPTIONS,
  CGPA_OPTIONS,
  DEPARTMENTS,
  UPLOAD_ROLES,
  SUGGESTED_OPTIONS,
  PRIORITY_OPTIONS,
  DEFAULT_FILTERS
} from "./utils/constants";
import {
  safeRead,
  safeWrite,
  getDeviceId,
  formatDateShort,
  getDeadlineStatus,
  getCategoryStyle,
  normalizeCategory,
  parseLocations,
  formatWhatsAppAnnouncement,
  parseStipendValue
} from "./utils/helpers";
import AuthModal from "./components/AuthModal";
import NamePromptModal from "./components/NamePromptModal";
import InSiteViewerModal from "./components/InSiteViewerModal";
import OpportunityCard from "./components/OpportunityCard";
import ResumeBuilder from "./components/ResumeBuilder";
import UploadStudio from "./components/UploadStudio";
import StatsDashboard from "./components/StatsDashboard";

const CATEGORY_ICONS = {
  Internship: Briefcase,
  Hackathon: Code2,
  Competition: Trophy,
  Event: Sparkles,
  Workshop: Wrench,
  Scholarship: GraduationCap,
  "Full-time/Job": Building2
};

export default function App() {
  const navigate = useNavigate();

  // Theme (Warm Cream Light default)
  const [dark, setDark] = useState(() => safeRead("cf_dark_mode", false));
  useEffect(() => {
    safeWrite("cf_dark_mode", dark);
    document.body.style.backgroundColor = dark ? "#141316" : "#FFFBF5";
    document.body.style.color = dark ? "#F6F1EA" : "#24201C";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#141316" : "#FFFBF5");
  }, [dark]);

  // Signed-in user (null by default until Google/Email sign-in)
  const [currentUser, setCurrentUser] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("home");

  // Upload role & Auth flow
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [selectedUploadRole, setSelectedUploadRole] = useState(UPLOAD_ROLES[2]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  // Opportunities + Local Student State
  const [opportunities, setOpportunities] = useState([]);
  const [loadingOpps, setLoadingOpps] = useState(true);
  const [savedIds, setSavedIds] = useState(() => safeRead("cf_saved_ids", []));
  const [appliedIds, setAppliedIds] = useState(() => safeRead("cf_applied_ids", []));
  const [studentName, setStudentName] = useState(() => safeRead("cf_student_name", ""));
  const [studentRegNo, setStudentRegNo] = useState(() => safeRead("cf_student_reg_no", ""));
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [pendingApplyOpp, setPendingApplyOpp] = useState(null);

  // Filters, Suggested By, Priority
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openFilterBox, setOpenFilterBox] = useState("");
  const [stagedFilters, setStagedFilters] = useState(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS);

  const [suggestedBy, setSuggestedBy] = useState("all");
  const [priority, setPriority] = useState("most_applied");
  const [openDropdown, setOpenDropdown] = useState("");

  // In-site viewer & Toast
  const [viewerOpp, setViewerOpp] = useState(null);
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setCurrentUser(u && !u.isAnonymous ? u : null);
    });
  }, []);

  const fetchOpportunities = async () => {
    if (!db) {
      setLoadingOpps(false);
      return;
    }
    try {
      const q = currentUser
        ? query(collection(db, "opportunities"))
        : query(collection(db, "opportunities"), where("status", "==", "published"));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setOpportunities(list);
    } finally {
      setLoadingOpps(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, [currentUser]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setOpenDropdown("");
        setRoleModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#FFFBF5] text-[#24201C]">
        <div className="max-w-md w-full surface-light border rounded-2xl p-6 space-y-3">
          <h1 className="text-lg font-bold tracking-tight">CampusFlow Setup Required</h1>
          <p className="text-sm text-[#6D6358]">
            Copy <code className="bg-[#FAF6F0] border border-[#E6DFD4] px-1.5 py-0.5 rounded text-xs">.env.example</code> to{" "}
            <code className="bg-[#FAF6F0] border border-[#E6DFD4] px-1.5 py-0.5 rounded text-xs">.env</code> and add your Firebase keys, then restart.
          </p>
        </div>
      </div>
    );
  }

  const publishedOpps = useMemo(
    () => opportunities.filter((o) => o.status === "published"),
    [opportunities]
  );

  // Dynamic Categories = standard list + any custom category already in Firestore
  const categoryOptions = useMemo(() => {
    const seen = new Set(CATEGORIES.map((c) => c.toLowerCase()));
    const list = [...CATEGORIES];
    publishedOpps.forEach((o) => {
      if (!o.category) return;
      const norm = normalizeCategory(o.category);
      if (!seen.has(norm.toLowerCase())) {
        seen.add(norm.toLowerCase());
        list.push(norm);
      }
    });
    return list;
  }, [publishedOpps]);

  // Smart Multi-City Location Options (split, normalized, deduplicated)
  const locationOptions = useMemo(() => {
    const map = new Map();
    const addCity = (city) => {
      const key = city.toLowerCase();
      if (!map.has(key)) map.set(key, city);
    };
    DEFAULT_LOCATIONS.forEach((loc) => {
      parseLocations(loc).forEach(addCity);
    });
    publishedOpps.forEach((o) => {
      parseLocations(o.location).forEach(addCity);
      if (o.type === "Online") addCity("Remote");
    });
    const all = Array.from(map.values());
    const specials = ["Remote", "Pan India"].filter((s) => map.has(s.toLowerCase()));
    const regular = all
      .filter((c) => c !== "Remote" && c !== "Pan India")
      .sort((a, b) => a.localeCompare(b));
    return [...specials, ...regular];
  }, [publishedOpps]);

  const matchesFilters = (opp, f) => {
    if (f.category) {
      const oppCat = normalizeCategory(opp.category);
      if (oppCat.toLowerCase() !== f.category.toLowerCase()) return false;
    }
    if (f.domain && opp.domain !== f.domain) return false;
    if (f.type && opp.type !== f.type) return false;
    if (f.location) {
      const target = f.location.toLowerCase();
      const parsedCities = parseLocations(opp.location).map((c) => c.toLowerCase());
      if (target === "remote") {
        if (opp.type !== "Online" && !parsedCities.includes("remote")) return false;
      } else if (!parsedCities.includes(target)) {
        return false;
      }
    }
    if (f.year && !(opp.yearEligibility || []).includes(f.year)) return false;
    if (f.department && !(opp.departments || []).includes(f.department)) return false;
    if (f.cgpa && f.cgpa !== "Any") {
      const maxSelected = parseFloat(f.cgpa);
      const req = parseFloat(opp.minCgpa);
      if (!Number.isNaN(req) && req > maxSelected) return false;
    }
    return true;
  };

  const stagedMatchCount = useMemo(
    () => publishedOpps.filter((o) => matchesFilters(o, stagedFilters)).length,
    [publishedOpps, stagedFilters]
  );

  const visibleOpps = useMemo(() => {
    let list = publishedOpps.filter((o) => matchesFilters(o, appliedFilters));

    if (activeTab === "saved") list = list.filter((o) => savedIds.includes(o.id));
    if (activeTab === "applied") list = list.filter((o) => appliedIds.includes(o.id));
    if (activeTab === "not_applied") list = list.filter((o) => !appliedIds.includes(o.id));

    if (suggestedBy === "staff") list = list.filter((o) => o.uploaderGroup === "staff");
    if (suggestedBy === "rep") list = list.filter((o) => o.uploaderGroup === "rep");

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((o) =>
        [o.company, o.title, o.category, o.domain, o.location, ...(o.skills || [])]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }

    const sorted = [...list];
    if (priority === "most_applied") {
      sorted.sort((a, b) => (b.appliedCount || 0) - (a.appliedCount || 0));
    } else if (priority === "expiring_soon") {
      sorted.sort((a, b) => {
        const da = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER;
        const dbv = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER;
        return da - dbv;
      });
    } else if (priority === "stipend") {
      sorted.sort(
        (a, b) =>
          (b.stipendValue || parseStipendValue(b.stipend)) -
          (a.stipendValue || parseStipendValue(a.stipend))
      );
    } else if (priority === "last_updated") {
      sorted.sort(
        (a, b) =>
          (b.updatedAt?.seconds || b.createdAt?.seconds || 0) -
          (a.updatedAt?.seconds || a.createdAt?.seconds || 0)
      );
    }
    return sorted;
  }, [publishedOpps, appliedFilters, activeTab, savedIds, appliedIds, suggestedBy, priority, search]);

  const activeFilterCount = Object.entries(appliedFilters).filter(
    ([k, v]) => (k === "cgpa" ? v && v !== "Any" : Boolean(v))
  ).length;

  const handleQuickCategory = (cat) => {
    const nextCat = appliedFilters.category === cat ? "" : cat;
    setAppliedFilters((prev) => ({ ...prev, category: nextCat }));
    setStagedFilters((prev) => ({ ...prev, category: nextCat }));
  };

  const handleToggleSave = (oppId) => {
    setSavedIds((prev) => {
      const next = prev.includes(oppId) ? prev.filter((id) => id !== oppId) : [...prev, oppId];
      safeWrite("cf_saved_ids", next);
      return next;
    });
  };

  const handleOpenLink = async (opp) => {
    setViewerOpp(opp);
    try {
      const deviceId = getDeviceId();
      const viewRef = doc(db, "views", `${opp.id}_${deviceId}`);
      const viewedLocally = safeRead("cf_viewed_ids", []);
      if (!viewedLocally.includes(opp.id)) {
        await setDoc(viewRef, {
          opportunityId: opp.id,
          deviceId,
          viewedAt: serverTimestamp()
        });
        await updateDoc(doc(db, "opportunities", opp.id), { viewCount: increment(1) });
        safeWrite("cf_viewed_ids", [...viewedLocally, opp.id]);
        setOpportunities((prev) =>
          prev.map((o) => (o.id === opp.id ? { ...o, viewCount: (o.viewCount || 0) + 1 } : o))
        );
      }
    } catch {
      // Already viewed or offline
    }
  };

  const executeToggleApplied = async (opp, resolvedName, resolvedRegNo = "") => {
    const already = appliedIds.includes(opp.id);
    const deviceId = getDeviceId();
    const appRef = doc(db, "applications", `${opp.id}_${deviceId}`);

    try {
      if (already) {
        await deleteDoc(appRef);
        await updateDoc(doc(db, "opportunities", opp.id), { appliedCount: increment(-1) });
        const next = appliedIds.filter((id) => id !== opp.id);
        setAppliedIds(next);
        safeWrite("cf_applied_ids", next);
        setOpportunities((prev) =>
          prev.map((o) =>
            o.id === opp.id ? { ...o, appliedCount: Math.max(0, (o.appliedCount || 1) - 1) } : o
          )
        );
        showToast("Removed from Applied.");
      } else {
        await setDoc(appRef, {
          opportunityId: opp.id,
          deviceId,
          company: opp.company || "",
          opportunityTitle: opp.title || "",
          studentName: resolvedName,
          registerNumber: resolvedRegNo || "",
          appliedAt: serverTimestamp()
        });
        await updateDoc(doc(db, "opportunities", opp.id), { appliedCount: increment(1) });
        const next = [...appliedIds, opp.id];
        setAppliedIds(next);
        safeWrite("cf_applied_ids", next);
        setOpportunities((prev) =>
          prev.map((o) => (o.id === opp.id ? { ...o, appliedCount: (o.appliedCount || 0) + 1 } : o))
        );
        showToast("Marked as Applied.");
      }
      return true;
    } catch {
      showToast("Could not update status.");
      return false;
    }
  };

  const handleToggleApplied = (opp) => {
    if (appliedIds.includes(opp.id)) {
      executeToggleApplied(opp, currentUser?.displayName || studentName || "Student", studentRegNo);
      return;
    }
    // Always open the quick modal (auto-filled with saved Name & Register Number)
    setPendingApplyOpp(opp);
    setNameModalOpen(true);
  };

  const handleSaveStudentDetails = async ({ name, registerNumber, deferClose }) => {
    setStudentName(name);
    setStudentRegNo(registerNumber);
    safeWrite("cf_student_name", name);
    safeWrite("cf_student_reg_no", registerNumber);

    if (pendingApplyOpp) {
      const target = pendingApplyOpp;
      const ok = await executeToggleApplied(target, name, registerNumber);
      if (!deferClose) {
        setPendingApplyOpp(null);
        setNameModalOpen(false);
      }
      return ok;
    } else {
      setNameModalOpen(false);
      showToast("Student details updated.");
      return true;
    }
  };

  const handleShare = async (opp) => {
    const text = formatWhatsAppAnnouncement(opp, opp.id);
    try {
      await navigator.clipboard.writeText(text);
      showToast("WhatsApp message copied.");
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    }
  };

  const handleToggleArchive = async (opp) => {
    if (!currentUser || currentUser.uid !== opp.createdBy) return;
    const nextStatus = opp.status === "published" ? "archived" : "published";
    try {
      await updateDoc(doc(db, "opportunities", opp.id), {
        status: nextStatus,
        updatedAt: serverTimestamp()
      });
      await fetchOpportunities();
      showToast(nextStatus === "archived" ? "Opportunity archived." : "Opportunity republished.");
    } catch {
      showToast("Could not update opportunity status.");
    }
  };

  const handleDeleteOpportunity = async (opp) => {
    if (!currentUser || currentUser.uid !== opp.createdBy) return false;
    const confirmed = window.confirm(
      `Permanently delete "${opp.title || "this opportunity"}" (${opp.company || "Unknown"})? This cannot be undone.`
    );
    if (!confirmed) return false;
    try {
      await deleteDoc(doc(db, "opportunities", opp.id));
      if (viewerOpp?.id === opp.id) setViewerOpp(null);
      setOpportunities((prev) => prev.filter((o) => o.id !== opp.id));
      showToast("Opportunity deleted permanently.");
      return true;
    } catch {
      showToast("Could not delete opportunity.");
      return false;
    }
  };

  const handleSelectUploadRole = (role) => {
    setSelectedUploadRole(role);
    setRoleModalOpen(false);
    if (!currentUser) {
      setPendingAction("upload");
      setAuthModalOpen(true);
    } else {
      setActiveTab("upload");
      navigate("/");
    }
  };

  const goTab = (tab) => {
    setActiveTab(tab);
    setDrawerOpen(false);
    navigate("/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const filterBoxes = [
    { key: "category", label: "Category", options: categoryOptions },
    { key: "domain", label: "Domain", options: DOMAINS },
    { key: "type", label: "Type", options: TYPES },
    { key: "location", label: "Location", options: locationOptions },
    { key: "year", label: "Year Eligibility", options: YEAR_OPTIONS },
    { key: "cgpa", label: "CGPA", options: CGPA_OPTIONS },
    { key: "department", label: "Department", options: DEPARTMENTS }
  ];

  const isFeedTab = ["home", "saved", "not_applied", "applied"].includes(activeTab);

  return (
    <div
      className={`min-h-screen transition-colors duration-200 pb-24 md:pb-12 ${
        dark ? "bg-[#141316] text-[#F6F1EA]" : "bg-[#FFFBF5] text-[#24201C]"
      }`}
    >
      {/* Frosted Warm Sticky Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl transition-colors ${
          dark
            ? "bg-[#141316]/85 border-[#2D2A32]"
            : "bg-[#FFFBF5]/85 border-[#ECE6DC]"
        }`}
      >
        <div className="max-w-4xl mx-auto px-4 h-15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className={`p-2 rounded-xl transition-colors ${
                dark ? "text-[#CEC7BE] hover:bg-white/[0.07]" : "text-[#4A423A] hover:bg-[#F3ECE2]"
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => goTab("home")}
              className="flex items-center gap-2.5 font-extrabold text-[16px] tracking-[-0.025em]"
            >
              <span className="w-8 h-8 rounded-xl bg-[#FF5A36] border-b-2 border-[#CF3D1D] text-white grid place-items-center text-[11px] font-extrabold shadow-sm">
                CF
              </span>
              <span className={dark ? "text-[#FAF6F0]" : "text-[#24201C]"}>
                CampusFlow
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label="Toggle dark mode"
              className={`relative w-12 h-7 rounded-full p-0.5 transition-colors border ${
                dark
                  ? "bg-[#252229] border-[#35313C]"
                  : "bg-[#F3ECE2] border-[#E4DAD0]"
              }`}
            >
              <span
                className={`w-5.5 h-5.5 rounded-full grid place-items-center shadow-sm transform transition-transform ${
                  dark
                    ? "translate-x-5 bg-[#FF5A36] text-white"
                    : "translate-x-0 bg-white text-amber-500"
                }`}
              >
                {dark ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
              </span>
            </button>

            <button
              type="button"
              onClick={() => goTab("resume")}
              className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 btn-coral"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Create ur Resume</span>
              <span className="sm:hidden">Resume</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-5">
        <Routes>
          <Route
            path="/opp/:id"
            element={
              <OpportunityDetailRoute
                opportunities={opportunities}
                currentUser={currentUser}
                savedIds={savedIds}
                appliedIds={appliedIds}
                dark={dark}
                onToggleSave={handleToggleSave}
                onOpenLink={handleOpenLink}
                onToggleApplied={handleToggleApplied}
                onShare={handleShare}
                onToggleArchive={handleToggleArchive}
                onDelete={handleDeleteOpportunity}
              />
            }
          />
          <Route
            path="*"
            element={
              <>
                {activeTab === "resume" && <ResumeBuilder dark={dark} onToast={showToast} />}

                {activeTab === "upload" && currentUser && (
                  <UploadStudio
                    user={currentUser}
                    selectedRole={selectedUploadRole}
                    opportunities={opportunities}
                    dark={dark}
                    onPublished={fetchOpportunities}
                    onToggleArchive={handleToggleArchive}
                    onDelete={handleDeleteOpportunity}
                    onToast={showToast}
                  />
                )}

                {activeTab === "stats" && currentUser && (
                  <StatsDashboard opportunities={opportunities} dark={dark} />
                )}

                {activeTab === "profile" && currentUser && (
                  <div
                    className={`rounded-2xl border p-6 space-y-4 ${
                      dark ? "surface-dark text-[#F6F1EA]" : "surface-light text-[#24201C]"
                    }`}
                  >
                    <h1 className="text-lg font-bold tracking-tight">Profile</h1>
                    <div className="space-y-0.5 text-sm">
                      <p className="font-bold">{currentUser.displayName || "User"}</p>
                      <p className={dark ? "text-[#9C94A2]" : "text-[#7A7065]"}>{currentUser.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await signOut(auth);
                        goTab("home");
                        showToast("Signed out.");
                      }}
                      className={`px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                        dark
                          ? "border-rose-500/35 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                          : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                      }`}
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>
                )}

                {isFeedTab && (
                  <div className="space-y-4">
                    {/* Horizontal Scrollable Quick Category Pill Bar */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                      <button
                        type="button"
                        onClick={() => handleQuickCategory("")}
                        className={`shrink-0 px-3.5 py-2 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 pill-spring ${
                          !appliedFilters.category
                            ? "bg-[#FF5A36] border-[#FF5A36] text-white shadow-sm"
                            : dark
                            ? "bg-[#1D1B20] border-[#2D2A32] text-[#CEC7BE] hover:border-[#4A4452]"
                            : "bg-white border-[#ECE6DC] text-[#574E45] hover:border-[#CFC4B5]"
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        All
                      </button>

                      {categoryOptions.map((cat) => {
                        const selected =
                          appliedFilters.category.toLowerCase() === cat.toLowerCase();
                        const style = getCategoryStyle(cat, dark);
                        const CatIcon = CATEGORY_ICONS[style.label] || Briefcase;
                        return (
                          <button
                            type="button"
                            key={cat}
                            onClick={() => handleQuickCategory(cat)}
                            className={`shrink-0 px-3.5 py-2 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 pill-spring ${
                              selected
                                ? "bg-[#FF5A36] border-[#FF5A36] text-white shadow-sm"
                                : style.cls
                            }`}
                          >
                            <CatIcon
                              className={`w-3.5 h-3.5 ${selected ? "text-white" : style.iconCls}`}
                            />
                            {cat}
                          </button>
                        );
                      })}
                    </div>

                    {/* Search + Filters */}
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search
                          className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                            dark ? "text-[#7B7482]" : "text-[#9C9286]"
                          }`}
                        />
                        <input
                          type="text"
                          placeholder="Search role, company, city, skill..."
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          className={`w-full pl-10 pr-9 py-2.5 rounded-2xl border text-sm outline-none transition-all ${
                            dark
                              ? "surface-dark text-[#F6F1EA] placeholder-[#7B7482] focus:border-[#FF5A36] focus:ring-2 focus:ring-[#FF5A36]/20"
                              : "surface-light text-[#24201C] placeholder-[#9C9286] focus:border-[#FF5A36] focus:ring-2 focus:ring-[#FF5A36]/20"
                          }`}
                        />
                        {search && (
                          <button
                            type="button"
                            onClick={() => setSearch("")}
                            aria-label="Clear search"
                            className={`p-1 rounded-lg absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors ${
                              dark ? "text-[#9C94A2] hover:bg-white/10" : "text-[#8A7F73] hover:bg-[#F3ECE2]"
                            }`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFiltersOpen((v) => !v);
                          setOpenDropdown("");
                        }}
                        className={`px-4 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition-all pill-spring ${
                          filtersOpen || activeFilterCount > 0
                            ? "btn-coral border-transparent"
                            : dark
                            ? "surface-dark text-[#E6DFD6] hover:border-[#4A4452]"
                            : "surface-light text-[#24201C] hover:border-[#CFC4B5]"
                        }`}
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        Filters
                        {activeFilterCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-white/25 text-white">
                            {activeFilterCount}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Removable Active Filter Chips */}
                    {activeFilterCount > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {Object.entries(appliedFilters)
                          .filter(([k, v]) => (k === "cgpa" ? v && v !== "Any" : Boolean(v)))
                          .map(([key, val]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                const resetVal = key === "cgpa" ? "Any" : "";
                                setAppliedFilters((prev) => ({ ...prev, [key]: resetVal }));
                                setStagedFilters((prev) => ({ ...prev, [key]: resetVal }));
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all pill-spring ${
                                dark
                                  ? "bg-[#FF5A36]/15 border-[#FF5A36]/35 text-[#FF9B85] hover:bg-[#FF5A36]/25"
                                  : "bg-[#FFF1EC] border-[#FFD3C6] text-[#C83D1D] hover:bg-[#FFE4DA]"
                              }`}
                            >
                              <span className="capitalize opacity-75">{key}:</span> {val}
                              <X className="w-3 h-3 ml-0.5" />
                            </button>
                          ))}
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedFilters(DEFAULT_FILTERS);
                            setStagedFilters(DEFAULT_FILTERS);
                          }}
                          className={`text-[11px] font-bold px-2 py-1 rounded-full transition-colors ${
                            dark ? "text-[#9C94A2] hover:text-rose-400" : "text-[#7A7065] hover:text-rose-600"
                          }`}
                        >
                          Clear all
                        </button>
                      </div>
                    )}

                    {/* Collapsible Heading-Box Filters Panel */}
                    {filtersOpen && (
                      <div
                        className={`rounded-2xl border p-4 space-y-3 modal-pop ${
                          dark ? "surface-dark" : "surface-light"
                        }`}
                      >
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {filterBoxes.map((box) => {
                            const isExpanded = openFilterBox === box.key;
                            const val = stagedFilters[box.key];
                            const hasVal = box.key === "cgpa" ? val && val !== "Any" : Boolean(val);

                            return (
                              <div
                                key={box.key}
                                className={`rounded-xl border transition-colors ${
                                  isExpanded ? "col-span-2 sm:col-span-3" : ""
                                } ${
                                  isExpanded
                                    ? dark
                                      ? "border-[#FF5A36]/60 bg-[#252229]"
                                      : "border-[#FF5A36]/60 bg-[#FFF5F1]"
                                    : dark
                                    ? "border-[#2D2A32] bg-[#141316]/60"
                                    : "border-[#ECE6DC] bg-[#FAF6F0]/70"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setOpenFilterBox(isExpanded ? "" : box.key)}
                                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold truncate">{box.label}</p>
                                    {hasVal && (
                                      <p className="text-[11px] font-semibold truncate tabular-nums text-[#FF5A36]">
                                        {val}
                                      </p>
                                    )}
                                  </div>
                                  {isExpanded ? (
                                    <ChevronUp className="w-4 h-4 shrink-0 text-[#FF5A36]" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4 text-[#9C9286] shrink-0" />
                                  )}
                                </button>

                                {isExpanded && (
                                  <div className="px-3.5 pb-3.5 pt-1 flex flex-wrap gap-1.5">
                                    {box.options.map((opt) => {
                                      const selected = stagedFilters[box.key] === opt;
                                      return (
                                        <button
                                          type="button"
                                          key={opt}
                                          onClick={() =>
                                            setStagedFilters((prev) => ({
                                              ...prev,
                                              [box.key]: selected && box.key !== "cgpa" ? "" : opt
                                            }))
                                          }
                                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all pill-spring tabular-nums ${
                                            selected
                                              ? "bg-[#FF5A36] border-[#FF5A36] text-white"
                                              : dark
                                              ? "bg-[#141316] text-[#E6DFD6] border-[#35313C] hover:border-[#FF5A36]/50"
                                              : "bg-white text-[#4A423A] border-[#E6DFD4] hover:border-[#FF5A36]/50"
                                          }`}
                                        >
                                          {opt}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setStagedFilters(DEFAULT_FILTERS);
                              setAppliedFilters(DEFAULT_FILTERS);
                              setOpenFilterBox("");
                            }}
                            className={`text-xs font-bold px-2 transition-colors ${
                              dark ? "text-[#9C94A2] hover:text-rose-400" : "text-[#7A7065] hover:text-rose-600"
                            }`}
                          >
                            Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedFilters(stagedFilters);
                              setFiltersOpen(false);
                              setOpenFilterBox("");
                            }}
                            className="px-5 py-2 rounded-xl text-xs font-bold tabular-nums btn-coral"
                          >
                            Apply Filters{publishedOpps.length > 0 ? ` (${stagedMatchCount})` : ""}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Same-Row Suggested By & Priority */}
                    <div className="relative z-20 grid grid-cols-2 gap-2">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setOpenDropdown(openDropdown === "suggested" ? "" : "suggested")}
                          className={`w-full px-3.5 py-2.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-1 transition-colors ${
                            openDropdown === "suggested"
                              ? dark
                                ? "surface-dark border-[#FF5A36]"
                                : "surface-light border-[#FF5A36]"
                              : dark
                              ? "surface-dark text-[#E6DFD6] hover:border-[#4A4452]"
                              : "surface-light text-[#4A423A] hover:border-[#CFC4B5]"
                          }`}
                        >
                          <span className="truncate">
                            By: {SUGGESTED_OPTIONS.find((s) => s.id === suggestedBy)?.label}
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#9C9286]" />
                        </button>
                        {openDropdown === "suggested" && (
                          <div
                            className={`absolute left-0 right-0 mt-1.5 rounded-2xl border p-1.5 shadow-xl z-30 modal-pop ${
                              dark ? "surface-dark" : "surface-light"
                            }`}
                          >
                            {SUGGESTED_OPTIONS.map((opt) => (
                              <button
                                type="button"
                                key={opt.id}
                                onClick={() => {
                                  setSuggestedBy(opt.id);
                                  setOpenDropdown("");
                                }}
                                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                                  suggestedBy === opt.id
                                    ? "bg-[#FF5A36] text-white"
                                    : dark
                                    ? "text-[#E6DFD6] hover:bg-[#2A2630]"
                                    : "text-[#4A423A] hover:bg-[#FAF6F0]"
                                }`}
                              >
                                Suggested by {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setOpenDropdown(openDropdown === "priority" ? "" : "priority")}
                          className={`w-full px-3.5 py-2.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-1 transition-colors ${
                            openDropdown === "priority"
                              ? dark
                                ? "surface-dark border-[#FF5A36]"
                                : "surface-light border-[#FF5A36]"
                              : dark
                              ? "surface-dark text-[#E6DFD6] hover:border-[#4A4452]"
                              : "surface-light text-[#4A423A] hover:border-[#CFC4B5]"
                          }`}
                        >
                          <span className="truncate">
                            {PRIORITY_OPTIONS.find((p) => p.id === priority)?.label}
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#9C9286]" />
                        </button>
                        {openDropdown === "priority" && (
                          <div
                            className={`absolute left-0 right-0 mt-1.5 rounded-2xl border p-1.5 shadow-xl z-30 modal-pop ${
                              dark ? "surface-dark" : "surface-light"
                            }`}
                          >
                            {PRIORITY_OPTIONS.map((opt) => (
                              <button
                                type="button"
                                key={opt.id}
                                onClick={() => {
                                  setPriority(opt.id);
                                  setOpenDropdown("");
                                }}
                                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                                  priority === opt.id
                                    ? "bg-[#FF5A36] text-white"
                                    : dark
                                    ? "text-[#E6DFD6] hover:bg-[#2A2630]"
                                    : "text-[#4A423A] hover:bg-[#FAF6F0]"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Opportunity List */}
                    {loadingOpps ? (
                      <div className="space-y-4">
                        {[1, 2, 3].map((n) => (
                          <div
                            key={n}
                            className={`h-48 rounded-2xl border animate-pulse ${
                              dark ? "surface-dark" : "surface-light"
                            }`}
                          />
                        ))}
                      </div>
                    ) : visibleOpps.length === 0 ? (
                      <div
                        className={`rounded-2xl border p-10 text-center text-sm space-y-2 ${
                          dark ? "surface-dark text-[#9C94A2]" : "surface-light text-[#7A7065]"
                        }`}
                      >
                        <p className="font-semibold">No opportunities match your filters.</p>
                        {activeFilterCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedFilters(DEFAULT_FILTERS);
                              setStagedFilters(DEFAULT_FILTERS);
                            }}
                            className="text-xs font-bold text-[#FF5A36] hover:underline"
                          >
                            Clear all filters
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4 pt-1">
                        {visibleOpps.map((opp) => (
                          <OpportunityCard
                            key={opp.id}
                            opp={opp}
                            currentUser={currentUser}
                            isSaved={savedIds.includes(opp.id)}
                            isApplied={appliedIds.includes(opp.id)}
                            dark={dark}
                            onToggleSave={handleToggleSave}
                            onOpenLink={handleOpenLink}
                            onToggleApplied={handleToggleApplied}
                            onShare={handleShare}
                            onToggleArchive={handleToggleArchive}
                            onDelete={handleDeleteOpportunity}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            }
          />
        </Routes>
      </main>

      {/* Left Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-[#141316]/55 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside
            className={`relative z-10 w-72 max-w-[82vw] h-full flex flex-col justify-between p-5 border-r shadow-2xl ${
              dark
                ? "bg-[#1D1B20] border-[#2D2A32] text-[#F6F1EA]"
                : "bg-[#FFFBF5] border-[#ECE6DC] text-[#24201C]"
            }`}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-[#FF5A36] border-b-2 border-[#CF3D1D] text-white grid place-items-center text-[11px] font-extrabold">
                    CF
                  </span>
                  <span className="font-extrabold text-[15px] tracking-tight">CampusFlow</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className={`p-1.5 rounded-xl transition-colors ${
                    dark ? "text-[#9C94A2] hover:bg-white/[0.08] hover:text-white" : "text-[#7A7065] hover:bg-[#F3ECE2] hover:text-[#24201C]"
                  }`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1">
                {[
                  { id: "home", label: "Home", icon: Home },
                  { id: "saved", label: "Saved", icon: Bookmark },
                  { id: "not_applied", label: "Not Applied", icon: Clock },
                  { id: "applied", label: "Applied", icon: CheckCircle2 },
                  { id: "resume", label: "Create ur Resume", icon: FileText }
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => goTab(id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all pill-spring ${
                      activeTab === id
                        ? "bg-[#FF5A36] text-white shadow-sm"
                        : dark
                        ? "text-[#CEC7BE] hover:bg-[#2A2630]"
                        : "text-[#4A423A] hover:bg-[#F3ECE2]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}

                {!currentUser && (studentName || studentRegNo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setPendingApplyOpp(null);
                      setNameModalOpen(true);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      dark ? "text-[#CEC7BE] hover:bg-[#2A2630]" : "text-[#4A423A] hover:bg-[#F3ECE2]"
                    }`}
                  >
                    <User className="w-4 h-4 text-[#FF5A36]" />
                    <span className="truncate">
                      {studentName || "Student"}
                      {studentRegNo ? ` (${studentRegNo})` : ""}
                    </span>
                  </button>
                )}

                {currentUser && (
                  <>
                    <div className={`my-2 border-t ${dark ? "border-[#2D2A32]" : "border-[#ECE6DC]"}`} />
                    <button
                      type="button"
                      onClick={() => goTab("stats")}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                        activeTab === "stats"
                          ? "bg-emerald-600 text-white"
                          : dark
                          ? "text-emerald-300 hover:bg-[#2A2630]"
                          : "text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      <BarChart3 className="w-4 h-4" />
                      Data Statistics & Excel
                    </button>
                    <button
                      type="button"
                      onClick={() => goTab("profile")}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                        activeTab === "profile"
                          ? "bg-[#FF5A36] text-white"
                          : dark
                          ? "text-[#CEC7BE] hover:bg-[#2A2630]"
                          : "text-[#4A423A] hover:bg-[#F3ECE2]"
                      }`}
                    >
                      <User className="w-4 h-4" />
                      Profile
                    </button>
                  </>
                )}
              </nav>
            </div>

            <div className={`space-y-2.5 pt-4 border-t ${dark ? "border-[#2D2A32]" : "border-[#ECE6DC]"}`}>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setRoleModalOpen(true);
                }}
                className="w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 btn-coral"
              >
                <Upload className="w-4 h-4" />
                Upload Opportunity
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Upload Role Selector Modal */}
      {roleModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#141316]/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl space-y-3 modal-pop ${
              dark ? "surface-dark text-[#F6F1EA]" : "surface-light text-[#24201C]"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base tracking-tight">Upload Opportunity As</h3>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className={`p-1.5 rounded-xl transition-colors ${
                  dark ? "text-[#9C94A2] hover:bg-white/[0.08] hover:text-white" : "text-[#7A7065] hover:bg-[#F3ECE2] hover:text-[#24201C]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {UPLOAD_ROLES.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => handleSelectUploadRole(r)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all pill-spring ${
                    dark
                      ? "border-[#2D2A32] bg-[#141316]/60 hover:border-[#FF5A36]/60 hover:bg-[#252229]"
                      : "border-[#ECE6DC] bg-[#FAF6F0]/70 hover:border-[#FF5A36] hover:bg-[#FFF5F1]"
                  }`}
                >
                  <p className="font-bold text-sm">{r.label}</p>
                  <p className={`text-xs mt-0.5 ${dark ? "text-[#9C94A2]" : "text-[#7A7065]"}`}>{r.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Conditional Mobile Bottom Navigation */}
      <nav
        className={`fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-xl md:hidden ${
          dark ? "bg-[#141316]/90 border-[#2D2A32]" : "bg-[#FFFBF5]/90 border-[#ECE6DC]"
        }`}
      >
        <div className={`grid h-16 ${currentUser ? "grid-cols-5" : "grid-cols-4"}`}>
          {[
            { id: "home", label: "Home", icon: Home },
            { id: "saved", label: "Saved", icon: Bookmark },
            { id: "not_applied", label: "Pending", icon: Clock },
            { id: "applied", label: "Applied", icon: CheckCircle2 },
            ...(currentUser ? [{ id: "profile", label: "Profile", icon: User }] : [])
          ].map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              onClick={() => goTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
                activeTab === id
                  ? "text-[#FF5A36]"
                  : dark
                  ? "text-[#8C8392]"
                  : "text-[#9C9286]"
              }`}
            >
              <Icon className="w-5 h-5" />
              {label}
            </button>
          ))}
        </div>
      </nav>

      {/* Modals */}
      {authModalOpen && (
        <AuthModal
          pendingRole={selectedUploadRole}
          dark={dark}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => {
            setAuthModalOpen(false);
            if (pendingAction === "upload") {
              setPendingAction(null);
              setActiveTab("upload");
              navigate("/");
            }
          }}
        />
      )}

      {nameModalOpen && (
        <NamePromptModal
          initialName={currentUser?.displayName || studentName}
          initialRegNo={studentRegNo}
          oppTitle={pendingApplyOpp ? `${pendingApplyOpp.title} — ${pendingApplyOpp.company}` : ""}
          mode={pendingApplyOpp ? "apply" : "edit"}
          dark={dark}
          onSave={handleSaveStudentDetails}
          onClose={() => {
            setNameModalOpen(false);
            setPendingApplyOpp(null);
          }}
        />
      )}

      {viewerOpp && (
        <InSiteViewerModal
          opp={viewerOpp}
          isApplied={appliedIds.includes(viewerOpp.id)}
          dark={dark}
          onToggleApplied={handleToggleApplied}
          onClose={() => setViewerOpp(null)}
        />
      )}

      {toast && (
        <div
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-xs font-bold shadow-xl border ${
            dark
              ? "bg-[#FAF6F0] text-[#141316] border-white"
              : "bg-[#24201C] text-[#FFFBF5] border-[#3F3730]"
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function OpportunityDetailRoute({
  opportunities,
  currentUser,
  savedIds,
  appliedIds,
  dark,
  onToggleSave,
  onOpenLink,
  onToggleApplied,
  onShare,
  onToggleArchive,
  onDelete
}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [opp, setOpp] = useState(() => opportunities.find((o) => o.id === id) || null);
  const [loading, setLoading] = useState(!opp);

  useEffect(() => {
    const found = opportunities.find((o) => o.id === id);
    if (found) {
      setOpp(found);
      setLoading(false);
      return;
    }
    if (!db) return;
    getDoc(doc(db, "opportunities", id))
      .then((snap) => {
        if (snap.exists()) setOpp({ id: snap.id, ...snap.data() });
      })
      .finally(() => setLoading(false));
  }, [id, opportunities]);

  if (loading) {
    return (
      <div
        className={`h-64 rounded-2xl border animate-pulse ${
          dark ? "surface-dark" : "surface-light"
        }`}
      />
    );
  }

  if (!opp) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="font-bold">Opportunity not found.</p>
        <Link
          to="/"
          className="text-sm font-bold inline-flex items-center gap-1 text-[#FF5A36]"
        >
          ← Back to Home
        </Link>
      </div>
    );
  }

  const isSaved = savedIds.includes(opp.id);
  const isApplied = appliedIds.includes(opp.id);
  const isOwner = Boolean(currentUser?.uid && opp.createdBy && currentUser.uid === opp.createdBy);
  const isArchived = opp.status === "archived";
  const deadlineStatus = getDeadlineStatus(opp.deadline);
  const catStyle = getCategoryStyle(opp.category, dark);
  const CatIcon = CATEGORY_ICONS[catStyle.label] || Briefcase;
  const cities = parseLocations(opp.location);
  const displayCities = cities.length > 0 ? cities : opp.type === "Online" ? ["Remote"] : [];

  const deadlineColor =
    deadlineStatus === "expired"
      ? dark
        ? "text-rose-400"
        : "text-rose-600"
      : deadlineStatus === "closing_soon"
      ? dark
        ? "text-amber-300"
        : "text-amber-700"
      : dark
      ? "text-[#F6F1EA]"
      : "text-[#24201C]";

  return (
    <div className="space-y-4">
      <Link
        to="/"
        className={`inline-flex items-center gap-1.5 text-sm font-bold transition-colors ${
          dark ? "text-[#FF9B85] hover:text-white" : "text-[#E84825] hover:text-[#C83D1D]"
        }`}
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>

      <div
        className={`rounded-2xl border p-6 space-y-5 ${
          dark ? "surface-dark text-[#F6F1EA]" : "surface-light text-[#24201C]"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${catStyle.cls}`}
              >
                <CatIcon className={`w-3 h-3 ${catStyle.iconCls}`} />
                {catStyle.label}
              </span>
              <p
                className={`text-[11px] font-bold uppercase tracking-[0.06em] ml-0.5 ${
                  dark ? "text-[#B5AEA6]" : "text-[#7A7065]"
                }`}
              >
                {opp.company}
              </p>
              {isArchived && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    dark
                      ? "bg-zinc-800 border-zinc-700 text-zinc-400"
                      : "bg-stone-100 border-stone-200 text-stone-600"
                  }`}
                >
                  Archived
                </span>
              )}
              {!isArchived && deadlineStatus === "expired" && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    dark
                      ? "bg-rose-500/15 border-rose-400/30 text-rose-300"
                      : "bg-rose-50 border-rose-200 text-rose-700"
                  }`}
                >
                  Expired
                </span>
              )}
              {!isArchived && deadlineStatus === "closing_soon" && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    dark
                      ? "bg-amber-500/15 border-amber-400/30 text-amber-300"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  Closing Soon
                </span>
              )}
              {!isArchived && deadlineStatus === "open" && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    dark
                      ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                  }`}
                >
                  Open
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold tracking-tight mt-1.5">{opp.title}</h1>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onToggleSave(opp.id)}
              aria-label={isSaved ? "Unsave" : "Save"}
              className={`p-2 rounded-xl border transition-colors ${
                isSaved
                  ? "bg-[#FF5A36] border-[#FF5A36] text-white"
                  : dark
                  ? "border-[#2D2A32] text-[#A9A0AE] hover:text-white"
                  : "border-[#ECE6DC] text-[#7A7065] hover:text-[#FF5A36]"
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? "currentColor" : "none"} />
            </button>
            <button
              type="button"
              onClick={() => onShare(opp)}
              aria-label="Share"
              className={`p-2 rounded-xl border transition-colors ${
                dark
                  ? "border-[#2D2A32] text-[#A9A0AE] hover:text-white"
                  : "border-[#ECE6DC] text-[#7A7065] hover:text-[#FF5A36]"
              }`}
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          className={`grid grid-cols-2 sm:grid-cols-4 gap-3.5 p-4 rounded-xl border text-xs ${
            dark
              ? "bg-[#141316]/60 border-[#2D2A32]"
              : "bg-[#FAF6F0] border-[#ECE6DC]"
          }`}
        >
          <div>
            <p className={dark ? "text-[#9C94A2]" : "text-[#7A7065]"}>Stipend / Prize</p>
            <p className="font-bold tabular-nums mt-0.5">{opp.stipend || "Not specified"}</p>
          </div>
          <div>
            <p className={dark ? "text-[#9C94A2]" : "text-[#7A7065]"}>Type</p>
            <p className="font-bold mt-0.5">{opp.type || "Not specified"}</p>
          </div>
          <div>
            <p className={dark ? "text-[#9C94A2]" : "text-[#7A7065]"}>Deadline</p>
            <p className={`font-bold tabular-nums mt-0.5 ${deadlineColor}`}>
              {formatDateShort(opp.deadline)}
            </p>
          </div>
          <div>
            <p className={dark ? "text-[#9C94A2]" : "text-[#7A7065]"}>Duration</p>
            <p className="font-bold mt-0.5">{opp.duration || "Not specified"}</p>
          </div>
          <div className="col-span-2">
            <p className={dark ? "text-[#9C94A2]" : "text-[#7A7065]"}>Location(s)</p>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              {displayCities.length > 0 ? (
                displayCities.map((city) => (
                  <span
                    key={city}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold border ${
                      dark
                        ? "bg-[#252229] border-[#35313C] text-[#E6DFD6]"
                        : "bg-white border-[#E6DFD4] text-[#4A423A]"
                    }`}
                  >
                    <MapPin className="w-3 h-3 text-[#FF5A36]" />
                    {city}
                  </span>
                ))
              ) : (
                <span className="font-bold">Not specified</span>
              )}
            </div>
          </div>
          <div>
            <p className={dark ? "text-[#9C94A2]" : "text-[#7A7065]"}>Min CGPA</p>
            <p className="font-bold tabular-nums mt-0.5">{opp.minCgpa || "Any"}</p>
          </div>
          <div>
            <p className={dark ? "text-[#9C94A2]" : "text-[#7A7065]"}>Departments</p>
            <p className="font-bold mt-0.5">{(opp.departments || []).join(", ") || "All"}</p>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <h2 className="font-bold mb-1">Description</h2>
            <p className={`whitespace-pre-line leading-relaxed ${dark ? "text-[#CEC7BE]" : "text-[#574E45]"}`}>
              {opp.description || "Not specified"}
            </p>
          </div>
          {opp.skills?.length > 0 && (
            <div>
              <h2 className="font-bold mb-1.5">Skills</h2>
              <div className="flex flex-wrap gap-1.5">
                {opp.skills.map((s) => (
                  <span
                    key={s}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                      dark
                        ? "bg-[#252229] border-[#35313C] text-[#E6DFD6]"
                        : "bg-[#FAF6F0] border-[#E6DFD4] text-[#4A423A]"
                    }`}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => onOpenLink(opp)}
            disabled={!opp.applyUrl}
            className="flex-1 min-w-[160px] py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40 btn-coral"
          >
            Open & View <ExternalLink className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onToggleApplied(opp)}
            className={`flex-1 min-w-[165px] sm:flex-none px-5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 ${
              isApplied
                ? "btn-emerald"
                : dark
                ? "btn-apply-invite-dark"
                : "btn-apply-invite-light"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isApplied ? "Applied ✓" : "Mark as Applied"}
          </button>
        </div>

        {isOwner && (
          <div
            className={`pt-4 border-t flex flex-wrap items-center justify-between gap-2 ${
              dark ? "border-[#2D2A32]" : "border-[#ECE6DC]"
            }`}
          >
            <span className={`text-xs font-semibold ${dark ? "text-[#9C94A2]" : "text-[#8A7F73]"}`}>
              Manage your upload
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleArchive(opp)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  dark
                    ? "border-[#35313C] bg-[#252229] text-[#E6DFD6] hover:bg-[#312D37]"
                    : "border-[#E6DFD4] bg-[#FAF6F0] text-[#4A423A] hover:bg-[#EFE7DC]"
                }`}
              >
                {isArchived ? (
                  <>
                    <ArchiveRestore className="w-3.5 h-3.5" />
                    Unarchive
                  </>
                ) : (
                  <>
                    <Archive className="w-3.5 h-3.5" />
                    Archive
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const deleted = await onDelete(opp);
                  if (deleted) navigate("/");
                }}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  dark
                    ? "border-rose-500/35 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                    : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
