import React, { useState, useEffect, useRef } from "react";
import { X, CheckCircle2, User, Hash } from "lucide-react";

export default function NamePromptModal({
  initialName,
  initialRegNo,
  oppTitle,
  mode = "apply",
  dark,
  onSave,
  onClose
}) {
  const [name, setName] = useState(initialName || "");
  const [regNo, setRegNo] = useState(initialRegNo || "");
  const [err, setErr] = useState("");
  const [stage, setStage] = useState("form"); // "form" | "success"
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const cleanedName = name.trim();
    const cleanedReg = regNo.trim().toUpperCase();

    if (cleanedName.length < 2) {
      setErr("Please enter your full name.");
      return;
    }
    if (cleanedReg.length < 3) {
      setErr("Please enter your register number (e.g. 21CSE046).");
      return;
    }

    setErr("");
    if (mode === "apply") {
      setStage("success");
      const saveResult = onSave({ name: cleanedName, registerNumber: cleanedReg, deferClose: true });
      timerRef.current = setTimeout(async () => {
        await saveResult;
        onClose();
      }, 1150);
    } else {
      onSave({ name: cleanedName, registerNumber: cleanedReg, deferClose: false });
    }
  };

  const card = dark ? "surface-dark border text-[#F6F1EA]" : "surface-light border text-[#24201C]";
  const input = dark
    ? "bg-[#141316] border-[#2D2A32] text-[#F6F1EA] placeholder-[#7B7482] focus:border-[#FF5A36] focus:ring-2 focus:ring-[#FF5A36]/20"
    : "bg-[#FFFBF5] border-[#E6DFD4] text-[#24201C] placeholder-[#9C9286] focus:border-[#FF5A36] focus:ring-2 focus:ring-[#FF5A36]/20";

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141316]/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && stage === "form") onClose();
      }}
    >
      <div className={`w-full max-w-sm rounded-2xl p-5 shadow-2xl modal-pop ${card}`}>
        {stage === "success" ? (
          <div className="py-6 flex flex-col items-center justify-center text-center space-y-3 success-tick-wrap">
            <div className="w-20 h-20 grid place-items-center">
              <svg viewBox="0 0 52 52" className="w-20 h-20" fill="none">
                <circle
                  cx="26"
                  cy="26"
                  r="24"
                  className={dark ? "fill-emerald-500/15" : "fill-emerald-50"}
                />
                <circle
                  cx="26"
                  cy="26"
                  r="24"
                  stroke="#10B981"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  className="success-tick-circle"
                />
                <path
                  d="M15 27.2 L22.5 34.4 L37.5 18.8"
                  stroke="#10B981"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="success-tick-check"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                Marked as Applied!
              </h3>
              <p className={`text-xs mt-1 ${dark ? "text-[#B5AEA6]" : "text-[#6D6358]"}`}>
                Saved for {name.trim()} ({regNo.trim().toUpperCase()})
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-9 h-9 rounded-xl grid place-items-center border ${
                    dark
                      ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-400"
                      : "bg-emerald-50 border-emerald-200 text-emerald-600"
                  }`}
                >
                  <CheckCircle2 className="w-4.5 h-4.5" />
                </span>
                <div>
                  <h3 className="font-bold text-base tracking-tight">
                    {mode === "apply" ? "Mark as Applied" : "Your Student Details"}
                  </h3>
                  <p className={`text-[11px] truncate max-w-[220px] ${dark ? "text-[#9C94A2]" : "text-[#7A7065]"}`}>
                    {oppTitle ? oppTitle : "Saved locally for future one-tap applies"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className={`p-1.5 rounded-xl transition-colors ${
                  dark
                    ? "text-[#9C94A2] hover:bg-white/[0.08] hover:text-white"
                    : "text-[#7A7065] hover:bg-[#F3ECE2] hover:text-[#24201C]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className={`text-xs font-semibold flex items-center gap-1.5 ${dark ? "text-[#CEC7BE]" : "text-[#4A423A]"}`}>
                  <User className="w-3.5 h-3.5 text-[#FF5A36]" />
                  Full Name
                </label>
                <input
                  autoFocus
                  required
                  maxLength={80}
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (err) setErr("");
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-all ${input}`}
                />
              </div>

              <div className="space-y-1">
                <label className={`text-xs font-semibold flex items-center gap-1.5 ${dark ? "text-[#CEC7BE]" : "text-[#4A423A]"}`}>
                  <Hash className="w-3.5 h-3.5 text-[#FF5A36]" />
                  Register Number
                </label>
                <input
                  required
                  maxLength={40}
                  placeholder="e.g. 21CSE046"
                  value={regNo}
                  onChange={(e) => {
                    setRegNo(e.target.value.toUpperCase());
                    if (err) setErr("");
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium tracking-wide uppercase tabular-nums outline-none transition-all ${input}`}
                />
              </div>
            </div>

            {err && (
              <p className={`text-xs font-semibold ${dark ? "text-rose-400" : "text-rose-600"}`}>
                {err}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl font-bold text-sm btn-emerald flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {mode === "apply" ? "Done" : "Save Details"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
