"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface SignalRow {
  id: number;
  handle: string;
  text: string;
  url: string;
  kind: string;
  origin: string;
  isLive: number;
  hidden: number;
  synthesizedInVersion: number | null;
  createdAt: number;
}

interface AdminState {
  signals: SignalRow[];
  stats: {
    totalSignals: number;
    pendingSignals: number;
    threshold: number;
    geminiModel: string;
    geminiConfigured: boolean;
  };
}

export default function AdminDeckPage() {
  const [secret, setSecret] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [data, setData] = useState<AdminState | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAdminState = useCallback(async (pass: string) => {
    setErrorMsg(null);
    const res = await fetch("/api/state?includeHidden=1", {
      cache: "no-store",
      headers: { "x-admin-secret": pass },
    });
    if (!res.ok) {
      setErrorMsg("Could not load state.");
      return;
    }
    const json = await res.json();
    setData(json);
    setUnlocked(true);
  }, []);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("cyberia_admin_secret");
      if (saved) {
        setSecret(saved);
        loadAdminState(saved);
      }
    } catch {
      // ignore
    }
  }, [loadAdminState]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    try {
      sessionStorage.setItem("cyberia_admin_secret", secret);
    } catch {
      // ignore
    }
    await loadAdminState(secret);
  }

  async function triggerSynthesis() {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/synthesize", {
        method: "POST",
        headers: { "x-admin-secret": secret },
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Synthesis failed");
        return;
      }
      setStatusMsg(
        `Synthesized Edition v${String(json.chronicle.version).padStart(
          2,
          "0"
        )}: ${json.chronicle.headline}`
      );
      await loadAdminState(secret);
    } catch {
      setErrorMsg("Network error triggering synthesis.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleHide(sig: SignalRow) {
    setErrorMsg(null);
    const res = await fetch(`/api/signals/${sig.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-secret": secret,
      },
      body: JSON.stringify({ hidden: sig.hidden === 0 }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setErrorMsg(json.error || "Admin secret rejected.");
      return;
    }
    await loadAdminState(secret);
  }

  return (
    <div className="min-h-screen max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4 border-b border-[rgba(173,136,255,0.24)] pb-4">
        <div>
          <Link
            href="/portal"
            className="font-mono-tech text-xs uppercase text-[#d8b4fe] hover:text-white"
          >
            ← Back to Portal
          </Link>
          <h1 className="font-display font-extrabold text-3xl text-[#f4eeff] mt-1">
            Control Deck
          </h1>
        </div>
        <Link
          href="/join"
          className="px-3 py-1.5 rounded-md font-mono-tech text-xs uppercase border border-[#7dd3fc]/50 text-[#7dd3fc]"
        >
          Open Party QR
        </Link>
      </div>

      {!unlocked ? (
        <form
          onSubmit={handleUnlock}
          className="galaxy-card p-6 max-w-md space-y-4"
        >
          <p className="font-mono-tech text-xs text-[#b2a3d4]">
            Enter ADMIN_SECRET to trigger manual Gemini rewrites or hide spam.
          </p>
          <input
            type="password"
            required
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="ADMIN_SECRET"
            className="w-full rounded-lg bg-[#0b051a]/85 border border-[rgba(173,136,255,0.28)] focus:border-[#d8b4fe] px-3 py-2 font-mono-tech text-sm text-[#f4eeff] focus:outline-none"
          />
          <button type="submit" className="galaxy-btn-primary px-5 py-2.5 text-xs">
            Unlock Deck
          </button>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="galaxy-card-glow p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-display font-bold text-xl text-[#f4eeff]">
                Manual Gemini Chronicle Rewrite
              </div>
              <p className="font-mono-tech text-xs text-[#b2a3d4] uppercase">
                Pending signals: {data?.stats.pendingSignals ?? 0} (auto
                threshold: {data?.stats.threshold ?? 5}) · Gemini:{" "}
                {data?.stats.geminiConfigured
                  ? data.stats.geminiModel
                  : "not configured"}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={triggerSynthesis}
              className="galaxy-btn-primary px-5 py-3 text-xs shrink-0"
            >
              {busy ? "Synthesizing..." : "Synthesize now"}
            </button>
          </div>

          {statusMsg && (
            <div className="p-3 rounded-lg bg-[#a855f7]/20 border border-[#d8b4fe]/60 font-mono-tech text-xs text-[#f4eeff]">
              {statusMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#f472b6]/15 border border-[#f472b6]/60 font-mono-tech text-xs text-[#f9a8d4]">
              {errorMsg}
            </div>
          )}

          <div className="galaxy-card p-5 space-y-3">
            <h2 className="font-mono-tech text-xs uppercase tracking-widest text-[#d8b4fe]">
              All signals ({data?.signals.length ?? 0})
            </h2>

            <div className="divide-y divide-[rgba(173,136,255,0.2)]">
              {data?.signals.map((sig) => (
                <div
                  key={sig.id}
                  className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    sig.hidden ? "opacity-45" : ""
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 font-mono-tech text-xs">
                      <span className="text-[#d8b4fe]">@{sig.handle}</span>
                      <span className="text-[#b2a3d4]">#{sig.id}</span>
                      <span className="text-[#7dd3fc] uppercase">{sig.origin}</span>
                      <span className="text-[#b2a3d4] uppercase">{sig.kind}</span>
                      {sig.hidden === 1 && (
                        <span className="text-[#f472b6] font-bold">HIDDEN</span>
                      )}
                    </div>
                    <p className="text-sm text-[#f4eeff]">{sig.text}</p>
                    <a
                      href={sig.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-tech text-[11px] text-[#7dd3fc] hover:underline break-all"
                    >
                      {sig.url}
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleHide(sig)}
                    className={`px-3 py-1.5 rounded-md font-mono-tech text-xs font-bold uppercase border cursor-pointer shrink-0 ${
                      sig.hidden
                        ? "border-[#7dd3fc] text-[#7dd3fc]"
                        : "border-[#f472b6] text-[#f472b6] hover:bg-[#f472b6] hover:text-[#080412]"
                    }`}
                  >
                    {sig.hidden ? "Restore" : "Hide"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
