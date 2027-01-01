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
  Trash2
} from "lucide-react";
import { auth, db, isFirebaseConfigured } from "./lib/firebase";
import {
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

export default function App() {
  const navigate = useNavigate();

  // Theme (Light default)
  const [dark, setDark] = useState(() => safeRead("cf_dark_mode", false));
  useEffect(() => {
    safeWrite("cf_dark_mode", dark);
    document.body.style.backgroundColor = dark ? "#09090B" : "#F6F6F4";
    document.body.style.color = dark ? "#F4F4F5" : "#18181B";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#09090B" : "#F6F6F4");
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
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F6F4] text-[#18181B]">
        <div className="max-w-md w-full surface-light border rounded-xl p-6 space-y-3">
          <h1 className="text-lg font-semibold tracking-tight">CampusFlow Setup Required</h1>
          <p className="text-sm text-zinc-600">
            Copy <code className="bg-zinc-100 border border-[#E4E4E7] px-1.5 py-0.5 rounded text-xs">.env.example</code> to{" "}
            <code className="bg-zinc-100 border border-[#E4E4E7] px-1.5 py-0.5 rounded text-xs">.env</code> and add your Firebase keys, then restart.
          </p>
        </div>
      </div>
    );
  }

  const publishedOpps = useMemo(
    () => opportunities.filter((o) => o.status === "published"),
    [opportunities]
  );

  const locationOptions = useMemo(() => {
    const set = new Set(DEFAULT_LOCATIONS);
    publishedOpps.forEach((o) => o.location && set.add(o.location));
    return Array.from(set);
  }, [publishedOpps]);

  const matchesFilters = (opp, f) => {
    if (f.domain && opp.domain !== f.domain) return false;
    if (f.type && opp.type !== f.type) return false;
    if (f.location) {
      const target = f.location.toLowerCase();
      if (target.includes("online") && opp.type !== "Online") return false;
      if (!target.includes("online") && !(opp.location || "").toLowerCase().includes(target)) return false;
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
        [o.company, o.title, o.domain, o.location, ...(o.skills || [])]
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

  const executeToggleApplied = async (opp, resolvedName) => {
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
    } catch {
      showToast("Could not update status.");
    }
  };

  const handleToggleApplied = (opp) => {
    const knownName = currentUser?.displayName || studentName;
    if (appliedIds.includes(opp.id)) {
      executeToggleApplied(opp, knownName || "Student");
      return;
    }
    if (!knownName) {
      setPendingApplyOpp(opp);
      setNameModalOpen(true);
      return;
    }
    executeToggleApplied(opp, knownName);
  };

  const handleSaveName = (name) => {
    setStudentName(name);
    safeWrite("cf_student_name", name);
    setNameModalOpen(false);
    if (pendingApplyOpp) {
      const target = pendingApplyOpp;
      setPendingApplyOpp(null);
      executeToggleApplied(target, name);
    } else {
      showToast("Name updated.");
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
        dark ? "bg-[#09090B] text-zinc-100" : "bg-[#F6F6F4] text-[#18181B]"
      }`}
    >
      {/* Frosted Sticky Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl transition-colors ${
          dark
            ? "bg-[#09090B]/80 border-white/[0.08]"
            : "bg-[#F6F6F4]/80 border-[#E4E4E7]"
        }`}
      >
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className={`p-2 rounded-lg transition-colors ${
                dark ? "text-zinc-300 hover:bg-white/[0.07]" : "text-zinc-700 hover:bg-black/[0.05]"
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => goTab("home")}
              className="flex items-center gap-2.5 font-semibold text-[15px] tracking-[-0.02em]"
            >
              <span
                className={`w-7 h-7 rounded-lg grid place-items-center text-[11px] font-bold tracking-tight ${
                  dark
                    ? "bg-[#F4F4F5] text-[#09090B] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
                    : "bg-[#18181B] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                }`}
              >
                CF
              </span>
              <span className={dark ? "text-zinc-50" : "text-[#18181B]"}>
                CampusFlow
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Dark Mode Toggle (Light default) */}
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label="Toggle dark mode"
              className={`relative w-12 h-7 rounded-full p-0.5 transition-colors border ${
                dark
                  ? "bg-[#111113] border-white/[0.14]"
                  : "bg-zinc-200/80 border-[#E4E4E7]"
              }`}
            >
              <span
                className={`w-5.5 h-5.5 rounded-full grid place-items-center shadow-sm transform transition-transform ${
                  dark
                    ? "translate-x-5 bg-[#F4F4F5] text-[#09090B]"
                    : "translate-x-0 bg-white text-[#18181B]"
                }`}
              >
                {dark ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
              </span>
            </button>

            <button
              type="button"
              onClick={() => goTab("resume")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
                dark ? "btn-obsidian-dark" : "btn-obsidian-light"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Create ur Resume</span>
              <span className="sm:hidden">Resume</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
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
                    className={`rounded-xl border p-6 space-y-4 ${
                      dark ? "surface-dark text-zinc-100" : "surface-light text-[#18181B]"
                    }`}
                  >
                    <h1 className="text-lg font-semibold tracking-tight">Profile</h1>
                    <div className="space-y-0.5 text-sm">
                      <p className="font-semibold">{currentUser.displayName || "User"}</p>
                      <p className={dark ? "text-zinc-400" : "text-zinc-500"}>{currentUser.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await signOut(auth);
                        goTab("home");
                        showToast("Signed out.");
                      }}
                      className={`px-4 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                        dark
                          ? "border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                          : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                      }`}
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>
                )}

                {isFeedTab && (
                  <div className="space-y-4">
                    {/* Search + Filters */}
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search
                          className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                            dark ? "text-zinc-500" : "text-zinc-400"
                          }`}
                        />
                        <input
                          type="text"
                          placeholder="Search role, company, skill..."
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors ${
                            dark
                              ? "surface-dark text-zinc-100 placeholder-zinc-500 focus:border-zinc-400"
                              : "surface-light text-[#18181B] placeholder-zinc-400 focus:border-[#18181B]"
                          }`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFiltersOpen((v) => !v);
                          setOpenDropdown("");
                        }}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                          filtersOpen || activeFilterCount > 0
                            ? dark
                              ? "btn-obsidian-dark border-transparent"
                              : "btn-obsidian-light border-transparent"
                            : dark
                            ? "surface-dark text-zinc-200 hover:border-white/[0.18]"
                            : "surface-light text-[#18181B] hover:border-zinc-300"
                        }`}
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        Filters
                        {activeFilterCount > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold tabular-nums ${
                              dark ? "bg-black/15 text-[#09090B]" : "bg-white/20 text-white"
                            }`}
                          >
                            {activeFilterCount}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Collapsible Heading-Box Filters Panel */}
                    {filtersOpen && (
                      <div
                        className={`rounded-xl border p-4 space-y-3 ${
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
                                className={`rounded-lg border transition-colors ${
                                  isExpanded ? "col-span-2 sm:col-span-3" : ""
                                } ${
                                  isExpanded
                                    ? dark
                                      ? "border-white/[0.22] bg-white/[0.04]"
                                      : "border-[#18181B] bg-[#F6F6F4]/80"
                                    : dark
                                    ? "border-white/[0.08] bg-white/[0.02]"
                                    : "border-[#E4E4E7] bg-[#F6F6F4]/50"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setOpenFilterBox(isExpanded ? "" : box.key)}
                                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold truncate">{box.label}</p>
                                    {hasVal && (
                                      <p
                                        className={`text-[11px] font-medium truncate tabular-nums ${
                                          dark ? "text-zinc-300" : "text-zinc-600"
                                        }`}
                                      >
                                        {val}
                                      </p>
                                    )}
                                  </div>
                                  {isExpanded ? (
                                    <ChevronUp className={`w-4 h-4 shrink-0 ${dark ? "text-zinc-200" : "text-[#18181B]"}`} />
                                  ) : (
                                    <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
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
                                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors tabular-nums ${
                                            selected
                                              ? dark
                                                ? "bg-[#F4F4F5] border-[#F4F4F5] text-[#09090B]"
                                                : "bg-[#18181B] border-[#18181B] text-white"
                                              : dark
                                              ? "bg-[#09090B] text-zinc-300 border-white/[0.1] hover:border-white/[0.2]"
                                              : "bg-white text-zinc-700 border-[#E4E4E7] hover:border-zinc-300"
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
                            className={`text-xs font-medium px-2 transition-colors ${
                              dark ? "text-zinc-400 hover:text-rose-400" : "text-zinc-500 hover:text-rose-600"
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
                            className={`px-4 py-2 rounded-lg text-xs font-medium tabular-nums ${
                              dark ? "btn-obsidian-dark" : "btn-obsidian-light"
                            }`}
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
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-1 transition-colors ${
                            openDropdown === "suggested"
                              ? dark
                                ? "surface-dark border-white/[0.25]"
                                : "surface-light border-[#18181B]"
                              : dark
                              ? "surface-dark text-zinc-200 hover:border-white/[0.16]"
                              : "surface-light text-zinc-700 hover:border-zinc-300"
                          }`}
                        >
                          <span className="truncate">
                            By: {SUGGESTED_OPTIONS.find((s) => s.id === suggestedBy)?.label}
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
                        </button>
                        {openDropdown === "suggested" && (
                          <div
                            className={`absolute left-0 right-0 mt-1.5 rounded-xl border p-1 shadow-xl z-30 ${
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
                                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                                  suggestedBy === opt.id
                                    ? dark
                                      ? "bg-[#F4F4F5] text-[#09090B]"
                                      : "bg-[#18181B] text-white"
                                    : dark
                                    ? "text-zinc-200 hover:bg-white/[0.06]"
                                    : "text-zinc-700 hover:bg-[#F6F6F4]"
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
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-1 transition-colors ${
                            openDropdown === "priority"
                              ? dark
                                ? "surface-dark border-white/[0.25]"
                                : "surface-light border-[#18181B]"
                              : dark
                              ? "surface-dark text-zinc-200 hover:border-white/[0.16]"
                              : "surface-light text-zinc-700 hover:border-zinc-300"
                          }`}
                        >
                          <span className="truncate">
                            {PRIORITY_OPTIONS.find((p) => p.id === priority)?.label}
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
                        </button>
                        {openDropdown === "priority" && (
                          <div
                            className={`absolute left-0 right-0 mt-1.5 rounded-xl border p-1 shadow-xl z-30 ${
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
                                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                                  priority === opt.id
                                    ? dark
                                      ? "bg-[#F4F4F5] text-[#09090B]"
                                      : "bg-[#18181B] text-white"
                                    : dark
                                    ? "text-zinc-200 hover:bg-white/[0.06]"
                                    : "text-zinc-700 hover:bg-[#F6F6F4]"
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
                      <div className="space-y-3.5">
                        {[1, 2, 3].map((n) => (
                          <div
                            key={n}
                            className={`h-44 rounded-xl border animate-pulse ${
                              dark ? "surface-dark" : "surface-light"
                            }`}
                          />
                        ))}
                      </div>
                    ) : visibleOpps.length === 0 ? (
                      <div
                        className={`rounded-xl border p-10 text-center text-sm ${
                          dark ? "surface-dark text-zinc-400" : "surface-light text-zinc-500"
                        }`}
                      >
                        No opportunities found.
                      </div>
                    ) : (
                      <div className="space-y-3.5 pt-1">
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
          <div className="fixed inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside
            className={`relative z-10 w-72 max-w-[82vw] h-full flex flex-col justify-between p-5 border-r shadow-2xl ${
              dark
                ? "bg-[#111113] border-white/[0.08] text-zinc-100"
                : "bg-white border-[#E4E4E7] text-[#18181B]"
            }`}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-7 h-7 rounded-lg grid place-items-center text-[11px] font-bold ${
                      dark ? "bg-[#F4F4F5] text-[#09090B]" : "bg-[#18181B] text-white"
                    }`}
                  >
                    CF
                  </span>
                  <span className="font-semibold text-[15px] tracking-tight">CampusFlow</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className={`p-1.5 rounded-lg transition-colors ${
                    dark ? "text-zinc-400 hover:bg-white/[0.07] hover:text-white" : "text-zinc-500 hover:bg-zinc-100 hover:text-[#18181B]"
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
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      activeTab === id
                        ? dark
                          ? "bg-[#F4F4F5] text-[#09090B]"
                          : "bg-[#18181B] text-white"
                        : dark
                        ? "text-zinc-300 hover:bg-white/[0.06]"
                        : "text-zinc-700 hover:bg-[#F6F6F4]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}

                {!currentUser && studentName && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setPendingApplyOpp(null);
                      setNameModalOpen(true);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      dark ? "text-zinc-300 hover:bg-white/[0.06]" : "text-zinc-700 hover:bg-[#F6F6F4]"
                    }`}
                  >
                    <User className="w-4 h-4" />
                    Name: {studentName}
                  </button>
                )}

                {currentUser && (
                  <>
                    <div className={`my-2 border-t ${dark ? "border-white/[0.08]" : "border-[#E4E4E7]"}`} />
                    <button
                      type="button"
                      onClick={() => goTab("stats")}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === "stats"
                          ? dark
                            ? "bg-[#F4F4F5] text-[#09090B]"
                            : "bg-[#18181B] text-white"
                          : dark
                          ? "text-zinc-300 hover:bg-white/[0.06]"
                          : "text-zinc-700 hover:bg-[#F6F6F4]"
                      }`}
                    >
                      <BarChart3 className="w-4 h-4" />
                      Data Statistics & Excel
                    </button>
                    <button
                      type="button"
                      onClick={() => goTab("profile")}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === "profile"
                          ? dark
                            ? "bg-[#F4F4F5] text-[#09090B]"
                            : "bg-[#18181B] text-white"
                          : dark
                          ? "text-zinc-300 hover:bg-white/[0.06]"
                          : "text-zinc-700 hover:bg-[#F6F6F4]"
                      }`}
                    >
                      <User className="w-4 h-4" />
                      Profile
                    </button>
                  </>
                )}
              </nav>
            </div>

            <div className={`space-y-2.5 pt-4 border-t ${dark ? "border-white/[0.08]" : "border-[#E4E4E7]"}`}>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setRoleModalOpen(true);
                }}
                className={`w-full py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 ${
                  dark ? "btn-obsidian-dark" : "btn-obsidian-light"
                }`}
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full max-w-sm rounded-xl border p-5 shadow-2xl space-y-3 ${
              dark ? "surface-dark text-zinc-100" : "surface-light text-[#18181B]"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base tracking-tight">Upload Opportunity As</h3>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className={`p-1.5 rounded-lg transition-colors ${
                  dark ? "text-zinc-400 hover:bg-white/[0.07] hover:text-white" : "text-zinc-500 hover:bg-zinc-100 hover:text-[#18181B]"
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
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                    dark
                      ? "border-white/[0.09] bg-white/[0.02] hover:border-white/[0.22] hover:bg-white/[0.05]"
                      : "border-[#E4E4E7] bg-[#F6F6F4]/60 hover:border-[#18181B] hover:bg-white"
                  }`}
                >
                  <p className="font-semibold text-sm">{r.label}</p>
                  <p className={`text-xs mt-0.5 ${dark ? "text-zinc-400" : "text-zinc-500"}`}>{r.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Conditional Mobile Bottom Navigation */}
      <nav
        className={`fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-xl md:hidden ${
          dark ? "bg-[#09090B]/90 border-white/[0.08]" : "bg-[#F6F6F4]/90 border-[#E4E4E7]"
        }`}
      >
        <div className={`grid h-16 ${currentUser ? "grid-cols-5" : "grid-cols-4"}`}>
          {[
            { id: "home", label: "Home", icon: Home },
            { id: "saved", label: "Saved", icon: Bookmark },
            { id: "not_applied", label: "Not Applied", icon: Clock },
            { id: "applied", label: "Applied", icon: CheckCircle2 },
            ...(currentUser ? [{ id: "profile", label: "Profile", icon: User }] : [])
          ].map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              onClick={() => goTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                activeTab === id
                  ? dark
                    ? "text-zinc-50"
                    : "text-[#18181B]"
                  : dark
                  ? "text-zinc-500"
                  : "text-zinc-400"
              }`}
            >
              <Icon className="w-4.5 h-4.5" />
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
          initialName={studentName}
          dark={dark}
          onSave={handleSaveName}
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
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg text-xs font-medium shadow-xl border ${
            dark
              ? "bg-[#F4F4F5] text-[#09090B] border-white"
              : "bg-[#18181B] text-white border-zinc-800"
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
        className={`h-64 rounded-xl border animate-pulse ${
          dark ? "surface-dark" : "surface-light"
        }`}
      />
    );
  }

  if (!opp) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="font-semibold">Opportunity not found.</p>
        <Link
          to="/"
          className={`text-sm font-medium inline-flex items-center gap-1 ${
            dark ? "text-zinc-300 hover:text-white" : "text-zinc-700 hover:text-[#18181B]"
          }`}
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

  const deadlineColor =
    deadlineStatus === "expired"
      ? dark
        ? "text-rose-400"
        : "text-rose-600"
      : deadlineStatus === "closing_soon"
      ? dark
        ? "text-amber-400"
        : "text-amber-700"
      : dark
      ? "text-zinc-100"
      : "text-[#18181B]";

  return (
    <div className="space-y-4">
      <Link
        to="/"
        className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
          dark ? "text-zinc-400 hover:text-zinc-100" : "text-zinc-600 hover:text-[#18181B]"
        }`}
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>

      <div
        className={`rounded-xl border p-6 space-y-5 ${
          dark ? "surface-dark text-zinc-100" : "surface-light text-[#18181B]"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p
                className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${
                  dark ? "text-zinc-400" : "text-zinc-500"
                }`}
              >
                {opp.company}
              </p>
              {isArchived && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                    dark
                      ? "bg-zinc-800 border-zinc-700 text-zinc-400"
                      : "bg-zinc-100 border-zinc-200 text-zinc-600"
                  }`}
                >
                  Archived
                </span>
              )}
              {!isArchived && deadlineStatus === "expired" && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                    dark
                      ? "bg-rose-500/10 border-rose-500/25 text-rose-400"
                      : "bg-rose-50 border-rose-200 text-rose-700"
                  }`}
                >
                  Expired
                </span>
              )}
              {!isArchived && deadlineStatus === "closing_soon" && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                    dark
                      ? "bg-amber-500/10 border-amber-500/25 text-amber-400"
                      : "bg-amber-50 border-amber-200 text-amber-700"
                  }`}
                >
                  Closing Soon
                </span>
              )}
              {!isArchived && deadlineStatus === "open" && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                    dark
                      ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                  }`}
                >
                  Open
                </span>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight mt-1">{opp.title}</h1>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onToggleSave(opp.id)}
              aria-label={isSaved ? "Unsave" : "Save"}
              className={`p-2 rounded-lg border transition-colors ${
                isSaved
                  ? dark
                    ? "bg-[#F4F4F5] border-[#F4F4F5] text-[#09090B]"
                    : "bg-[#18181B] border-[#18181B] text-white"
                  : dark
                  ? "border-white/[0.1] text-zinc-400 hover:text-white"
                  : "border-[#E4E4E7] text-zinc-500 hover:text-[#18181B]"
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? "currentColor" : "none"} />
            </button>
            <button
              type="button"
              onClick={() => onShare(opp)}
              aria-label="Share"
              className={`p-2 rounded-lg border transition-colors ${
                dark
                  ? "border-white/[0.1] text-zinc-400 hover:text-white"
                  : "border-[#E4E4E7] text-zinc-500 hover:text-[#18181B]"
              }`}
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          className={`grid grid-cols-2 sm:grid-cols-4 gap-3.5 p-4 rounded-lg border text-xs ${
            dark
              ? "bg-white/[0.02] border-white/[0.08]"
              : "bg-[#F6F6F4] border-[#E4E4E7]"
          }`}
        >
          <div>
            <p className={dark ? "text-zinc-500" : "text-zinc-500"}>Stipend</p>
            <p className="font-semibold tabular-nums mt-0.5">{opp.stipend || "Not specified"}</p>
          </div>
          <div>
            <p className={dark ? "text-zinc-500" : "text-zinc-500"}>Type</p>
            <p className="font-semibold mt-0.5">{opp.type || "Not specified"}</p>
          </div>
          <div>
            <p className={dark ? "text-zinc-500" : "text-zinc-500"}>Location</p>
            <p className="font-semibold mt-0.5">{opp.location || "Not specified"}</p>
          </div>
          <div>
            <p className={dark ? "text-zinc-500" : "text-zinc-500"}>Deadline</p>
            <p className={`font-semibold tabular-nums mt-0.5 ${deadlineColor}`}>
              {formatDateShort(opp.deadline)}
            </p>
          </div>
          <div>
            <p className={dark ? "text-zinc-500" : "text-zinc-500"}>Duration</p>
            <p className="font-semibold mt-0.5">{opp.duration || "Not specified"}</p>
          </div>
          <div>
            <p className={dark ? "text-zinc-500" : "text-zinc-500"}>Min CGPA</p>
            <p className="font-semibold tabular-nums mt-0.5">{opp.minCgpa || "Any"}</p>
          </div>
          <div className="col-span-2">
            <p className={dark ? "text-zinc-500" : "text-zinc-500"}>Departments</p>
            <p className="font-semibold mt-0.5">{(opp.departments || []).join(", ") || "All"}</p>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <h2 className="font-semibold mb-1">Description</h2>
            <p className={`whitespace-pre-line leading-relaxed ${dark ? "text-zinc-300" : "text-zinc-600"}`}>
              {opp.description || "Not specified"}
            </p>
          </div>
          {opp.skills?.length > 0 && (
            <div>
              <h2 className="font-semibold mb-1.5">Skills</h2>
              <div className="flex flex-wrap gap-1.5">
                {opp.skills.map((s) => (
                  <span
                    key={s}
                    className={`px-2.5 py-1 rounded-md border text-xs font-medium ${
                      dark
                        ? "bg-white/[0.04] border-white/[0.09] text-zinc-200"
                        : "bg-[#F6F6F4] border-[#E4E4E7] text-zinc-800"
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
            className={`flex-1 min-w-[160px] py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 disabled:opacity-40 ${
              dark ? "btn-obsidian-dark" : "btn-obsidian-light"
            }`}
          >
            Open & View <ExternalLink className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onToggleApplied(opp)}
            className={`px-5 py-2.5 rounded-lg font-medium text-sm flex items-center gap-1.5 border transition-colors ${
              isApplied
                ? "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700"
                : dark
                ? "bg-transparent border-white/[0.12] text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-400"
                : "bg-white border-[#E4E4E7] text-[#18181B] hover:border-emerald-500/50 hover:text-emerald-700 hover:bg-emerald-50/50"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isApplied ? "Applied" : "Mark Applied"}
          </button>
        </div>

        {isOwner && (
          <div
            className={`pt-4 border-t flex flex-wrap items-center justify-between gap-2 ${
              dark ? "border-white/[0.08]" : "border-[#E4E4E7]"
            }`}
          >
            <span className={`text-xs font-medium ${dark ? "text-zinc-500" : "text-zinc-400"}`}>
              Manage your upload
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleArchive(opp)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  dark
                    ? "border-white/[0.12] bg-white/[0.03] text-zinc-200 hover:bg-white/[0.08]"
                    : "border-[#E4E4E7] bg-[#F6F6F4] text-zinc-700 hover:bg-zinc-200/70"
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
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  dark
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                    : "border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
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
