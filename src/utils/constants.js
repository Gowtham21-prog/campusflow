export const DOMAINS = [
  "Software",
  "Cybersecurity",
  "AI",
  "Data Analytics",
  "Data Science",
  "Cloud",
  "Designing"
];

export const TYPES = ["Online", "Hybrid", "On-site"];

export const DEFAULT_LOCATIONS = [
  "Online / Anywhere",
  "Chennai",
  "Bengaluru",
  "Hyderabad",
  "Pune",
  "Coimbatore",
  "Puducherry",
  "Mumbai",
  "Delhi NCR"
];

export const YEAR_OPTIONS = ["1st/2nd Year", "Pre-Final Year", "Final Year"];

export const CGPA_OPTIONS = ["Any", "6.0+", "6.5+", "7.0+", "7.5+", "8.0+", "8.5+"];

export const DEPARTMENTS = [
  "CSE",
  "IT",
  "AI & DS",
  "AI & ML",
  "Cybersecurity",
  "ECE",
  "EEE",
  "MECH",
  "CIVIL"
];

export const UPLOAD_ROLES = [
  { id: "staff", label: "Staff", group: "staff", desc: "Faculty or department mentor" },
  { id: "placement_incharge", label: "Placement Incharge", group: "staff", desc: "Placement cell officer" },
  { id: "placement_rep", label: "Placement Representative", group: "rep", desc: "Class or department student rep" },
  { id: "anyone", label: "Anyone", group: "anyone", desc: "Student or community contributor" }
];

export const SUGGESTED_OPTIONS = [
  { id: "all", label: "All" },
  { id: "staff", label: "Staffs" },
  { id: "rep", label: "Placement Reps" }
];

export const PRIORITY_OPTIONS = [
  { id: "most_applied", label: "Most Applied" },
  { id: "expiring_soon", label: "Expiring Soon" },
  { id: "stipend", label: "Stipend" },
  { id: "last_updated", label: "Last Updated" }
];

export const CATEGORIES = [
  "Internship",
  "Hackathon",
  "Competition",
  "Event",
  "Workshop",
  "Scholarship",
  "Full-time/Job"
];

export const DEFAULT_FILTERS = {
  category: "",
  domain: "",
  type: "",
  location: "",
  year: "",
  cgpa: "Any",
  department: ""
};

export const EMPTY_RESUME = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  linkedin: "",
  github: "",
  summary: "",
  college: "",
  degree: "",
  gradYear: "",
  cgpa: "",
  skills: "",
  projects: [{ title: "", tech: "", desc: "" }],
  experience: [{ role: "", org: "", duration: "", desc: "" }],
  achievements: ""
};
