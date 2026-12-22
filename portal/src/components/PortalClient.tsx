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
  if (mins < 1) return "JUST NOW";
  if (mins < 60) return `${mins}M AGO`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}H AGO`;
  const days = Math.floor(hrs / 24);
  return `${days}D AGO`;
}

function formatDomain(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname === "/" ? "" : u.pathname.slice(0, 26);
    return `${u.hostname.replace(/^www\./, "")}${path}${
      u.pathname.length > 26 ? "…" : ""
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

  // Composer state
  const [handle, setHandle] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [kind, setKind] = useState<SignalKind>("stream");
  const [origin, setOrigin] = useState<SignalOrigin>("ATX");
  const [isLive, setIsLive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [flashMessage, setFlashMessage] = useState<string | null>(null);

  // Wire filter state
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
      // silent retry on next poll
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
    // publicChronicles is sorted DESC, so previous edition is idx + 1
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
          `⚡ NARRATIVE MUTATION TRIGGERED — EDITION v${String(
            data.synthesizedChronicle.version
          ).padStart(2, "0")} SYNTHESIZED BY GEMINI!`
        );
      } else {
        setFlashMessage(
          `SIGNAL RECEIVED // ${data.pendingSignals} OF ${data.threshold} UNTIL NEXT GEMINI MUTATION`
        );
      }

      await fetchState();
    } catch {
      setFormError("Network glitch while transmitting. Try again.");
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
      {/* 90s Broadcast Ticker Tape */}
      <div className="bg-[#c8ff00] text-[#080a0f] border-b-2 border-[#080a0f] overflow-hidden py-1.5 font-mono-tech text-[11px] font-bold tracking-[0.18em] uppercase">
        <div className="marquee-track">
          {Array.from({ length: 4 }).map((_, idx) => (
            <span key={idx} className="whitespace-nowrap pr-10">
              ● RULE 01: YOU MUST STREAM IT &nbsp;///&nbsp; CYBERIA CLUB OPEN
              PLUR PORTAL &nbsp;///&nbsp; NO IP · CC0 · FORK CYBERIA
              &nbsp;///&nbsp; GTV FILM FEST: JAN 14–28 LIVE PRODUCTION · LOCK
              JAN 28 3PM CST · PREMIERE JAN 29 @ SIP HAUS ATX &nbsp;///&nbsp;
              140 CHARS MAX &nbsp;///&nbsp; SYNTHESIZED BY GEMINI &nbsp;///
            </span>
          ))}
        </div>
      </div>

      {/* Header */}
      <header className="border-b border-[#252e46] bg-[#080a0f]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="px-2.5 py-1 bg-[#c8ff00] text-[#080a0f] font-display font-bold text-lg tracking-wider leading-none border border-[#080a0f] shadow-[3px_3px_0_#00f0ff]">
              CYBERIA
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold tracking-[0.14em] text-sm sm:text-base uppercase text-[#f3f6ff]">
                  CLUB // PLUR PORTAL
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono-tech font-bold uppercase bg-[#ff2a6d]/15 text-[#ff2a6d] border border-[#ff2a6d]/50">
                  <span className="w-2 h-2 rounded-full bg-[#ff2a6d] rec-dot" />
                  REC
                </span>
              </div>
              <p className="font-mono-tech text-[10px] tracking-[0.16em] text-[#8f9bb8] uppercase">
                ACCRU · ATX ↔ CYBERIA · OPEN TELEOLOGICAL FREQUENCY
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {state && (
              <div className="hidden md:flex items-center gap-2 font-mono-tech text-[11px] uppercase">
                <span className="px-2 py-1 bg-[#0e121b] border border-[#252e46] text-[#c8ff00]">
                  {state.stats.totalSignals} SIGNALS
                </span>
                <span className="px-2 py-1 bg-[#0e121b] border border-[#252e46] text-[#00f0ff]">
                  {state.stats.uniqueNodes} NODES
                </span>
                <span className="px-2 py-1 bg-[#0e121b] border border-[#252e46] text-[#ff2a6d]">
                  ATX {state.stats.atxCount}
                </span>
                <span className="px-2 py-1 bg-[#0e121b] border border-[#252e46] text-[#f3f6ff]">
                  CYBERIA {state.stats.cyberiaCount}
                </span>
              </div>
            )}

            <Link
              href="/timeline"
              className="px-3 py-1.5 font-mono-tech text-xs font-bold uppercase tracking-wider bg-[#c8ff00]/10 text-[#c8ff00] border border-[#c8ff00] hover:bg-[#c8ff00] hover:text-[#080a0f] transition-colors"
            >
              TIMELINE
            </Link>
            <Link
              href="/join"
              className="px-3 py-1.5 font-mono-tech text-xs font-bold uppercase tracking-wider bg-[#00f0ff]/10 text-[#00f0ff] border border-[#00f0ff] hover:bg-[#00f0ff] hover:text-[#080a0f] transition-colors"
            >
              PARTY QR
            </Link>
            <Link
              href="/admin"
              className="px-2.5 py-1.5 font-mono-tech text-xs uppercase tracking-wider text-[#8f9bb8] border border-[#252e46] hover:text-[#f3f6ff] hover:border-[#8f9bb8] transition-colors"
            >
              DECK
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* ON AIR LIVE STREAM STRIP */}
        <section aria-label="Live Streams On Air">
          {state && state.liveSignals.length > 0 ? (
            <div className="club-box border-[#ff2a6d] p-4 bg-[#130b14]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 font-mono-tech text-xs font-bold tracking-[0.2em] uppercase text-[#ff2a6d]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ff2a6d] rec-dot" />
                  ON AIR NOW ({state.liveSignals.length}) — WATCH THE PLUR BUILD
                  LIVE
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.liveSignals.map((sig) => (
                  <div
                    key={sig.id}
                    className="bg-[#080a0f] border border-[#ff2a6d]/50 p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono-tech text-xs font-bold text-[#c8ff00]">
                          @{sig.handle}
                        </span>
                        <span className="font-mono-tech text-[10px] px-1.5 py-0.5 bg-[#ff2a6d]/20 text-[#ff2a6d] uppercase">
                          {sig.origin} · LIVE
                        </span>
                      </div>
                      <p className="text-sm text-[#f3f6ff] leading-snug">
                        {sig.text}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#252e46]">
                      <a
                        href={sig.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono-tech text-xs font-bold text-[#00f0ff] hover:underline uppercase"
                      >
                        TUNE IN ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => handleEndLive(sig.id)}
                        className="font-mono-tech text-[10px] text-[#8f9bb8] hover:text-[#ff2a6d] uppercase cursor-pointer"
                      >
                        [OFF AIR]
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="border border-dashed border-[#252e46] bg-[#0e121b]/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono-tech text-xs text-[#8f9bb8] uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[#8f9bb8]" />
                ON AIR: 0 LIVE NODES RIGHT NOW — FLIP THE &ldquo;LIVE NOW&rdquo;
                SWITCH WHEN YOU START STREAMING
              </div>
              <span className="font-mono-tech text-[11px] text-[#c8ff00] uppercase">
                RULE 01: STREAM EVERYTHING
              </span>
            </div>
          )}
        </section>

        {/* MAIN SPLIT: LIVING CHRONICLE + 140-CHAR TRANSMITTER */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: LIVING CHRONICLE */}
          <div className="lg:col-span-7 space-y-4">
            <div className="club-box-cyan scanlines p-5 sm:p-7">
              {/* Edition bar + Version Scrubber */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#252e46]">
                <div>
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#00f0ff] block">
                    THE LIVING CHRONICLE // UNDERSTANDING SPACE
                  </span>
                  <span className="font-mono-tech text-[10px] text-[#8f9bb8] uppercase">
                    AUTO-REWRITTEN BY GEMINI EVERY {threshold} SIGNALS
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
                        title="Rewind past zero // Secret founding tape (-01)"
                        className={`px-2 py-1 font-mono-tech text-[11px] font-bold uppercase border transition-all cursor-pointer ${
                          activeChronicle?.version === -1
                            ? "bg-[#ffb800] text-[#080a0f] border-[#ffb800]"
                            : "bg-transparent text-[#5a6482] border-dashed border-[#2c3552] hover:border-[#ffb800] hover:text-[#ffb800]"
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
                          className={`px-2 py-1 font-mono-tech text-[11px] font-bold uppercase border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#c8ff00] text-[#080a0f] border-[#c8ff00]"
                              : "bg-[#080a0f] text-[#8f9bb8] border-[#252e46] hover:border-[#00f0ff] hover:text-[#f3f6ff]"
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
                        className={`px-2 py-1 font-mono-tech text-[11px] font-bold uppercase border transition-colors cursor-pointer ${
                          showInlineDiff
                            ? "bg-[#ff2a6d] text-[#080a0f] border-[#ff2a6d]"
                            : "bg-[#080a0f] text-[#ff2a6d] border-[#ff2a6d]/60 hover:bg-[#ff2a6d]/15"
                        }`}
                      >
                        {showInlineDiff ? "HIDE DIFF" : "DIFF"}
                      </button>
                    )}
                    <Link
                      href="/timeline"
                      className="px-2 py-1 font-mono-tech text-[11px] font-bold uppercase border border-[#00f0ff] text-[#00f0ff] hover:bg-[#00f0ff] hover:text-[#080a0f] transition-colors"
                    >
                      SCRUB ↗
                    </Link>
                  </div>
                )}
              </div>

              {/* Next Mutation Equalizer Meter */}
              <div className="my-4 bg-[#080a0f] border border-[#252e46] p-3">
                <div className="flex items-center justify-between gap-2 mb-2 font-mono-tech text-[11px] uppercase">
                  <span className="text-[#c8ff00] font-bold">
                    NEXT MUTATION CHARGE: {pending} / {threshold} SIGNALS
                  </span>
                  <span className="text-[#8f9bb8]">
                    {state?.stats.geminiConfigured
                      ? `ENGINE: ${state.stats.geminiModel.toUpperCase()}`
                      : "GEMINI KEY PENDING"}
                  </span>
                </div>
                <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${threshold}, minmax(0, 1fr))` }}>
                  {meterSlots.map((filled, idx) => (
                    <div
                      key={idx}
                      className={`h-3 border transition-all ${
                        filled
                          ? "bg-[#c8ff00] border-[#c8ff00] shadow-[0_0_10px_rgba(200,255,0,0.45)]"
                          : "bg-[#141926] border-[#252e46]"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Chronicle Body */}
              {loading && !activeChronicle ? (
                <div className="py-12 font-mono-tech text-xs text-[#8f9bb8] uppercase tracking-widest">
                  TUNING INTO CYBERIA FREQUENCY...
                </div>
              ) : activeChronicle ? (
                <article className="space-y-4">
                  {activeChronicle.version === -1 && <FoundingTapeViewer />}

                  <div className="flex flex-wrap items-center gap-3 font-mono-tech text-[11px] text-[#8f9bb8] uppercase">
                    <span>EDITION {formatVersionTag(activeChronicle.version)}</span>
                    <span>•</span>
                    <span>{activeChronicle.signalCount} TOTAL SIGNALS</span>
                    <span>•</span>
                    <span>{formatTimeAgo(activeChronicle.createdAt)}</span>
                    <span>•</span>
                    <span className="text-[#00f0ff]">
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
            <div className="club-box-acid p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#252e46]">
                <div>
                  <h2 className="font-display font-bold text-xl uppercase tracking-wider text-[#c8ff00]">
                    TRANSMIT SIGNAL
                  </h2>
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#8f9bb8]">
                    NO LOGIN · NO IP · 140 CHARS MAX
                  </p>
                </div>
                <span
                  className={`font-mono-tech text-2xl font-bold tabular-nums px-2 py-0.5 border ${
                    charsLeft <= 0
                      ? "bg-[#ff2a6d]/20 text-[#ff2a6d] border-[#ff2a6d]"
                      : charsLeft <= 25
                        ? "bg-[#ffb800]/15 text-[#ffb800] border-[#ffb800]"
                        : "bg-[#080a0f] text-[#c8ff00] border-[#252e46]"
                  }`}
                >
                  {charsLeft}
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Handle + Origin */}
                <div className="grid grid-cols-12 gap-2.5">
                  <div className="col-span-7">
                    <label
                      htmlFor="handle"
                      className="block font-mono-tech text-[10px] uppercase tracking-widest text-[#8f9bb8] mb-1"
                    >
                      NODE HANDLE (OPTIONAL)
                    </label>
                    <div className="flex items-center bg-[#080a0f] border border-[#252e46] focus-within:border-[#c8ff00]">
                      <span className="pl-2.5 font-mono-tech text-xs text-[#8f9bb8]">
                        @
                      </span>
                      <input
                        id="handle"
                        type="text"
                        value={handle}
                        maxLength={MAX_HANDLE_LENGTH}
                        onChange={(e) => setHandle(e.target.value)}
                        placeholder="anon-node"
                        className="w-full bg-transparent px-1.5 py-2 text-sm font-mono-tech text-[#f3f6ff] placeholder:text-[#4e5975] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="col-span-5">
                    <span className="block font-mono-tech text-[10px] uppercase tracking-widest text-[#8f9bb8] mb-1">
                      ORIGIN
                    </span>
                    <div className="grid grid-cols-2 border border-[#252e46] bg-[#080a0f] h-[38px]">
                      <button
                        type="button"
                        onClick={() => setOrigin("ATX")}
                        className={`font-mono-tech text-xs font-bold uppercase cursor-pointer transition-colors ${
                          origin === "ATX"
                            ? "bg-[#ff2a6d] text-[#080a0f]"
                            : "text-[#8f9bb8] hover:text-[#f3f6ff]"
                        }`}
                      >
                        ATX
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrigin("CYBERIA")}
                        className={`font-mono-tech text-xs font-bold uppercase cursor-pointer transition-colors ${
                          origin === "CYBERIA"
                            ? "bg-[#00f0ff] text-[#080a0f]"
                            : "text-[#8f9bb8] hover:text-[#f3f6ff]"
                        }`}
                      >
                        CYBERIA
                      </button>
                    </div>
                  </div>
                </div>

                {/* 140-char Transmission */}
                <div>
                  <label
                    htmlFor="signal-text"
                    className="block font-mono-tech text-[10px] uppercase tracking-widest text-[#8f9bb8] mb-1"
                  >
                    WHAT ARE YOU MAKING / STREAMING? (140 CHARS)
                  </label>
                  <textarea
                    id="signal-text"
                    rows={3}
                    required
                    maxLength={MAX_SIGNAL_LENGTH}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Going live from Red River with two VHS cams & a synth rig. Hunting the sound of Cyberia..."
                    className="w-full bg-[#080a0f] border border-[#252e46] focus:border-[#c8ff00] p-3 text-sm text-[#f3f6ff] placeholder:text-[#4e5975] focus:outline-none resize-none leading-snug"
                  />
                </div>

                {/* URL */}
                <div>
                  <label
                    htmlFor="signal-url"
                    className="block font-mono-tech text-[10px] uppercase tracking-widest text-[#8f9bb8] mb-1"
                  >
                    LINK (TWITCH, YOUTUBE, KICK, X, DRIVE, SOUNDCLOUD...)
                  </label>
                  <input
                    id="signal-url"
                    type="text"
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://twitch.tv/yourchannel"
                    className="w-full bg-[#080a0f] border border-[#252e46] focus:border-[#00f0ff] px-3 py-2 text-sm font-mono-tech text-[#00f0ff] placeholder:text-[#4e5975] focus:outline-none"
                  />
                </div>

                {/* Kind chips */}
                <div>
                  <span className="block font-mono-tech text-[10px] uppercase tracking-widest text-[#8f9bb8] mb-1.5">
                    SIGNAL TYPE
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SIGNAL_KINDS.map((k) => {
                      const active = kind === k.id;
                      return (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => setKind(k.id)}
                          className={`px-2.5 py-1.5 font-mono-tech text-[11px] font-bold uppercase border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#c8ff00] text-[#080a0f] border-[#c8ff00]"
                              : "bg-[#080a0f] text-[#8f9bb8] border-[#252e46] hover:border-[#f3f6ff] hover:text-[#f3f6ff]"
                          }`}
                        >
                          {k.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live toggle */}
                <label className="flex items-center justify-between gap-3 bg-[#080a0f] border border-[#252e46] px-3 py-2.5 cursor-pointer hover:border-[#ff2a6d]/60 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isLive}
                      onChange={(e) => setIsLive(e.target.checked)}
                      className="accent-[#ff2a6d] w-4 h-4"
                    />
                    <span className="font-mono-tech text-xs uppercase text-[#f3f6ff]">
                      I AM STREAMING LIVE RIGHT NOW
                    </span>
                  </div>
                  <span
                    className={`font-mono-tech text-[10px] font-bold uppercase px-1.5 py-0.5 ${
                      isLive
                        ? "bg-[#ff2a6d] text-[#080a0f]"
                        : "bg-[#141926] text-[#8f9bb8]"
                    }`}
                  >
                    ON AIR
                  </span>
                </label>

                {formError && (
                  <div className="p-2.5 bg-[#ff2a6d]/15 border border-[#ff2a6d] font-mono-tech text-xs text-[#ff2a6d]">
                    ERR // {formError}
                  </div>
                )}

                {flashMessage && (
                  <div className="p-2.5 bg-[#c8ff00]/15 border border-[#c8ff00] font-mono-tech text-xs text-[#c8ff00]">
                    {flashMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="club-btn-acid w-full py-3 text-base"
                >
                  {submitting ? "TRANSMITTING..." : "TRANSMIT TO CYBERIA →"}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* THE SIGNAL WIRE (ARCHIVE FEED) */}
        <section className="space-y-4 pt-2">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#252e46] pb-4">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#c8ff00] block">
                LIVE SIGNAL WIRE &amp; FOOTAGE BIN
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl uppercase tracking-wide text-[#f3f6ff]">
                INCOMING TRANSMISSIONS ({filteredSignals.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center border border-[#252e46] bg-[#0e121b]">
                {(["ALL", "ATX", "CYBERIA"] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setFilterOrigin(o)}
                    className={`px-2.5 py-1.5 font-mono-tech text-[11px] font-bold uppercase cursor-pointer ${
                      filterOrigin === o
                        ? "bg-[#00f0ff] text-[#080a0f]"
                        : "text-[#8f9bb8] hover:text-[#f3f6ff]"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>

              <div className="flex items-center border border-[#252e46] bg-[#0e121b] flex-wrap">
                <button
                  type="button"
                  onClick={() => setFilterKind("ALL")}
                  className={`px-2.5 py-1.5 font-mono-tech text-[11px] font-bold uppercase cursor-pointer ${
                    filterKind === "ALL"
                      ? "bg-[#c8ff00] text-[#080a0f]"
                      : "text-[#8f9bb8] hover:text-[#f3f6ff]"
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
                        ? "bg-[#c8ff00] text-[#080a0f]"
                        : "text-[#8f9bb8] hover:text-[#f3f6ff]"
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
                placeholder="Filter handle or text..."
                className="bg-[#0e121b] border border-[#252e46] focus:border-[#00f0ff] px-3 py-1.5 text-xs font-mono-tech text-[#f3f6ff] placeholder:text-[#5b6685] focus:outline-none w-48"
              />
            </div>
          </div>

          {filteredSignals.length === 0 ? (
            <div className="club-box p-10 text-center space-y-2">
              <p className="font-display text-xl uppercase text-[#f3f6ff]">
                STATIC ON THIS FREQUENCY
              </p>
              <p className="font-mono-tech text-xs text-[#8f9bb8] uppercase">
                BE THE FIRST NODE TO TRANSMIT A 140-CHAR SIGNAL ABOVE.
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
                    className="club-box p-4 flex flex-col justify-between gap-3 hover:border-[#00f0ff]/70 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-tech text-xs font-bold text-[#c8ff00] truncate">
                            @{sig.handle}
                          </span>
                          <span
                            className={`font-mono-tech text-[10px] font-bold px-1.5 py-0.5 uppercase ${
                              sig.origin === "ATX"
                                ? "bg-[#ff2a6d]/20 text-[#ff2a6d]"
                                : "bg-[#00f0ff]/15 text-[#00f0ff]"
                            }`}
                          >
                            {sig.origin}
                          </span>
                          <span className="font-mono-tech text-[10px] px-1.5 py-0.5 bg-[#141926] border border-[#252e46] text-[#8f9bb8] uppercase">
                            {sig.kind}
                          </span>
                        </div>
                        <span className="font-mono-tech text-[10px] text-[#8f9bb8] shrink-0">
                          {formatTimeAgo(sig.createdAt)}
                        </span>
                      </div>

                      <p className="text-[15px] text-[#f3f6ff] leading-snug break-words">
                        {sig.text}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#252e46] flex items-center justify-between gap-2">
                      <a
                        href={sig.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono-tech text-xs text-[#00f0ff] hover:text-[#c8ff00] truncate"
                        title={sig.url}
                      >
                        {formatDomain(sig.url)} ↗
                      </a>

                      <div className="flex items-center gap-2 shrink-0">
                        {currentlyLive && (
                          <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-bold text-[#ff2a6d] uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a6d] rec-dot" />
                            LIVE
                          </span>
                        )}
                        <span
                          className={`font-mono-tech text-[10px] uppercase px-1.5 py-0.5 border ${
                            sig.synthesizedInVersion !== null
                              ? "border-[#252e46] text-[#8f9bb8]"
                              : "border-[#c8ff00]/40 text-[#c8ff00]"
                          }`}
                        >
                          {sig.synthesizedInVersion !== null
                            ? `v${String(sig.synthesizedInVersion).padStart(2, "0")}`
                            : "QUEUED"}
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

      {/* Anti-IP / Open Culture Footer */}
      <footer className="mt-12 border-t border-[#252e46] bg-[#06080c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono-tech text-[11px] uppercase text-[#8f9bb8]">
          <div>
            <span className="text-[#c8ff00] font-bold">CC0 / NO IP</span> —
            CYBERIA IS A DECENTRALIZED PLUR. FORK THIS CLUB &amp; MAKE YOUR OWN
            CYBERIA.
          </div>
          <div className="text-[#00f0ff]">
            ACCRU · GTV FILM FEST · JAN 14–28, 2027 · AUSTIN TX
          </div>
        </div>
      </footer>
    </div>
  );
}
