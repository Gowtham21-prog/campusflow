import React, { useState } from "react";
import { X, Sparkles } from "lucide-react";

export default function NamePromptModal({ initialName, dark, onSave, onClose }) {
  const [name, setName] = useState(initialName || "");
  const [err, setErr] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setErr("Enter your name.");
      return;
    }
    onSave(cleaned);
  };

  const card = dark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900";
  const input = dark
    ? "bg-slate-800 border-slate-700 text-white placeholder-slate-400"
    : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400";

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <form
        onSubmit={submit}
        className={`w-full max-w-xs rounded-3xl border p-5 shadow-2xl space-y-4 ${card}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white grid place-items-center shadow-sm">
              <Sparkles className="w-4 h-4" />
            </span>
            <h3 className="font-extrabold text-base">Your Name</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-500/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          autoFocus
          required
          maxLength={80}
          placeholder="Enter your name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (err) setErr("");
          }}
          className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${input}`}
        />

        {err && <p className="text-xs text-rose-500 font-medium">{err}</p>}

        <button
          type="submit"
          className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white font-bold text-sm shadow-md"
        >
          Confirm Applied
        </button>
      </form>
    </div>
  );
}
