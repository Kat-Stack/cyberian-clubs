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
        `⚡ Synthesized Edition v${String(json.chronicle.version).padStart(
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
      <div className="flex items-center justify-between gap-4 border-b border-[#252e46] pb-4">
        <div>
          <Link
            href="/"
            className="font-mono-tech text-xs uppercase text-[#00f0ff] hover:underline"
          >
            ← BACK TO PORTAL
          </Link>
          <h1 className="font-display font-bold text-3xl uppercase text-[#c8ff00] mt-1">
            CONTROL DECK
          </h1>
        </div>
        <Link
          href="/join"
          className="px-3 py-1.5 font-mono-tech text-xs uppercase border border-[#00f0ff] text-[#00f0ff]"
        >
          OPEN PARTY QR
        </Link>
      </div>

      {!unlocked ? (
        <form onSubmit={handleUnlock} className="club-box p-6 max-w-md space-y-4">
          <p className="font-mono-tech text-xs uppercase text-[#8f9bb8]">
            ENTER ADMIN_SECRET FROM YOUR .ENV TO TRIGGER MANUAL GEMINI REWRITES
            OR HIDE SPAM.
          </p>
          <input
            type="password"
            required
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="ADMIN_SECRET"
            className="w-full bg-[#080a0f] border border-[#252e46] focus:border-[#c8ff00] px-3 py-2 font-mono-tech text-sm text-[#f3f6ff] focus:outline-none"
          />
          <button type="submit" className="club-btn-acid px-5 py-2.5 text-sm">
            UNLOCK DECK
          </button>
        </form>
      ) : (
        <div className="space-y-6">
          {/* Manual Synthesis Box */}
          <div className="club-box-acid p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-display font-bold text-xl uppercase text-[#f3f6ff]">
                MANUAL GEMINI NARRATIVE MUTATION
              </div>
              <p className="font-mono-tech text-xs text-[#8f9bb8] uppercase">
                PENDING SIGNALS: {data?.stats.pendingSignals ?? 0} (AUTO
                THRESHOLD: {data?.stats.threshold ?? 5}) · GEMINI:{" "}
                {data?.stats.geminiConfigured
                  ? data.stats.geminiModel
                  : "NOT CONFIGURED"}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={triggerSynthesis}
              className="club-btn-acid px-5 py-3 text-sm shrink-0"
            >
              {busy ? "SYNTHESIZING..." : "⚡ SYNTHESIZE NOW"}
            </button>
          </div>

          {statusMsg && (
            <div className="p-3 bg-[#c8ff00]/15 border border-[#c8ff00] font-mono-tech text-xs text-[#c8ff00]">
              {statusMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-[#ff2a6d]/15 border border-[#ff2a6d] font-mono-tech text-xs text-[#ff2a6d]">
              ERR // {errorMsg}
            </div>
          )}

          {/* Moderation Table */}
          <div className="club-box p-4 space-y-3">
            <h2 className="font-mono-tech text-xs uppercase tracking-widest text-[#00f0ff]">
              ALL SIGNALS ({data?.signals.length ?? 0})
            </h2>

            <div className="divide-y divide-[#252e46]">
              {data?.signals.map((sig) => (
                <div
                  key={sig.id}
                  className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    sig.hidden ? "opacity-45" : ""
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 font-mono-tech text-xs">
                      <span className="text-[#c8ff00]">@{sig.handle}</span>
                      <span className="text-[#8f9bb8]">#{sig.id}</span>
                      <span className="text-[#00f0ff] uppercase">{sig.origin}</span>
                      <span className="text-[#8f9bb8] uppercase">{sig.kind}</span>
                      {sig.hidden === 1 && (
                        <span className="text-[#ff2a6d] font-bold">HIDDEN</span>
                      )}
                    </div>
                    <p className="text-sm text-[#f3f6ff]">{sig.text}</p>
                    <a
                      href={sig.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-tech text-[11px] text-[#00f0ff] hover:underline break-all"
                    >
                      {sig.url}
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleHide(sig)}
                    className={`px-3 py-1.5 font-mono-tech text-xs font-bold uppercase border cursor-pointer shrink-0 ${
                      sig.hidden
                        ? "border-[#c8ff00] text-[#c8ff00]"
                        : "border-[#ff2a6d] text-[#ff2a6d] hover:bg-[#ff2a6d] hover:text-[#080a0f]"
                    }`}
                  >
                    {sig.hidden ? "RESTORE" : "HIDE"}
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
