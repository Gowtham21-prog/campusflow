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
  const uniqueStudents = new Set(
    filteredApps.map((a) => a.registerNumber || a.deviceId || a.studentName)
  ).size;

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

  const card = dark ? "surface-dark border text-[#F6F1EA]" : "surface-light border text-[#24201C]";
  const select = dark
    ? "bg-[#1D1B20] border-[#2D2A32] text-[#F6F1EA] focus:border-[#FF5A36] outline-none"
    : "bg-white border-[#E6DFD4] text-[#24201C] focus:border-[#FF5A36] outline-none";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={`text-xl font-bold tracking-tight ${dark ? "text-[#FAF6F0]" : "text-[#24201C]"}`}>
          Data Statistics & Excel Sheet
        </h1>
        <button
          type="button"
          onClick={handleDownload}
          disabled={exporting}
          className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 btn-coral"
        >
          <Download className="w-4 h-4" />
          {exporting ? "Generating..." : "Download Excel (.xlsx)"}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Opportunities", val: opportunities.length, tone: dark ? "text-[#FAF6F0]" : "text-[#24201C]" },
          { label: "Total Views", val: totalViews, tone: dark ? "text-[#FF9B85]" : "text-[#E84825]" },
          { label: "Total Applied", val: filteredApps.length, tone: dark ? "text-emerald-300" : "text-emerald-700" },
          { label: "Unique Students", val: uniqueStudents, tone: dark ? "text-sky-300" : "text-sky-700" }
        ].map((m) => (
          <div key={m.label} className={`rounded-2xl p-4 ${card}`}>
            <p className={`text-xs font-semibold ${dark ? "text-[#9C94A2]" : "text-[#7A7065]"}`}>{m.label}</p>
            <p className={`text-2xl font-extrabold tracking-tight tabular-nums mt-1.5 ${m.tone}`}>{m.val}</p>
          </div>
        ))}
      </div>

      <select
        value={oppFilter}
        onChange={(e) => setOppFilter(e.target.value)}
        className={`w-full sm:w-auto px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${select}`}
      >
        <option value="ALL">All Opportunities</option>
        {opportunities.map((o) => (
          <option key={o.id} value={o.id}>
            {o.company} — {o.title}
          </option>
        ))}
      </select>

      <div className={`rounded-2xl overflow-x-auto ${card}`}>
        <table className="w-full text-left text-xs">
          <thead
            className={
              dark
                ? "bg-[#252229] text-[#B5AEA6] border-b border-[#2D2A32]"
                : "bg-[#FAF6F0] text-[#6D6358] border-b border-[#ECE6DC]"
            }
          >
            <tr>
              <th className="p-3.5 font-bold">Student Name</th>
              <th className="p-3.5 font-bold">Register Number</th>
              <th className="p-3.5 font-bold">Opportunity</th>
              <th className="p-3.5 font-bold">Applied Date</th>
            </tr>
          </thead>
          <tbody className={dark ? "divide-y divide-[#2A2630]" : "divide-y divide-[#F0E9DE]"}>
            {loading ? (
              <tr>
                <td colSpan={4} className={`p-6 text-center ${dark ? "text-[#9C94A2]" : "text-[#7A7065]"}`}>
                  Loading...
                </td>
              </tr>
            ) : filteredApps.length === 0 ? (
              <tr>
                <td colSpan={4} className={`p-6 text-center ${dark ? "text-[#9C94A2]" : "text-[#7A7065]"}`}>
                  No applications recorded yet.
                </td>
              </tr>
            ) : (
              filteredApps.map((a) => (
                <tr key={a.id}>
                  <td className="p-3.5 font-semibold">{a.studentName}</td>
                  <td className="p-3.5 font-semibold tabular-nums uppercase">
                    {a.registerNumber ? (
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] ${
                          dark
                            ? "bg-[#252229] border-[#35313C] text-[#E6DFD6]"
                            : "bg-[#FAF6F0] border-[#E6DFD4] text-[#4A423A]"
                        }`}
                      >
                        {a.registerNumber}
                      </span>
                    ) : (
                      <span className={dark ? "text-[#7B7482]" : "text-[#A79B8D]"}>—</span>
                    )}
                  </td>
                  <td className={`p-3.5 ${dark ? "text-[#CEC7BE]" : "text-[#574E45]"}`}>
                    {a.company} — {a.opportunityTitle}
                  </td>
                  <td className={`p-3.5 tabular-nums ${dark ? "text-[#9C94A2]" : "text-[#7A7065]"}`}>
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
