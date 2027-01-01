import React, { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { Download } from "lucide-react";
import { db } from "../lib/firebase";
import { formatDateShort } from "../utils/helpers";
import { exportStatsExcel } from "../utils/excelExport";

export default function StatsDashboard({ opportunities, dark }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [oppFilter, setOppFilter] = useState("ALL");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const snap = await getDocs(collection(db, "applications"));
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        rows.sort((a, b) => (b.appliedAt?.seconds || 0) - (a.appliedAt?.seconds || 0));
        setApplications(rows);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredApps = useMemo(() => {
    return applications.filter((a) => oppFilter === "ALL" || a.opportunityId === oppFilter);
  }, [applications, oppFilter]);

  const totalViews = opportunities.reduce((sum, o) => sum + (o.viewCount || 0), 0);
  const uniqueStudents = new Set(filteredApps.map((a) => a.deviceId || a.studentName)).size;

  const handleDownload = async () => {
    setExporting(true);
    try {
      await exportStatsExcel({
        opportunities: oppFilter === "ALL" ? opportunities : opportunities.filter((o) => o.id === oppFilter),
        applications: filteredApps
      });
    } finally {
      setExporting(false);
    }
  };

  const card = dark ? "surface-dark border text-zinc-100" : "surface-light border text-[#18181B]";
  const select = dark
    ? "bg-[#111113] border-white/[0.12] text-zinc-200 focus:border-zinc-400 outline-none"
    : "bg-white border-[#E4E4E7] text-[#18181B] focus:border-[#18181B] outline-none";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={`text-xl font-semibold tracking-tight ${dark ? "text-zinc-50" : "text-[#18181B]"}`}>
          Data Statistics & Excel Sheet
        </h1>
        <button
          type="button"
          onClick={handleDownload}
          disabled={exporting}
          className={`px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 disabled:opacity-50 ${
            dark ? "btn-obsidian-dark" : "btn-obsidian-light"
          }`}
        >
          <Download className="w-4 h-4" />
          {exporting ? "Generating..." : "Download Excel (.xlsx)"}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Opportunities", val: opportunities.length, tone: dark ? "text-zinc-50" : "text-[#18181B]" },
          { label: "Total Views", val: totalViews, tone: dark ? "text-zinc-50" : "text-[#18181B]" },
          { label: "Total Applied", val: filteredApps.length, tone: dark ? "text-emerald-400" : "text-emerald-700" },
          { label: "Unique Students", val: uniqueStudents, tone: dark ? "text-zinc-50" : "text-[#18181B]" }
        ].map((m) => (
          <div key={m.label} className={`rounded-xl p-4 ${card}`}>
            <p className={`text-xs font-medium ${dark ? "text-zinc-400" : "text-zinc-500"}`}>{m.label}</p>
            <p className={`text-2xl font-semibold tracking-tight tabular-nums mt-1.5 ${m.tone}`}>{m.val}</p>
          </div>
        ))}
      </div>

      <select
        value={oppFilter}
        onChange={(e) => setOppFilter(e.target.value)}
        className={`w-full sm:w-auto px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${select}`}
      >
        <option value="ALL">All Opportunities</option>
        {opportunities.map((o) => (
          <option key={o.id} value={o.id}>
            {o.company} — {o.title}
          </option>
        ))}
      </select>

      <div className={`rounded-xl overflow-x-auto ${card}`}>
        <table className="w-full text-left text-xs">
          <thead
            className={
              dark
                ? "bg-white/[0.03] text-zinc-400 border-b border-white/[0.08]"
                : "bg-[#F6F6F4] text-zinc-600 border-b border-[#E4E4E7]"
            }
          >
            <tr>
              <th className="p-3.5 font-medium">Student Name</th>
              <th className="p-3.5 font-medium">Opportunity</th>
              <th className="p-3.5 font-medium">Applied Date</th>
            </tr>
          </thead>
          <tbody className={dark ? "divide-y divide-white/[0.06]" : "divide-y divide-[#E4E4E7]/80"}>
            {loading ? (
              <tr>
                <td colSpan={3} className={`p-6 text-center ${dark ? "text-zinc-500" : "text-zinc-500"}`}>
                  Loading...
                </td>
              </tr>
            ) : filteredApps.length === 0 ? (
              <tr>
                <td colSpan={3} className={`p-6 text-center ${dark ? "text-zinc-500" : "text-zinc-500"}`}>
                  No applications recorded yet.
                </td>
              </tr>
            ) : (
              filteredApps.map((a) => (
                <tr key={a.id}>
                  <td className="p-3.5 font-medium">{a.studentName}</td>
                  <td className={`p-3.5 ${dark ? "text-zinc-300" : "text-zinc-700"}`}>
                    {a.company} — {a.opportunityTitle}
                  </td>
                  <td className={`p-3.5 tabular-nums ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
                    {formatDateShort(a.appliedAt)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
