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

  const card = dark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900";
  const select = dark ? "bg-slate-900 border-slate-700 text-slate-200" : "bg-white border-slate-200 text-slate-700";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={`text-lg font-extrabold ${dark ? "text-white" : "text-slate-900"}`}>
          Data Statistics & Excel Sheet
        </h1>
        <button
          onClick={handleDownload}
          disabled={exporting}
          className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
        >
          <Download className="w-4 h-4" />
          {exporting ? "Generating..." : "Download Excel (.xlsx)"}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Opportunities", val: opportunities.length, color: "text-indigo-500" },
          { label: "Total Views", val: totalViews, color: "text-violet-500" },
          { label: "Total Applied", val: filteredApps.length, color: "text-emerald-500" },
          { label: "Unique Students", val: uniqueStudents, color: "text-fuchsia-500" }
        ].map((m) => (
          <div key={m.label} className={`rounded-3xl border p-4 ${card}`}>
            <p className="text-xs text-slate-500 font-medium">{m.label}</p>
            <p className={`text-2xl font-extrabold mt-1 ${m.color}`}>{m.val}</p>
          </div>
        ))}
      </div>

      <select
        value={oppFilter}
        onChange={(e) => setOppFilter(e.target.value)}
        className={`w-full sm:w-auto px-3.5 py-2.5 rounded-2xl border text-xs font-semibold ${select}`}
      >
        <option value="ALL">All Opportunities</option>
        {opportunities.map((o) => (
          <option key={o.id} value={o.id}>
            {o.company} — {o.title}
          </option>
        ))}
      </select>

      <div className={`rounded-3xl border overflow-x-auto ${card}`}>
        <table className="w-full text-left text-xs">
          <thead className={dark ? "bg-slate-800/70 text-slate-300" : "bg-slate-50 text-slate-600"}>
            <tr>
              <th className="p-3.5">Student Name</th>
              <th className="p-3.5">Opportunity</th>
              <th className="p-3.5">Applied Date</th>
            </tr>
          </thead>
          <tbody className={dark ? "divide-y divide-slate-800" : "divide-y divide-slate-100"}>
            {loading ? (
              <tr><td colSpan={3} className="p-6 text-center text-slate-500">Loading...</td></tr>
            ) : filteredApps.length === 0 ? (
              <tr><td colSpan={3} className="p-6 text-center text-slate-500">No applications recorded yet.</td></tr>
            ) : (
              filteredApps.map((a) => (
                <tr key={a.id}>
                  <td className="p-3.5 font-semibold">{a.studentName}</td>
                  <td className="p-3.5">{a.company} — {a.opportunityTitle}</td>
                  <td className="p-3.5 text-slate-500">{formatDateShort(a.appliedAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
