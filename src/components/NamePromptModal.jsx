import React, { useState } from "react";
import { X, User } from "lucide-react";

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

  const card = dark ? "surface-dark border text-zinc-100" : "surface-light border text-[#18181B]";
  const input = dark
    ? "bg-[#09090B] border-white/[0.12] text-zinc-100 placeholder-zinc-500 focus:border-zinc-400"
    : "bg-white border-[#E4E4E7] text-[#18181B] placeholder-zinc-400 focus:border-[#18181B]";

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <form
        onSubmit={submit}
        className={`w-full max-w-xs rounded-xl p-5 shadow-2xl space-y-4 ${card}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-8 h-8 rounded-lg grid place-items-center ${
                dark ? "bg-[#F4F4F5] text-[#09090B]" : "bg-[#18181B] text-white"
              }`}
            >
              <User className="w-4 h-4" />
            </span>
            <h3 className="font-semibold text-base tracking-tight">Your Name</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              dark ? "text-zinc-400 hover:bg-white/[0.08] hover:text-white" : "text-zinc-500 hover:bg-zinc-100 hover:text-[#18181B]"
            }`}
          >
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
          className={`w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-colors ${input}`}
        />

        {err && <p className={`text-xs font-medium ${dark ? "text-rose-400" : "text-rose-600"}`}>{err}</p>}

        <button
          type="submit"
          className={`w-full py-2.5 rounded-lg font-medium text-sm ${
            dark ? "btn-obsidian-dark" : "btn-obsidian-light"
          }`}
        >
          Confirm Applied
        </button>
      </form>
    </div>
  );
}
