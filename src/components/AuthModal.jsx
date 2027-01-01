import React, { useState } from "react";
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { X } from "lucide-react";
import { auth, db, googleProvider } from "../lib/firebase";

export default function AuthModal({ pendingRole, dark, onClose, onSuccess }) {
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isWebView = /WhatsApp|FBAN|FBAV|Instagram|wv/i.test(navigator.userAgent);

  const syncUserDoc = async (u, displayName) => {
    if (!db || !u) return;
    await setDoc(
      doc(db, "users", u.uid),
      {
        name: displayName || u.displayName || email.split("@")[0],
        email: u.email,
        lastUploadRole: pendingRole?.id || "placement_rep",
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  };

  const handleGoogle = async () => {
    setError("");
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncUserDoc(cred.user);
      onSuccess(cred.user);
    } catch (err) {
      setError(
        err.code === "auth/popup-blocked" || isWebView
          ? "In-app browser blocked Google popup. Use Email & Password below or open in Chrome."
          : err.message.replace("Firebase: ", "")
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      let cred;
      if (mode === "signin") {
        cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
      }
      await syncUserDoc(cred.user, name.trim());
      onSuccess(cred.user);
    } catch (err) {
      setError(err.message.replace("Firebase: ", ""));
    } finally {
      setBusy(false);
    }
  };

  const card = dark ? "surface-dark border text-zinc-100" : "surface-light border text-[#18181B]";
  const input = dark
    ? "bg-[#09090B] border-white/[0.12] text-zinc-100 placeholder-zinc-500 focus:border-zinc-400"
    : "bg-white border-[#E4E4E7] text-[#18181B] placeholder-zinc-400 focus:border-[#18181B]";

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <div className={`w-full max-w-sm rounded-xl p-5 shadow-2xl space-y-4 ${card}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              {mode === "signin" ? "Sign In" : "Create Account"}
            </h2>
            {pendingRole && (
              <p className={`text-xs font-medium mt-0.5 ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
                Uploading as {pendingRole.label}
              </p>
            )}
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

        {!isWebView && (
          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className={`w-full py-2.5 px-4 rounded-lg border font-medium text-sm flex items-center justify-center gap-2 transition-colors ${
              dark
                ? "border-white/[0.12] bg-white/[0.03] hover:bg-white/[0.07] text-zinc-100"
                : "border-[#E4E4E7] bg-white hover:bg-[#F6F6F4] text-[#18181B]"
            }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
              <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.3 7.3 24 12 24z" />
              <path fill="#FBBC05" d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.3C.5 8.2 0 10.1 0 12s.5 3.8 1.3 5.4l4-3.1z" />
              <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
            </svg>
            Sign in with Google
          </button>
        )}

        <div className={`flex items-center gap-2 text-xs ${dark ? "text-zinc-500" : "text-zinc-400"}`}>
          <div className={`h-px flex-1 ${dark ? "bg-white/[0.08]" : "bg-[#E4E4E7]"}`} />
          <span>or email</span>
          <div className={`h-px flex-1 ${dark ? "bg-white/[0.08]" : "bg-[#E4E4E7]"}`} />
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {mode === "register" && (
            <input
              type="text"
              required
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-colors ${input}`}
            />
          )}
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-colors ${input}`}
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-colors ${input}`}
          />
          {error && <p className={`text-xs font-medium ${dark ? "text-rose-400" : "text-rose-600"}`}>{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className={`w-full py-2.5 rounded-lg font-medium text-sm disabled:opacity-50 ${
              dark ? "btn-obsidian-dark" : "btn-obsidian-light"
            }`}
          >
            {busy ? "Please wait..." : mode === "signin" ? "Sign In" : "Register"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "register" : "signin");
            setError("");
          }}
          className={`w-full text-center text-xs font-medium transition-colors ${
            dark ? "text-zinc-400 hover:text-zinc-100" : "text-zinc-600 hover:text-[#18181B]"
          }`}
        >
          {mode === "signin" ? "New account? Register" : "Have an account? Sign In"}
        </button>
      </div>
    </div>
  );
}
