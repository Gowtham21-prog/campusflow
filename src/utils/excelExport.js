import { formatDateShort } from "./helpers";

export async function exportStatsExcel({ opportunities, applications }) {
  // Dynamically imported so students never download SheetJS
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  // Sheet 1: Opportunity Summary
  const oppRows = opportunities.map((opp) => {
    const appCount = applications.filter((a) => a.opportunityId === opp.id).length;
    return {
      Company: opp.company || "Not specified",
      Role: opp.title || "Not specified",
      Category: opp.category || "Internship",
      Domain: opp.domain || "Not specified",
      "Posted By": opp.uploaderRoleLabel || "Staff",
      Departments: (opp.departments || []).join(", ") || "All",
      Deadline: formatDateShort(opp.deadline),
      Views: opp.viewCount || 0,
      Applied: Math.max(appCount, opp.appliedCount || 0)
    };
  });

  const wsOpp = XLSX.utils.json_to_sheet(
    oppRows.length
      ? oppRows
      : [{ Company: "", Role: "", Category: "", Domain: "", "Posted By": "", Departments: "", Deadline: "", Views: 0, Applied: 0 }]
  );
  wsOpp["!cols"] = [
    { wch: 22 },
    { wch: 28 },
    { wch: 15 },
    { wch: 16 },
    { wch: 20 },
    { wch: 22 },
    { wch: 16 },
    { wch: 10 },
    { wch: 10 }
  ];
  XLSX.utils.book_append_sheet(wb, wsOpp, "Opportunity Summary");

  // Sheet 2: Student Applications
  const stuRows = applications.map((a) => ({
    "Student Name": a.studentName || "",
    "Register Number": a.registerNumber || "",
    Company: a.company || "",
    Role: a.opportunityTitle || "",
    "Applied Date": formatDateShort(a.appliedAt)
  }));

  const wsStu = XLSX.utils.json_to_sheet(
    stuRows.length
      ? stuRows
      : [{ "Student Name": "", "Register Number": "", Company: "", Role: "", "Applied Date": "" }]
  );
  wsStu["!cols"] = [{ wch: 26 }, { wch: 18 }, { wch: 22 }, { wch: 28 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsStu, "Student Applications");

  XLSX.writeFile(wb, `CampusFlow_Statistics_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
