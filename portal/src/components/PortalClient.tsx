"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  formatVersionTag,
  MAX_HANDLE_LENGTH,
  MAX_SIGNAL_LENGTH,
  SIGNAL_KINDS,
  type SignalKind,
  type SignalOrigin,
} from "@/lib/constants";
import { ChronicleDiffView } from "@/components/ChronicleDiffView";
import { FoundingTapeViewer } from "@/components/FoundingTapeViewer";

interface Chronicle {
  id: number;
  version: number;
  headline: string;
  narrative: string;
  threads: string[];
  quests: string[];
  signalCount: number;
  newSignalCount: number;
  model: string;
  createdAt: number;
}

interface SignalItem {
  id: number;
  handle: string;
  text: string;
  url: string;
  kind: string;
  origin: string;
  isLive: number;
  liveExpiresAt: number | null;
  hidden: number;
  synthesizedInVersion: number | null;
  createdAt: number;
}

interface PortalState {
  latestChronicle: Chronicle | null;
  chronicles: Chronicle[];
  signals: SignalItem[];
  liveSignals: SignalItem[];
  stats: {
    totalSignals: number;
    pendingSignals: number;
    threshold: number;
    uniqueNodes: number;
    atxCount: number;
    cyberiaCount: number;
    geminiModel: string;
    geminiConfigured: boolean;
  };
}

function formatTimeAgo(ts: number): string {
  const diff = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatDomain(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname === "/" ? "" : u.pathname.slice(0, 26);
    return `${u.hostname.replace(/^www\./, "")}${path}${
      u.pathname.length > 26 ? "..." : ""
    }`;
  } catch {
    return url.slice(0, 32);
  }
}

export default function PortalClient() {
  const [state, setState] = useState<PortalState | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
  const [showInlineDiff, setShowInlineDiff] = useState(false);

  const [handle, setHandle] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [kind, setKind] = useState<SignalKind>("stream");
  const [origin, setOrigin] = useState<SignalOrigin>("ATX");
  const [isLive, setIsLive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [flashMessage, setFlashMessage] = useState<string | null>(null);

  const [filterKind, setFilterKind] = useState<string>("ALL");
  const [filterOrigin, setFilterOrigin] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) return;
      const data: PortalState = await res.json();
      setState(data);
    } catch {
      // retry on next poll
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedHandle = localStorage.getItem("cyberia_handle");
      const savedOrigin = localStorage.getItem("cyberia_origin");
      if (savedHandle) setHandle(savedHandle);
      if (savedOrigin === "ATX" || savedOrigin === "CYBERIA") {
        setOrigin(savedOrigin);
      } else if (savedOrigin === "NET") {
        setOrigin("CYBERIA");
      }
    } catch {
      // ignore storage errors
    }
    fetchState();
    const interval = setInterval(fetchState, 20000);
    return () => clearInterval(interval);
  }, [fetchState]);

  const publicChronicles = useMemo(() => {
    if (!state) return [];
    return state.chronicles.filter((c) => c.version >= 0);
  }, [state]);

  const hasEasterEggTape = useMemo(() => {
    if (!state) return false;
    return state.chronicles.some((c) => c.version === -1);
  }, [state]);

  const activeChronicle = useMemo(() => {
    if (!state || state.chronicles.length === 0) return null;
    if (selectedVersion === null) {
      return state.latestChronicle ?? publicChronicles[0] ?? state.chronicles[0];
    }
    return (
      state.chronicles.find((c) => c.version === selectedVersion) ??
      state.latestChronicle ??
      state.chronicles[0]
    );
  }, [state, selectedVersion, publicChronicles]);

  const previousChronicle = useMemo(() => {
    if (!state || !activeChronicle || activeChronicle.version <= 0) return null;
    const idx = publicChronicles.findIndex(
      (c) => c.version === activeChronicle.version
    );
    if (idx < 0 || idx + 1 >= publicChronicles.length) return null;
    return publicChronicles[idx + 1];
  }, [state, activeChronicle, publicChronicles]);

  const filteredSignals = useMemo(() => {
    if (!state) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.signals.filter((s) => {
      if (filterOrigin !== "ALL" && s.origin !== filterOrigin) return false;
      if (filterKind !== "ALL" && s.kind !== filterKind) return false;
      if (q) {
        const hay = `${s.handle} ${s.text} ${s.url} ${s.kind}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state, filterKind, filterOrigin, searchQuery]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFlashMessage(null);
    setSubmitting(true);

    try {
      try {
        if (handle.trim()) localStorage.setItem("cyberia_handle", handle.trim());
        localStorage.setItem("cyberia_origin", origin);
      } catch {
        // ignore
      }

      const res = await fetch("/api/signals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: handle.trim() || undefined,
          text: text.trim(),
          url: url.trim(),
          kind,
          origin,
          isLive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not transmit signal.");
        return;
      }

      setText("");
      setUrl("");
      setIsLive(false);

      if (data.synthesizedChronicle) {
        setSelectedVersion(null);
        setFlashMessage(
          `New Chronicle edition ${formatVersionTag(
            data.synthesizedChronicle.version
          )} synthesized by Gemini!`
        );
      } else {
        setFlashMessage(
          `Signal posted (${data.pendingSignals} of ${data.threshold} until next Gemini rewrite).`
        );
      }

      await fetchState();
    } catch {
      setFormError("Network hiccup while posting. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEndLive(id: number) {
    try {
      await fetch(`/api/signals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isLive: false }),
      });
      await fetchState();
    } catch {
      // ignore
    }
  }

  const charsLeft = MAX_SIGNAL_LENGTH - text.length;
  const pending = state?.stats.pendingSignals ?? 0;
  const threshold = state?.stats.threshold ?? 5;
  const meterSlots = Array.from({ length: threshold }, (_, i) => i < pending);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Clean Galaxy Header */}
      <header className="border-b border-[rgba(173,136,255,0.24)] bg-[#0a0518]/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="font-display font-black text-xl tracking-wide text-[#f4eeff]"
            >
              A<span className="galaxy-gradient-text">CCRU</span>
            </Link>
            <span className="text-[rgba(173,136,255,0.35)]">/</span>
            <div>
              <span className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[#d8b4fe] block">
                Cyberia Signal Portal
              </span>
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#b2a3d4]">
                ATX · Cyberia · Open Plur
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {state && (
              <div className="hidden md:flex items-center gap-2 font-mono-tech text-[11px] uppercase">
                <span className="px-2.5 py-1 rounded-md bg-[#150d2c]/80 border border-[rgba(173,136,255,0.24)] text-[#d8b4fe]">
                  {state.stats.totalSignals} signals
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#150d2c]/80 border border-[rgba(173,136,255,0.24)] text-[#7dd3fc]">
                  {state.stats.uniqueNodes} nodes
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#150d2c]/80 border border-[rgba(173,136,255,0.24)] text-[#f472b6]">
                  ATX {state.stats.atxCount}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#150d2c]/80 border border-[rgba(173,136,255,0.24)] text-[#f4eeff]">
                  Cyberia {state.stats.cyberiaCount}
                </span>
              </div>
            )}

            <Link
              href="/"
              className="px-2.5 py-1.5 rounded-md font-mono-tech text-xs uppercase tracking-wider text-[#b2a3d4] border border-transparent hover:text-white hover:border-[rgba(173,136,255,0.28)] transition-colors"
            >
              Club Home
            </Link>
            <Link
              href="/timeline"
              className="px-3 py-1.5 rounded-md font-mono-tech text-xs font-bold uppercase tracking-wider bg-[#a855f7]/20 text-[#d8b4fe] border border-[rgba(206,173,255,0.45)] hover:bg-[#a855f7]/35 hover:text-white transition-colors"
            >
              Timeline
            </Link>
            <Link
              href="/join"
              className="px-2.5 py-1.5 rounded-md font-mono-tech text-xs uppercase tracking-wider text-[#7dd3fc] border border-[#7dd3fc]/40 hover:bg-[#7dd3fc]/15 transition-colors"
            >
              Party QR
            </Link>
            <Link
              href="/admin"
              className="px-2.5 py-1.5 rounded-md font-mono-tech text-xs uppercase tracking-wider text-[#b2a3d4] border border-[rgba(173,136,255,0.24)] hover:text-white transition-colors"
            >
              Deck
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* LIVE STREAMS STRIP */}
        {state && state.liveSignals.length > 0 && (
          <section aria-label="Live Streams On Air">
            <div className="galaxy-card-glow border-[#f472b6]/50 p-4 sm:p-5">
              <div className="flex items-center gap-2 font-mono-tech text-xs font-bold tracking-[0.16em] uppercase text-[#f472b6] mb-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f472b6] live-dot" />
                Live right now ({state.liveSignals.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.liveSignals.map((sig) => (
                  <div
                    key={sig.id}
                    className="rounded-lg bg-[#0b051a]/90 border border-[#f472b6]/35 p-3.5 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono-tech text-xs font-bold text-[#d8b4fe]">
                          @{sig.handle}
                        </span>
                        <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-[#f472b6]/20 text-[#f9a8d4] uppercase">
                          {sig.origin} · live
                        </span>
                      </div>
                      <p className="text-sm text-[#f4eeff] leading-snug">
                        {sig.text}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[rgba(173,136,255,0.2)]">
                      <a
                        href={sig.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono-tech text-xs font-bold text-[#7dd3fc] hover:underline uppercase"
                      >
                        Watch stream ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => handleEndLive(sig.id)}
                        className="font-mono-tech text-[10px] text-[#b2a3d4] hover:text-[#f472b6] uppercase cursor-pointer"
                      >
                        End live
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* MAIN SPLIT: LIVING CHRONICLE + 140-CHAR TRANSMITTER */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: LIVING CHRONICLE */}
          <div className="lg:col-span-7 space-y-4">
            <div className="galaxy-card p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[rgba(173,136,255,0.22)]">
                <div>
                  <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.18em] text-[#d8b4fe] block">
                    The Living Chronicle · Understanding Space
                  </span>
                  <span className="font-mono-tech text-[10px] text-[#b2a3d4] uppercase">
                    Rewritten by Gemini every {threshold} signals
                  </span>
                </div>

                {state && publicChronicles.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {hasEasterEggTape && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedVersion((curr) => (curr === -1 ? 0 : -1))
                        }
                        title="Rewind past zero (hidden founding tape -01)"
                        className={`px-2 py-1 rounded-md font-mono-tech text-[11px] font-bold uppercase border transition-all cursor-pointer ${
                          activeChronicle?.version === -1
                            ? "bg-[#f472b6] text-[#080412] border-[#f472b6]"
                            : "bg-transparent text-[#8b7ab0] border-dashed border-[rgba(173,136,255,0.3)] hover:border-[#f472b6] hover:text-[#f9a8d4]"
                        }`}
                      >
                        ◀ -01
                      </button>
                    )}
                    {publicChronicles.slice(0, 6).map((c) => {
                      const active = activeChronicle?.version === c.version;
                      return (
                        <button
                          key={c.version}
                          type="button"
                          onClick={() => setSelectedVersion(c.version)}
                          className={`px-2.5 py-1 rounded-md font-mono-tech text-[11px] font-bold uppercase border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#a855f7] text-white border-[#d8b4fe]"
                              : "bg-[#0b051a]/75 text-[#b2a3d4] border-[rgba(173,136,255,0.24)] hover:border-[#d8b4fe] hover:text-white"
                          }`}
                        >
                          {formatVersionTag(c.version)}
                        </button>
                      );
                    })}
                    {previousChronicle && (
                      <button
                        type="button"
                        onClick={() => setShowInlineDiff((d) => !d)}
                        className={`px-2.5 py-1 rounded-md font-mono-tech text-[11px] font-bold uppercase border transition-colors cursor-pointer ${
                          showInlineDiff
                            ? "bg-[#f472b6] text-[#080412] border-[#f472b6]"
                            : "bg-[#0b051a]/75 text-[#f9a8d4] border-[#f472b6]/45 hover:bg-[#f472b6]/15"
                        }`}
                      >
                        {showInlineDiff ? "Hide diff" : "Diff"}
                      </button>
                    )}
                    <Link
                      href="/timeline"
                      className="px-2.5 py-1 rounded-md font-mono-tech text-[11px] font-bold uppercase border border-[#7dd3fc]/50 text-[#7dd3fc] hover:bg-[#7dd3fc]/15 transition-colors"
                    >
                      Scrub ↗
                    </Link>
                  </div>
                )}
              </div>

              {/* Next Mutation Charge Meter */}
              <div className="my-4 rounded-lg bg-[#0b051a]/75 border border-[rgba(173,136,255,0.22)] p-3">
                <div className="flex items-center justify-between gap-2 mb-2 font-mono-tech text-[11px] uppercase">
                  <span className="text-[#d8b4fe] font-bold">
                    Next rewrite: {pending} / {threshold} signals
                  </span>
                  <span className="text-[#b2a3d4]">
                    {state?.stats.geminiConfigured
                      ? state.stats.geminiModel
                      : "Gemini key pending"}
                  </span>
                </div>
                <div
                  className="grid gap-1.5"
                  style={{
                    gridTemplateColumns: `repeat(${threshold}, minmax(0, 1fr))`,
                  }}
                >
                  {meterSlots.map((filled, idx) => (
                    <div
                      key={idx}
                      className={`h-2.5 rounded-sm border transition-all ${
                        filled
                          ? "bg-gradient-to-r from-[#a855f7] to-[#f472b6] border-[#f472b6]/70 shadow-[0_0_10px_rgba(168,85,247,0.45)]"
                          : "bg-[#190e33] border-[rgba(173,136,255,0.2)]"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {loading && !activeChronicle ? (
                <div className="py-12 font-mono-tech text-xs text-[#b2a3d4] uppercase tracking-widest">
                  Loading Cyberia Chronicle...
                </div>
              ) : activeChronicle ? (
                <article className="space-y-4">
                  {activeChronicle.version === -1 && <FoundingTapeViewer />}

                  <div className="flex flex-wrap items-center gap-3 font-mono-tech text-[11px] text-[#b2a3d4] uppercase">
                    <span>Edition {formatVersionTag(activeChronicle.version)}</span>
                    <span>·</span>
                    <span>{activeChronicle.signalCount} total signals</span>
                    <span>·</span>
                    <span>{formatTimeAgo(activeChronicle.createdAt)}</span>
                    <span>·</span>
                    <span className="text-[#7dd3fc]">
                      {activeChronicle.model}
                    </span>
                  </div>

                  <ChronicleDiffView
                    current={activeChronicle}
                    previous={previousChronicle}
                    showDiff={showInlineDiff}
                  />
                </article>
              ) : null}
            </div>
          </div>

          {/* RIGHT: 140-CHAR SIGNAL TRANSMITTER */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <div className="galaxy-card-glow p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[rgba(173,136,255,0.24)]">
                <div>
                  <h2 className="font-display font-extrabold text-xl tracking-wide text-[#f4eeff]">
                    Drop a signal
                  </h2>
                  <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#b2a3d4]">
                    Open to everyone · no login · 140 chars max
                  </p>
                </div>
                <span
                  className={`font-mono-tech text-xl font-bold tabular-nums px-2.5 py-0.5 rounded-md border ${
                    charsLeft <= 0
                      ? "bg-[#f472b6]/20 text-[#f472b6] border-[#f472b6]"
                      : charsLeft <= 25
                        ? "bg-[#fbbf24]/15 text-[#fcd34d] border-[#fbbf24]/50"
                        : "bg-[#0b051a]/80 text-[#d8b4fe] border-[rgba(173,136,255,0.28)]"
                  }`}
                >
                  {charsLeft}
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-12 gap-2.5">
                  <div className="col-span-7">
                    <label
                      htmlFor="handle"
                      className="block font-mono-tech text-[10px] uppercase tracking-wider text-[#b2a3d4] mb-1"
                    >
                      Handle (optional)
                    </label>
                    <div className="flex items-center rounded-lg bg-[#0b051a]/85 border border-[rgba(173,136,255,0.26)] focus-within:border-[#d8b4fe]">
                      <span className="pl-2.5 font-mono-tech text-xs text-[#b2a3d4]">
                        @
                      </span>
                      <input
                        id="handle"
                        type="text"
                        value={handle}
                        maxLength={MAX_HANDLE_LENGTH}
                        onChange={(e) => setHandle(e.target.value)}
                        placeholder="anon-node"
                        className="w-full bg-transparent px-1.5 py-2 text-sm font-mono-tech text-[#f4eeff] placeholder:text-[#6b5a94] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="col-span-5">
                    <span className="block font-mono-tech text-[10px] uppercase tracking-wider text-[#b2a3d4] mb-1">
                      Origin
                    </span>
                    <div className="grid grid-cols-2 rounded-lg overflow-hidden border border-[rgba(173,136,255,0.26)] bg-[#0b051a]/85 h-[38px]">
                      <button
                        type="button"
                        onClick={() => setOrigin("ATX")}
                        className={`font-mono-tech text-xs font-bold uppercase cursor-pointer transition-colors ${
                          origin === "ATX"
                            ? "bg-[#f472b6] text-[#080412]"
                            : "text-[#b2a3d4] hover:text-white"
                        }`}
                      >
                        ATX
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrigin("CYBERIA")}
                        className={`font-mono-tech text-xs font-bold uppercase cursor-pointer transition-colors ${
                          origin === "CYBERIA"
                            ? "bg-[#a855f7] text-white"
                            : "text-[#b2a3d4] hover:text-white"
                        }`}
                      >
                        CYBERIA
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="signal-text"
                    className="block font-mono-tech text-[10px] uppercase tracking-wider text-[#b2a3d4] mb-1"
                  >
                    What are you making or streaming? (140 chars)
                  </label>
                  <textarea
                    id="signal-text"
                    rows={3}
                    required
                    maxLength={MAX_SIGNAL_LENGTH}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Testing a synth loop and camera rig in East Austin for our Jan 14 kickoff..."
                    className="w-full rounded-lg bg-[#0b051a]/85 border border-[rgba(173,136,255,0.26)] focus:border-[#d8b4fe] p-3 text-sm text-[#f4eeff] placeholder:text-[#6b5a94] focus:outline-none resize-none leading-snug"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signal-url"
                    className="block font-mono-tech text-[10px] uppercase tracking-wider text-[#b2a3d4] mb-1"
                  >
                    Link (Twitch, YouTube, Kick, X, Drive, SoundCloud...)
                  </label>
                  <input
                    id="signal-url"
                    type="text"
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://twitch.tv/yourchannel"
                    className="w-full rounded-lg bg-[#0b051a]/85 border border-[rgba(173,136,255,0.26)] focus:border-[#7dd3fc] px-3 py-2 text-sm font-mono-tech text-[#7dd3fc] placeholder:text-[#6b5a94] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block font-mono-tech text-[10px] uppercase tracking-wider text-[#b2a3d4] mb-1.5">
                    Type
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SIGNAL_KINDS.map((k) => {
                      const active = kind === k.id;
                      return (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => setKind(k.id)}
                          className={`px-2.5 py-1.5 rounded-md font-mono-tech text-[11px] font-bold uppercase border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#a855f7] text-white border-[#d8b4fe]"
                              : "bg-[#0b051a]/80 text-[#b2a3d4] border-[rgba(173,136,255,0.24)] hover:border-[#d8b4fe] hover:text-white"
                          }`}
                        >
                          {k.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3 rounded-lg bg-[#0b051a]/80 border border-[rgba(173,136,255,0.24)] px-3 py-2.5 cursor-pointer hover:border-[#f472b6]/60 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isLive}
                      onChange={(e) => setIsLive(e.target.checked)}
                      className="accent-[#f472b6] w-4 h-4"
                    />
                    <span className="font-mono-tech text-xs text-[#f4eeff]">
                      I&apos;m streaming live right now
                    </span>
                  </div>
                  <span
                    className={`font-mono-tech text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      isLive
                        ? "bg-[#f472b6] text-[#080412]"
                        : "bg-[#1a1033] text-[#b2a3d4]"
                    }`}
                  >
                    Live
                  </span>
                </label>

                {formError && (
                  <div className="p-2.5 rounded-lg bg-[#f472b6]/15 border border-[#f472b6]/60 font-mono-tech text-xs text-[#f9a8d4]">
                    {formError}
                  </div>
                )}

                {flashMessage && (
                  <div className="p-2.5 rounded-lg bg-[#a855f7]/20 border border-[#d8b4fe]/60 font-mono-tech text-xs text-[#f4eeff]">
                    {flashMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="galaxy-btn-primary w-full py-3 text-xs"
                >
                  {submitting ? "Sending..." : "Post to Cyberia →"}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* SIGNAL WIRE */}
        <section className="space-y-4 pt-2">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[rgba(173,136,255,0.22)] pb-4">
            <div>
              <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.18em] text-[#d8b4fe] block">
                Signal archive
              </span>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#f4eeff]">
                Incoming transmissions ({filteredSignals.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-lg overflow-hidden border border-[rgba(173,136,255,0.24)] bg-[#0b051a]/80">
                {(["ALL", "ATX", "CYBERIA"] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setFilterOrigin(o)}
                    className={`px-2.5 py-1.5 font-mono-tech text-[11px] font-bold uppercase cursor-pointer ${
                      filterOrigin === o
                        ? "bg-[#a855f7] text-white"
                        : "text-[#b2a3d4] hover:text-white"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>

              <div className="flex items-center rounded-lg overflow-hidden border border-[rgba(173,136,255,0.24)] bg-[#0b051a]/80 flex-wrap">
                <button
                  type="button"
                  onClick={() => setFilterKind("ALL")}
                  className={`px-2.5 py-1.5 font-mono-tech text-[11px] font-bold uppercase cursor-pointer ${
                    filterKind === "ALL"
                      ? "bg-[#f472b6] text-[#080412]"
                      : "text-[#b2a3d4] hover:text-white"
                  }`}
                >
                  ALL
                </button>
                {SIGNAL_KINDS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setFilterKind(k.id)}
                    className={`px-2.5 py-1.5 font-mono-tech text-[11px] font-bold uppercase cursor-pointer ${
                      filterKind === k.id
                        ? "bg-[#f472b6] text-[#080412]"
                        : "text-[#b2a3d4] hover:text-white"
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search signals..."
                className="rounded-lg bg-[#0b051a]/80 border border-[rgba(173,136,255,0.24)] focus:border-[#d8b4fe] px-3 py-1.5 text-xs font-mono-tech text-[#f4eeff] placeholder:text-[#6b5a94] focus:outline-none w-44"
              />
            </div>
          </div>

          {filteredSignals.length === 0 ? (
            <div className="galaxy-card p-10 text-center space-y-2">
              <p className="font-display font-bold text-xl text-[#f4eeff]">
                Quiet sky so far
              </p>
              <p className="font-mono-tech text-xs text-[#b2a3d4]">
                Drop the first 140-character signal above to start shaping
                Cyberia.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSignals.map((sig) => {
                const currentlyLive =
                  sig.isLive === 1 &&
                  sig.liveExpiresAt !== null &&
                  sig.liveExpiresAt > Date.now();

                return (
                  <article
                    key={sig.id}
                    className="galaxy-card p-4 flex flex-col justify-between gap-3 hover:border-[#d8b4fe]/60 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-tech text-xs font-bold text-[#d8b4fe] truncate">
                            @{sig.handle}
                          </span>
                          <span
                            className={`font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              sig.origin === "ATX"
                                ? "bg-[#f472b6]/20 text-[#f9a8d4]"
                                : "bg-[#a855f7]/25 text-[#d8b4fe]"
                            }`}
                          >
                            {sig.origin}
                          </span>
                          <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[#160d2e] border border-[rgba(173,136,255,0.2)] text-[#b2a3d4] uppercase">
                            {sig.kind}
                          </span>
                        </div>
                        <span className="font-mono-tech text-[10px] text-[#b2a3d4] shrink-0">
                          {formatTimeAgo(sig.createdAt)}
                        </span>
                      </div>

                      <p className="text-[15px] text-[#f4eeff] leading-snug break-words">
                        {sig.text}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[rgba(173,136,255,0.2)] flex items-center justify-between gap-2">
                      <a
                        href={sig.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono-tech text-xs text-[#7dd3fc] hover:text-[#d8b4fe] truncate"
                        title={sig.url}
                      >
                        {formatDomain(sig.url)} ↗
                      </a>

                      <div className="flex items-center gap-2 shrink-0">
                        {currentlyLive && (
                          <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-bold text-[#f472b6] uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#f472b6] live-dot" />
                            live
                          </span>
                        )}
                        <span
                          className={`font-mono-tech text-[10px] uppercase px-2 py-0.5 rounded border ${
                            sig.synthesizedInVersion !== null
                              ? "border-[rgba(173,136,255,0.24)] text-[#b2a3d4]"
                              : "border-[#d8b4fe]/45 text-[#d8b4fe]"
                          }`}
                        >
                          {sig.synthesizedInVersion !== null
                            ? formatVersionTag(sig.synthesizedInVersion)
                            : "queued"}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="mt-12 border-t border-[rgba(173,136,255,0.22)] bg-[#06030e]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono-tech text-[11px] uppercase text-[#b2a3d4]">
          <div>
            <span className="text-[#d8b4fe] font-bold">CC0 / No IP</span> ·
            Cyberia belongs to everybody. Fork this club and make your own.
          </div>
          <div className="text-[#f9a8d4]">
            Rule One of Cyberia Club · ACCRU Austin
          </div>
        </div>
      </footer>
    </div>
  );
}
