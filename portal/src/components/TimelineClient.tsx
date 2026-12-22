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
      "# CYBERIA · BIRTH TIMELINE & PUBLIC ARCHIVE (CC0 / NO IP)",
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
        `## ${formatVersionTag(c.version)}: ${c.headline}`,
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
          lines.push(`- **@${s.handle}** (${s.origin}/${s.kind}): "${s.text}" (${s.url})`);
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
              <h1 className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[#d8b4fe]">
                Birth Timeline · Version History
              </h1>
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#b2a3d4]">
                Scrub every mutation · inspect diffs · public log
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/portal"
              className="px-3 py-1.5 rounded-md font-mono-tech text-xs font-bold uppercase bg-[#a855f7]/20 text-[#d8b4fe] border border-[rgba(206,173,255,0.45)] hover:bg-[#a855f7]/35 hover:text-white transition-colors"
            >
              Signal Portal
            </Link>
            <button
              type="button"
              onClick={exportMarkdown}
              disabled={!data}
              className="px-2.5 py-1.5 rounded-md font-mono-tech text-[11px] font-bold uppercase border border-[rgba(206,173,255,0.38)] text-[#d8b4fe] hover:bg-[#a855f7]/25 transition-colors cursor-pointer disabled:opacity-40"
            >
              Export .md
            </button>
            <button
              type="button"
              onClick={exportJson}
              disabled={!data}
              className="px-2.5 py-1.5 rounded-md font-mono-tech text-[11px] font-bold uppercase border border-[#7dd3fc]/45 text-[#7dd3fc] hover:bg-[#7dd3fc]/15 transition-colors cursor-pointer disabled:opacity-40"
            >
              Export .json
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* SCRUBBER DECK */}
        <section className="galaxy-card-glow p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setIndex(0);
                }}
                disabled={clampedIndex === 0}
                title="Jump to start"
                className="px-2.5 py-1.5 rounded-md bg-[#0b051a]/80 border border-[rgba(173,136,255,0.28)] font-mono-tech text-xs text-[#f4eeff] hover:border-[#d8b4fe] disabled:opacity-35 cursor-pointer"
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
                className="px-2.5 py-1.5 rounded-md bg-[#0b051a]/80 border border-[rgba(173,136,255,0.28)] font-mono-tech text-xs text-[#f4eeff] hover:border-[#d8b4fe] disabled:opacity-35 cursor-pointer"
              >
                ◀ Prev
              </button>
              <button
                type="button"
                onClick={togglePlay}
                disabled={maxIndex === 0}
                title="Auto-play evolution (Spacebar)"
                className="galaxy-btn-primary px-4 py-1.5 text-xs"
              >
                {playing ? "❚❚ Pause" : "▶ Play birth"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setIndex((i) => Math.min(maxIndex, i + 1));
                }}
                disabled={clampedIndex >= maxIndex}
                title="Next edition (Right Arrow)"
                className="px-2.5 py-1.5 rounded-md bg-[#0b051a]/80 border border-[rgba(173,136,255,0.28)] font-mono-tech text-xs text-[#f4eeff] hover:border-[#d8b4fe] disabled:opacity-35 cursor-pointer"
              >
                Next ▶
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setIndex(maxIndex);
                }}
                disabled={clampedIndex >= maxIndex}
                title="Jump to latest"
                className="px-2.5 py-1.5 rounded-md bg-[#0b051a]/80 border border-[rgba(173,136,255,0.28)] font-mono-tech text-xs text-[#f4eeff] hover:border-[#d8b4fe] disabled:opacity-35 cursor-pointer"
              >
                ▶|
              </button>

              <button
                type="button"
                onClick={() => setSpeedMs((s) => (s === 3500 ? 1800 : 3500))}
                className="ml-1 px-2.5 py-1.5 rounded-md bg-[#0b051a]/80 border border-[rgba(173,136,255,0.28)] font-mono-tech text-[11px] text-[#7dd3fc] cursor-pointer"
                title="Playback speed"
              >
                {speedMs === 3500 ? "1x" : "2x"}
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#0b051a]/80 border border-[rgba(173,136,255,0.26)] p-1 font-mono-tech text-[11px] uppercase">
              <button
                type="button"
                onClick={() => setCompareMode("prev")}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  compareMode === "prev"
                    ? "bg-[#a855f7] text-white font-bold"
                    : "text-[#b2a3d4] hover:text-white"
                }`}
              >
                Diff prev
              </button>
              <button
                type="button"
                onClick={() => setCompareMode("genesis")}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  compareMode === "genesis"
                    ? "bg-[#7dd3fc] text-[#080412] font-bold"
                    : "text-[#b2a3d4] hover:text-white"
                }`}
              >
                Diff vs v00
              </button>
              <button
                type="button"
                onClick={() => setCompareMode("off")}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  compareMode === "off"
                    ? "bg-[#f472b6] text-[#080412] font-bold"
                    : "text-[#b2a3d4] hover:text-white"
                }`}
              >
                Clean read
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase text-[#b2a3d4]">
              <span className="text-[#d8b4fe] font-bold">
                Position: {formatVersionTag(currentChronicle?.version ?? 0)} /{" "}
                {formatVersionTag(data?.chronicles[maxIndex]?.version ?? 0)}
              </span>
              <span>
                {currentChronicle ? formatStamp(currentChronicle.createdAt) : ""}
              </span>
              <span className="hidden sm:inline text-[#7dd3fc]">
                Keys: ←/→ scrub · Space play · D diff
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
              className="w-full accent-[#c084fc] h-2 bg-[#0b051a] rounded cursor-pointer"
            />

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
                      className={`px-2.5 py-1 rounded-md font-mono-tech text-[11px] font-bold uppercase border shrink-0 cursor-pointer transition-colors ${
                        active
                          ? isSecret
                            ? "bg-[#f472b6] text-[#080412] border-[#f472b6]"
                            : "bg-[#a855f7] text-white border-[#d8b4fe]"
                          : isSecret
                            ? "bg-[#0b051a]/80 text-[#f9a8d4]/80 border-dashed border-[#f472b6]/45 hover:border-[#f472b6] hover:text-[#f9a8d4]"
                            : "bg-[#0b051a]/80 text-[#b2a3d4] border-[rgba(173,136,255,0.24)] hover:border-[#d8b4fe] hover:text-white"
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

        {/* MAIN STAGE */}
        {loading || !currentChronicle ? (
          <div className="galaxy-card p-12 text-center font-mono-tech text-xs uppercase text-[#b2a3d4]">
            Loading Cyberia archive...
          </div>
        ) : (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 galaxy-card p-5 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[rgba(173,136,255,0.22)] font-mono-tech text-[11px] uppercase text-[#b2a3d4]">
                <span className="text-[#d8b4fe] font-bold">
                  Edition {formatVersionTag(currentChronicle.version)} ·{" "}
                  {currentChronicle.version < 0
                    ? "Founding brainstorm"
                    : currentChronicle.version === 0
                      ? "Genesis broadcast"
                      : `Updated by ${currentChronicle.newSignalCount} new signals`}
                </span>
                <span>
                  {currentChronicle.signalCount} cumulative signals ·{" "}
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

            <aside className="lg:col-span-4 space-y-4">
              <div className="galaxy-card p-4 sm:p-5 space-y-3">
                <div className="border-b border-[rgba(173,136,255,0.22)] pb-2.5">
                  <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.18em] text-[#f472b6] block">
                    Causal inputs
                  </span>
                  <h3 className="text-lg font-bold text-[#f4eeff]">
                    {currentChronicle.version < 0
                      ? "Before Signal Zero"
                      : currentChronicle.version === 0
                        ? "Genesis seed (0 signals)"
                        : `Signals behind ${formatVersionTag(
                            currentChronicle.version
                          )} (${triggeringSignals.length})`}
                  </h3>
                </div>

                {triggeringSignals.length === 0 ? (
                  <p className="font-mono-tech text-xs text-[#b2a3d4] leading-relaxed">
                    {currentChronicle.version < 0
                      ? "Hidden pre-transmission recorded on the Winter Solstice when Vesper and Vera first sketched Cyberian Clubs and this portal."
                      : currentChronicle.version === 0
                        ? "Edition v00 is the initial open frequency before the first transmissions arrived."
                        : "No individual signal records attached to this edition."}
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {triggeringSignals.map((sig) => (
                      <li
                        key={sig.id}
                        className="rounded-lg bg-[#0b051a]/80 border border-[rgba(173,136,255,0.22)] p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono-tech text-[11px]">
                          <span className="text-[#d8b4fe] font-bold">
                            @{sig.handle}
                          </span>
                          <span className="text-[#b2a3d4] uppercase">
                            {sig.origin} · {sig.kind}
                          </span>
                        </div>
                        <p className="text-sm text-[#f4eeff] leading-snug">
                          {sig.text}
                        </p>
                        <a
                          href={sig.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block font-mono-tech text-[11px] text-[#7dd3fc] hover:underline"
                        >
                          {formatDomain(sig.url)} ↗
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {data && data.pendingSignals.length > 0 && (
                <div className="galaxy-card border-[#d8b4fe]/45 p-4 space-y-2.5">
                  <div className="font-mono-tech text-[11px] font-bold uppercase text-[#d8b4fe]">
                    Queued for next rewrite ({data.pendingSignals.length} /{" "}
                    {data.stats.threshold})
                  </div>
                  <ul className="space-y-2">
                    {data.pendingSignals.map((sig) => (
                      <li
                        key={sig.id}
                        className="rounded-lg bg-[#0b051a]/80 border border-[rgba(173,136,255,0.2)] px-3 py-2 text-xs space-y-1"
                      >
                        <div className="font-mono-tech text-[10px] text-[#7dd3fc]">
                          @{sig.handle} · {sig.origin} · {sig.kind.toUpperCase()}
                        </div>
                        <p className="text-[#e9e0ff]">{sig.text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </section>
        )}

        {/* PUBLIC MODIFICATION LOG */}
        <section className="galaxy-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(173,136,255,0.22)] pb-3">
            <div>
              <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.18em] text-[#d8b4fe] block">
                Open public history
              </span>
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#f4eeff]">
                Complete modification log ({filteredEvents.length})
              </h2>
            </div>

            <div className="flex items-center rounded-lg overflow-hidden border border-[rgba(173,136,255,0.24)] bg-[#0b051a]/80 font-mono-tech text-[11px] uppercase">
              {(
                [
                  ["all", "All"],
                  ["chronicle", "Editions"],
                  ["signal", "Signals"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLedgerFilter(key)}
                  className={`px-2.5 py-1.5 cursor-pointer ${
                    ledgerFilter === key
                      ? "bg-[#a855f7] text-white font-bold"
                      : "text-[#b2a3d4] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[rgba(173,136,255,0.18)] max-h-[520px] overflow-y-auto pr-1">
            {filteredEvents.map((ev) => {
              if (ev.type === "chronicle") {
                const targetIdx =
                  data?.chronicles.findIndex((c) => c.version === ev.version) ?? -1;
                const isSelected = targetIdx === clampedIndex;
                return (
                  <div
                    key={ev.id}
                    className={`py-3 px-2 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      isSelected ? "bg-[#a855f7]/15" : ""
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded font-mono-tech text-[11px] font-bold uppercase shrink-0 ${
                          (ev.version ?? 0) < 0
                            ? "bg-[#f472b6] text-[#080412]"
                            : "bg-[#a855f7] text-white"
                        }`}
                      >
                        {(ev.version ?? 0) < 0
                          ? "★ Founding -01"
                          : `Edition ${formatVersionTag(ev.version ?? 0)}`}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#f4eeff] truncate">
                          {ev.headline}
                        </div>
                        <div className="font-mono-tech text-[10px] text-[#b2a3d4] uppercase">
                          {formatStamp(ev.timestamp)} · {ev.model} ·{" "}
                          {(ev.version ?? 0) < 0
                            ? "Hidden founding tape"
                            : ev.version === 0
                              ? "Initial seed"
                              : `+${ev.newSignalCount} signals woven`}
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
                        className="px-2.5 py-1 rounded-md font-mono-tech text-[11px] uppercase border border-[#7dd3fc]/50 text-[#7dd3fc] hover:bg-[#7dd3fc]/15 shrink-0 cursor-pointer"
                      >
                        Scrub here ↑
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
                    <span className="px-2 py-0.5 rounded bg-[#160d2e] border border-[rgba(173,136,255,0.22)] text-[#7dd3fc] font-mono-tech text-[10px] uppercase shrink-0">
                      Signal #{sig.id}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm text-[#e9e0ff] break-words">
                        <span className="font-mono-tech text-xs text-[#d8b4fe] mr-2">
                          @{sig.handle}
                        </span>
                        {sig.text}
                      </div>
                      <div className="font-mono-tech text-[10px] text-[#b2a3d4] uppercase flex flex-wrap gap-2">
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
                          className="text-[#7dd3fc] hover:underline"
                        >
                          {formatDomain(sig.url)} ↗
                        </a>
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tech text-[10px] uppercase text-[#b2a3d4] shrink-0">
                    {sig.synthesizedInVersion !== null
                      ? `→ ${formatVersionTag(sig.synthesizedInVersion)}`
                      : "queued"}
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
