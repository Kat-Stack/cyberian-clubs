"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChronicleDiffView,
  type ChronicleViewModel,
} from "@/components/ChronicleDiffView";
import { FoundingTapeViewer } from "@/components/FoundingTapeViewer";
import { formatVersionTag } from "@/lib/constants";

interface SignalItem {
  id: number;
  handle: string;
  text: string;
  url: string;
  kind: string;
  origin: string;
  isLive: number;
  synthesizedInVersion: number | null;
  createdAt: number;
}

interface TimelineEvent {
  id: string;
  type: "chronicle" | "signal";
  timestamp: number;
  version?: number;
  headline?: string;
  model?: string;
  newSignalCount?: number;
  signal?: SignalItem;
}

interface TimelineData {
  chronicles: ChronicleViewModel[];
  signalsByVersion: Record<string, SignalItem[]>;
  pendingSignals: SignalItem[];
  events: TimelineEvent[];
  stats: {
    totalVersions: number;
    totalSignals: number;
    uniqueNodes: number;
    threshold: number;
    firstEventAt: number | null;
    lastEventAt: number | null;
  };
}

function formatStamp(ts: number): string {
  try {
    return new Date(ts).toLocaleString("en-US", {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  } catch {
    return String(ts);
  }
}

function formatDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return url.slice(0, 28);
  }
}

export default function TimelineClient() {
  const [data, setData] = useState<TimelineData | null>(null);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [compareMode, setCompareMode] = useState<"prev" | "genesis" | "off">("prev");
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState<number>(3500);
  const [ledgerFilter, setLedgerFilter] = useState<"all" | "chronicle" | "signal">("all");

  const loadTimeline = useCallback(async (jumpToLatest = false) => {
    try {
      const res = await fetch("/api/timeline", { cache: "no-store" });
      if (!res.ok) return;
      const json: TimelineData = await res.json();
      setData(json);
      if (jumpToLatest && json.chronicles.length > 0) {
        setIndex(json.chronicles.length - 1);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTimeline(true);
    const poll = setInterval(() => loadTimeline(false), 20000);
    return () => clearInterval(poll);
  }, [loadTimeline]);

  const maxIndex = Math.max(0, (data?.chronicles.length ?? 1) - 1);
  const clampedIndex = Math.min(index, maxIndex);

  // Auto-play VCR loop
  useEffect(() => {
    if (!playing || !data || data.chronicles.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((curr) => {
        if (curr >= data.chronicles.length - 1) {
          setPlaying(false);
          return curr;
        }
        return curr + 1;
      });
    }, speedMs);
    return () => clearInterval(timer);
  }, [playing, speedMs, data]);

  // Keyboard shortcuts: ArrowLeft / ArrowRight scrub, Space play/pause, D toggle diff
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setPlaying(false);
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setPlaying(false);
        setIndex((i) => Math.min(maxIndex, i + 1));
      } else if (e.key === " ") {
        e.preventDefault();
        if (maxIndex > 0) {
          setIndex((curr) => (curr >= maxIndex ? 0 : curr));
          setPlaying((p) => !p);
        }
      } else if (e.key.toLowerCase() === "d") {
        setCompareMode((m) => (m === "off" ? "prev" : "off"));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maxIndex]);

  const currentChronicle = data?.chronicles[clampedIndex] ?? null;
  const compareChronicle = useMemo(() => {
    if (!data || !currentChronicle || compareMode === "off") return null;
    if (currentChronicle.version < 0) return null;
    if (compareMode === "genesis") {
      const zero = data.chronicles.find((c) => c.version === 0);
      return zero && zero.version !== currentChronicle.version ? zero : null;
    }
    const prev = clampedIndex > 0 ? data.chronicles[clampedIndex - 1] : null;
    return prev && prev.version >= 0 ? prev : null;
  }, [data, currentChronicle, compareMode, clampedIndex]);

  const triggeringSignals = useMemo(() => {
    if (!data || !currentChronicle) return [];
    return data.signalsByVersion[String(currentChronicle.version)] ?? [];
  }, [data, currentChronicle]);

  const filteredEvents = useMemo(() => {
    if (!data) return [];
    return [...data.events]
      .reverse()
      .filter((ev) => ledgerFilter === "all" || ev.type === ledgerFilter);
  }, [data, ledgerFilter]);

  function togglePlay() {
    if (maxIndex === 0) return;
    if (!playing && clampedIndex >= maxIndex) {
      setIndex(0);
    }
    setPlaying((p) => !p);
  }

  function exportJson() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cyberia-birth-timeline-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportMarkdown() {
    if (!data) return;
    const lines: string[] = [
      "# CYBERIA // BIRTH TIMELINE & PUBLIC MODIFICATION ARCHIVE (CC0 / NO IP)",
      "",
      `- **Chronicle Editions:** ${data.stats.totalVersions}`,
      `- **Total Signals:** ${data.stats.totalSignals}`,
      `- **Unique Nodes:** ${data.stats.uniqueNodes}`,
      "",
      "---",
      "",
    ];

    for (const c of data.chronicles) {
      lines.push(
        `## ${formatVersionTag(c.version)} — ${c.headline}`,
        `*${new Date(c.createdAt).toISOString()} · Model: ${c.model} · Total signals: ${c.signalCount}*`,
        "",
        c.narrative,
        ""
      );
      if (c.threads.length > 0) {
        lines.push(`**Understanding Space Motifs:** ${c.threads.map((t) => `#${t}`).join(", ")}`, "");
      }
      if (c.quests.length > 0) {
        lines.push("**Open Quests:**");
        c.quests.forEach((q, idx) => lines.push(`${idx + 1}. ${q}`));
        lines.push("");
      }
      const sigs = data.signalsByVersion[String(c.version)] ?? [];
      if (sigs.length > 0) {
        lines.push(`**Triggering Signals (${sigs.length}):**`);
        for (const s of sigs) {
          lines.push(`- **@${s.handle}** (${s.origin}/${s.kind}): "${s.text}" — ${s.url}`);
        }
        lines.push("");
      }
      lines.push("---", "");
    }

    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cyberia-birth-chronicle-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-[#252e46] bg-[#080a0f]/95 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="px-2.5 py-1 bg-[#c8ff00] text-[#080a0f] font-display font-bold text-base tracking-wider border border-[#080a0f] shadow-[3px_3px_0_#00f0ff]"
            >
              ← CYBERIA
            </Link>
            <div>
              <h1 className="font-display font-bold text-base sm:text-lg uppercase tracking-[0.14em] text-[#f3f6ff]">
                BIRTH TIMELINE // PUBLIC VERSION CONTROL
              </h1>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#8f9bb8]">
                SCRUB EVERY MUTATION · INSPECT DIFFS · OPEN PUBLIC AUDIT LOG
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={exportMarkdown}
              disabled={!data}
              className="px-2.5 py-1.5 font-mono-tech text-[11px] font-bold uppercase border border-[#c8ff00]/60 text-[#c8ff00] hover:bg-[#c8ff00] hover:text-[#080a0f] transition-colors cursor-pointer disabled:opacity-40"
            >
              EXPORT .MD
            </button>
            <button
              type="button"
              onClick={exportJson}
              disabled={!data}
              className="px-2.5 py-1.5 font-mono-tech text-[11px] font-bold uppercase border border-[#00f0ff]/60 text-[#00f0ff] hover:bg-[#00f0ff] hover:text-[#080a0f] transition-colors cursor-pointer disabled:opacity-40"
            >
              EXPORT .JSON
            </button>
            <Link
              href="/join"
              className="px-2.5 py-1.5 font-mono-tech text-[11px] uppercase border border-[#252e46] text-[#8f9bb8] hover:text-[#f3f6ff]"
            >
              PARTY QR
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* VCR TAPE DECK SCRUBBER */}
        <section className="club-box-acid p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Transport controls */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setIndex(0);
                }}
                disabled={clampedIndex === 0}
                title="Jump to Genesis v00"
                className="px-2.5 py-1.5 bg-[#080a0f] border border-[#252e46] font-mono-tech text-xs text-[#f3f6ff] hover:border-[#c8ff00] disabled:opacity-35 cursor-pointer"
              >
                |◀
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setIndex((i) => Math.max(0, i - 1));
                }}
                disabled={clampedIndex === 0}
                title="Previous edition (Left Arrow)"
                className="px-2.5 py-1.5 bg-[#080a0f] border border-[#252e46] font-mono-tech text-xs text-[#f3f6ff] hover:border-[#c8ff00] disabled:opacity-35 cursor-pointer"
              >
                ◀ PREV
              </button>
              <button
                type="button"
                onClick={togglePlay}
                disabled={maxIndex === 0}
                title="Auto-play evolution (Spacebar)"
                className="club-btn-acid px-4 py-1.5 text-xs"
              >
                {playing ? "❚❚ PAUSE" : "▶ PLAY BIRTH"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setIndex((i) => Math.min(maxIndex, i + 1));
                }}
                disabled={clampedIndex >= maxIndex}
                title="Next edition (Right Arrow)"
                className="px-2.5 py-1.5 bg-[#080a0f] border border-[#252e46] font-mono-tech text-xs text-[#f3f6ff] hover:border-[#c8ff00] disabled:opacity-35 cursor-pointer"
              >
                NEXT ▶
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setIndex(maxIndex);
                }}
                disabled={clampedIndex >= maxIndex}
                title="Jump to Latest"
                className="px-2.5 py-1.5 bg-[#080a0f] border border-[#252e46] font-mono-tech text-xs text-[#f3f6ff] hover:border-[#c8ff00] disabled:opacity-35 cursor-pointer"
              >
                ▶|
              </button>

              <button
                type="button"
                onClick={() => setSpeedMs((s) => (s === 3500 ? 1800 : 3500))}
                className="ml-1 px-2 py-1.5 bg-[#080a0f] border border-[#252e46] font-mono-tech text-[11px] text-[#00f0ff] cursor-pointer"
                title="Playback speed"
              >
                {speedMs === 3500 ? "1X" : "2X"}
              </button>
            </div>

            {/* Diff mode switcher */}
            <div className="flex items-center gap-1 bg-[#080a0f] border border-[#252e46] p-1 font-mono-tech text-[11px] uppercase">
              <button
                type="button"
                onClick={() => setCompareMode("prev")}
                className={`px-2.5 py-1 cursor-pointer ${
                  compareMode === "prev"
                    ? "bg-[#c8ff00] text-[#080a0f] font-bold"
                    : "text-[#8f9bb8] hover:text-[#f3f6ff]"
                }`}
              >
                DIFF PREV
              </button>
              <button
                type="button"
                onClick={() => setCompareMode("genesis")}
                className={`px-2.5 py-1 cursor-pointer ${
                  compareMode === "genesis"
                    ? "bg-[#00f0ff] text-[#080a0f] font-bold"
                    : "text-[#8f9bb8] hover:text-[#f3f6ff]"
                }`}
              >
                DIFF VS v00
              </button>
              <button
                type="button"
                onClick={() => setCompareMode("off")}
                className={`px-2.5 py-1 cursor-pointer ${
                  compareMode === "off"
                    ? "bg-[#ff2a6d] text-[#080a0f] font-bold"
                    : "text-[#8f9bb8] hover:text-[#f3f6ff]"
                }`}
              >
                CLEAN READ
              </button>
            </div>
          </div>

          {/* Scrubbing Range Slider & Tick Marks */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase text-[#8f9bb8]">
              <span className="text-[#c8ff00] font-bold">
                TAPE HEAD: {formatVersionTag(currentChronicle?.version ?? 0)} /{" "}
                {formatVersionTag(data?.chronicles[maxIndex]?.version ?? 0)}
              </span>
              <span>
                {currentChronicle ? formatStamp(currentChronicle.createdAt) : "—"}
              </span>
              <span className="hidden sm:inline text-[#00f0ff]">
                KEYS: ←/→ SCRUB · SPACE PLAY · D DIFF
              </span>
            </div>

            <input
              type="range"
              aria-label="Scrub Cyberia Chronicle timeline"
              min={0}
              max={maxIndex}
              step={1}
              value={clampedIndex}
              disabled={maxIndex === 0}
              onChange={(e) => {
                setPlaying(false);
                setIndex(Number(e.target.value));
              }}
              className="w-full accent-[#c8ff00] h-2 bg-[#080a0f] cursor-pointer"
            />

            {/* Clickable version ticks */}
            {data && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {data.chronicles.map((c, idx) => {
                  const active = idx === clampedIndex;
                  const isSecret = c.version < 0;
                  return (
                    <button
                      key={c.version}
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setIndex(idx);
                      }}
                      title={
                        isSecret
                          ? "Hidden founding tape (-01)"
                          : `Jump to ${formatVersionTag(c.version)}`
                      }
                      className={`px-2.5 py-1 font-mono-tech text-[11px] font-bold uppercase border shrink-0 cursor-pointer transition-colors ${
                        active
                          ? isSecret
                            ? "bg-[#ffb800] text-[#080a0f] border-[#ffb800]"
                            : "bg-[#c8ff00] text-[#080a0f] border-[#c8ff00]"
                          : isSecret
                            ? "bg-[#080a0f] text-[#ffb800]/75 border-dashed border-[#ffb800]/50 hover:border-[#ffb800] hover:text-[#ffb800]"
                            : "bg-[#080a0f] text-[#8f9bb8] border-[#252e46] hover:border-[#00f0ff] hover:text-[#f3f6ff]"
                      }`}
                    >
                      {isSecret ? "★ -01" : formatVersionTag(c.version)}
                      {!isSecret && (
                        <span className="ml-1 opacity-70 text-[10px]">
                          ({c.signalCount})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* MAIN STAGE: SCRUBBED CHRONICLE + CAUSAL SIGNALS */}
        {loading || !currentChronicle ? (
          <div className="club-box p-12 text-center font-mono-tech text-xs uppercase text-[#8f9bb8]">
            REWINDING CYBERIA ARCHIVE TAPE...
          </div>
        ) : (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Chronicle Diff View */}
            <div className="lg:col-span-8 club-box-cyan scanlines p-5 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#252e46] font-mono-tech text-[11px] uppercase text-[#8f9bb8]">
                <span className="text-[#00f0ff] font-bold">
                  EDITION {formatVersionTag(currentChronicle.version)} //{" "}
                  {currentChronicle.version < 0
                    ? "EASTER EGG: FOUNDING BRAINSTORM"
                    : currentChronicle.version === 0
                      ? "GENESIS BROADCAST"
                      : `MUTATED BY ${currentChronicle.newSignalCount} NEW SIGNALS`}
                </span>
                <span>
                  {currentChronicle.signalCount} CUMULATIVE SIGNALS ·{" "}
                  {currentChronicle.model}
                </span>
              </div>

              {currentChronicle.version === -1 && <FoundingTapeViewer />}

              <ChronicleDiffView
                current={currentChronicle}
                previous={compareChronicle}
                showDiff={compareMode !== "off"}
              />
            </div>

            {/* RIGHT: Exact Causal Signals that produced this edition */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="club-box p-4 sm:p-5 space-y-3">
                <div className="border-b border-[#252e46] pb-2.5">
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#ff2a6d] block">
                    CAUSAL INPUTS
                  </span>
                  <h3 className="font-display font-bold text-lg uppercase text-[#f3f6ff]">
                    {currentChronicle.version < 0
                      ? "BEFORE SIGNAL ZERO"
                      : currentChronicle.version === 0
                        ? "GENESIS SEED (0 SIGNALS)"
                        : `SIGNALS THAT TRIGGERED ${formatVersionTag(
                            currentChronicle.version
                          )} (${triggeringSignals.length})`}
                  </h3>
                </div>

                {triggeringSignals.length === 0 ? (
                  <p className="font-mono-tech text-xs text-[#8f9bb8] leading-relaxed">
                    {currentChronicle.version < 0
                      ? "Hidden pre-transmission recorded on the Winter Solstice when Vesper & Vera first sketched Cyberian Clubs and this portal."
                      : currentChronicle.version === 0
                        ? "Edition v00 is the initial open frequency before the first human transmissions arrived."
                        : "No individual signal records attached to this edition."}
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {triggeringSignals.map((sig) => (
                      <li
                        key={sig.id}
                        className="bg-[#080a0f] border border-[#252e46] p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono-tech text-[11px]">
                          <span className="text-[#c8ff00] font-bold">
                            @{sig.handle}
                          </span>
                          <span className="text-[#8f9bb8] uppercase">
                            {sig.origin} · {sig.kind}
                          </span>
                        </div>
                        <p className="text-sm text-[#f3f6ff] leading-snug">
                          {sig.text}
                        </p>
                        <a
                          href={sig.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block font-mono-tech text-[11px] text-[#00f0ff] hover:underline"
                        >
                          {formatDomain(sig.url)} ↗
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Queued signals waiting for next mutation */}
              {data && data.pendingSignals.length > 0 && (
                <div className="club-box border-[#c8ff00]/50 p-4 space-y-2.5">
                  <div className="font-mono-tech text-[11px] font-bold uppercase text-[#c8ff00]">
                    QUEUED FOR NEXT MUTATION ({data.pendingSignals.length} /{" "}
                    {data.stats.threshold})
                  </div>
                  <ul className="space-y-2">
                    {data.pendingSignals.map((sig) => (
                      <li
                        key={sig.id}
                        className="bg-[#080a0f] border border-[#252e46] px-3 py-2 text-xs space-y-1"
                      >
                        <div className="font-mono-tech text-[10px] text-[#00f0ff]">
                          @{sig.handle} · {sig.origin} · {sig.kind.toUpperCase()}
                        </div>
                        <p className="text-[#dde4f8]">{sig.text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </section>
        )}

        {/* PUBLIC MODIFICATION LEDGER (OPEN GIT LOG) */}
        <section className="club-box p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252e46] pb-3">
            <div>
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#00f0ff] block">
                TRANSPARENT PUBLIC AUDIT TRAIL
              </span>
              <h2 className="font-display font-bold text-xl sm:text-2xl uppercase text-[#f3f6ff]">
                COMPLETE MODIFICATION LOG ({filteredEvents.length})
              </h2>
            </div>

            <div className="flex items-center border border-[#252e46] bg-[#080a0f] font-mono-tech text-[11px] uppercase">
              {(
                [
                  ["all", "ALL EVENTS"],
                  ["chronicle", "MUTATIONS"],
                  ["signal", "SIGNALS"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLedgerFilter(key)}
                  className={`px-2.5 py-1.5 cursor-pointer ${
                    ledgerFilter === key
                      ? "bg-[#c8ff00] text-[#080a0f] font-bold"
                      : "text-[#8f9bb8] hover:text-[#f3f6ff]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#252e46] max-h-[520px] overflow-y-auto pr-1">
            {filteredEvents.map((ev) => {
              if (ev.type === "chronicle") {
                const targetIdx =
                  data?.chronicles.findIndex((c) => c.version === ev.version) ?? -1;
                const isSelected = targetIdx === clampedIndex;
                return (
                  <div
                    key={ev.id}
                    className={`py-3 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      isSelected ? "bg-[#c8ff00]/10" : ""
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span
                        className={`px-2 py-0.5 font-mono-tech text-[11px] font-bold uppercase shrink-0 ${
                          (ev.version ?? 0) < 0
                            ? "bg-[#ffb800] text-[#080a0f]"
                            : "bg-[#c8ff00] text-[#080a0f]"
                        }`}
                      >
                        {(ev.version ?? 0) < 0
                          ? "★ FOUNDING -01"
                          : `MUTATION ${formatVersionTag(ev.version ?? 0)}`}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm uppercase text-[#f3f6ff] truncate">
                          {ev.headline}
                        </div>
                        <div className="font-mono-tech text-[10px] text-[#8f9bb8] uppercase">
                          {formatStamp(ev.timestamp)} · ENGINE: {ev.model} ·{" "}
                          {(ev.version ?? 0) < 0
                            ? "SECRET PRE-TRANSMISSION TAPE"
                            : ev.version === 0
                              ? "INITIAL SEED"
                              : `+${ev.newSignalCount} SIGNALS WOVEN`}
                        </div>
                      </div>
                    </div>
                    {targetIdx >= 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setIndex(targetIdx);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="px-2.5 py-1 font-mono-tech text-[11px] uppercase border border-[#00f0ff] text-[#00f0ff] hover:bg-[#00f0ff] hover:text-[#080a0f] shrink-0 cursor-pointer"
                      >
                        SCRUB HERE ↑
                      </button>
                    )}
                  </div>
                );
              }

              const sig = ev.signal!;
              return (
                <div
                  key={ev.id}
                  className="py-2.5 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span className="px-2 py-0.5 bg-[#141926] border border-[#252e46] text-[#00f0ff] font-mono-tech text-[10px] uppercase shrink-0">
                      SIGNAL #{sig.id}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm text-[#dde4f8] break-words">
                        <span className="font-mono-tech text-xs text-[#c8ff00] mr-2">
                          @{sig.handle}
                        </span>
                        {sig.text}
                      </div>
                      <div className="font-mono-tech text-[10px] text-[#8f9bb8] uppercase flex flex-wrap gap-2">
                        <span>{formatStamp(ev.timestamp)}</span>
                        <span>·</span>
                        <span>{sig.origin}</span>
                        <span>·</span>
                        <span>{sig.kind}</span>
                        <span>·</span>
                        <a
                          href={sig.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#00f0ff] hover:underline"
                        >
                          {formatDomain(sig.url)} ↗
                        </a>
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tech text-[10px] uppercase text-[#8f9bb8] shrink-0">
                    {sig.synthesizedInVersion !== null
                      ? `→ v${String(sig.synthesizedInVersion).padStart(2, "0")}`
                      : "QUEUED"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
