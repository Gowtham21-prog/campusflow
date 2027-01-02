import React, { useState, useEffect, useRef } from "react";
import { X, CheckCircle2, User, Hash } from "lucide-react";

export default function NamePromptModal({
  initialName,
  initialRegNo,
  oppTitle,
  mode = "apply",
  initialStage = "form",
  dark,
  onSave,
  onClose
}) {
  const [name, setName] = useState(initialName || "");
  const [regNo, setRegNo] = useState(initialRegNo || "");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [stage, setStage] = useState(initialStage); // "form" | "success"
  const timerRef = useRef(null);

  useEffect(() => {
    setStage(initialStage);
    if (initialStage === "success") {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        onClose();
      }, 1250);
    }
  }, [initialStage]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && stage === "form" && !saving) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [stage, saving, onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;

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
      setSaving(true);
      const ok = await onSave({
        name: cleanedName,
        registerNumber: cleanedReg,
        deferClose: true
      });
      setSaving(false);

      if (ok === false) {
        setErr("Could not save right now. Check your connection and try again.");
        return;
      }

      setStage("success");
      timerRef.current = setTimeout(() => {
        onClose();
      }, 1250);
    } else {
      await onSave({
        name: cleanedName,
        registerNumber: cleanedReg,
        deferClose: false
      });
    }
  };

  const card = dark ? "surface-dark border text-[#F6F1EA]" : "surface-light border text-[#24201C]";
  const input = dark
    ? "bg-[#141316] border-[#2D2A32] text-[#F6F1EA] placeholder-[#7B7482] focus:border-[#FF5A36] focus:ring-2 focus:ring-[#FF5A36]/20"
    : "bg-[#FFFBF5] border-[#E6DFD4] text-[#24201C] placeholder-[#9C9286] focus:border-[#FF5A36] focus:ring-2 focus:ring-[#FF5A36]/20";

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#141316]/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && stage === "form" && !saving) onClose();
      }}
    >
      <div className={`w-full max-w-sm rounded-2xl p-5 shadow-2xl modal-pop ${card}`}>
        {stage === "success" ? (
          <div className="py-7 flex flex-col items-center justify-center text-center space-y-3 success-tick-wrap">
            <div className="w-20 h-20 grid place-items-center relative">
              <span
                className={`absolute inset-0 rounded-full blur-md opacity-40 ${
                  dark ? "bg-emerald-500/35" : "bg-emerald-300/60"
                }`}
              />
              <svg viewBox="0 0 52 52" className="w-20 h-20 relative" fill="none">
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
            <div className="space-y-1">
              <h3
                className={`text-lg font-extrabold tracking-tight ${
                  dark ? "text-emerald-300" : "text-emerald-700"
                }`}
              >
                Marked as Applied!
              </h3>
              <p className={`text-sm font-bold ${dark ? "text-[#F6F1EA]" : "text-[#24201C]"}`}>
                {(name || initialName || "").trim()}
              </p>
              {(regNo || initialRegNo) && (
                <p
                  className={`inline-block px-2.5 py-0.5 rounded-lg border text-xs font-semibold tracking-wide uppercase tabular-nums ${
                    dark
                      ? "bg-[#252229] border-[#35313C] text-[#CEC7BE]"
                      : "bg-[#FAF6F0] border-[#E6DFD4] text-[#574E45]"
                  }`}
                >
                  {(regNo || initialRegNo).trim().toUpperCase()}
                </p>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-9 h-9 rounded-xl grid place-items-center border shrink-0 ${
                    dark
                      ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                      : "bg-emerald-50 border-emerald-200 text-emerald-600"
                  }`}
                >
                  <CheckCircle2 className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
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
                disabled={saving}
                aria-label="Close modal"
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
                  disabled={saving}
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (err) setErr("");
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-all disabled:opacity-60 ${input}`}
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
                  disabled={saving}
                  placeholder="e.g. 21CSE046"
                  value={regNo}
                  onChange={(e) => {
                    setRegNo(e.target.value.toUpperCase());
                    if (err) setErr("");
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-semibold tracking-wide uppercase tabular-nums outline-none transition-all disabled:opacity-60 ${input}`}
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
              disabled={saving}
              className="w-full py-2.5 rounded-xl font-bold text-sm btn-emerald flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? "Saving..." : mode === "apply" ? "Done" : "Save Details"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
