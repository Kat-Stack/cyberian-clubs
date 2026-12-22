"use client";

import { useMemo } from "react";
import { countDiffStats, diffLists, diffWords } from "@/lib/diff";
import { formatVersionTag } from "@/lib/constants";

export interface ChronicleViewModel {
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

interface ChronicleDiffViewProps {
  current: ChronicleViewModel;
  previous: ChronicleViewModel | null;
  showDiff: boolean;
}

export function ChronicleDiffView({
  current,
  previous,
  showDiff,
}: ChronicleDiffViewProps) {
  const canDiff = Boolean(showDiff && previous && previous.version !== current.version);

  const headlineTokens = useMemo(
    () => (canDiff && previous ? diffWords(previous.headline, current.headline) : null),
    [canDiff, previous, current.headline]
  );

  const narrativeTokens = useMemo(
    () => (canDiff && previous ? diffWords(previous.narrative, current.narrative) : null),
    [canDiff, previous, current.narrative]
  );

  const diffStats = useMemo(
    () => (narrativeTokens ? countDiffStats(narrativeTokens) : null),
    [narrativeTokens]
  );

  const threadDiff = useMemo(
    () => (canDiff && previous ? diffLists(previous.threads, current.threads) : null),
    [canDiff, previous, current.threads]
  );

  const questDiff = useMemo(
    () => (canDiff && previous ? diffLists(previous.quests, current.quests) : null),
    [canDiff, previous, current.quests]
  );

  return (
    <div className="space-y-5">
      {/* Diff status bar */}
      {canDiff && previous && diffStats && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#080a0f] border border-[#252e46] font-mono-tech text-[11px] uppercase">
          <span className="text-[#00f0ff]">
            DIFF: {formatVersionTag(previous.version)} →{" "}
            {formatVersionTag(current.version)}
          </span>
          <div className="flex items-center gap-3">
            <span className="text-[#c8ff00] font-bold">
              +{diffStats.addedWords} WORDS
            </span>
            <span className="text-[#ff2a6d] font-bold">
              -{diffStats.removedWords} WORDS
            </span>
          </div>
        </div>
      )}

      {/* Headline */}
      <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-wide uppercase text-[#f3f6ff] leading-tight">
        {headlineTokens
          ? headlineTokens.map((tok, i) => {
              if (tok.op === "add") {
                return (
                  <ins
                    key={i}
                    className="no-underline bg-[#c8ff00]/20 text-[#c8ff00] px-0.5"
                  >
                    {tok.value}
                  </ins>
                );
              }
              if (tok.op === "remove") {
                return (
                  <del
                    key={i}
                    className="bg-[#ff2a6d]/20 text-[#ff2a6d] line-through decoration-[#ff2a6d] px-0.5 opacity-80"
                  >
                    {tok.value}
                  </del>
                );
              }
              return <span key={i}>{tok.value}</span>;
            })
          : current.headline}
      </h2>

      {/* Narrative prose */}
      {narrativeTokens ? (
        <div className="whitespace-pre-wrap text-[15px] sm:text-base leading-relaxed text-[#dde4f8]">
          {narrativeTokens.map((tok, i) => {
            if (tok.op === "add") {
              return (
                <ins
                  key={i}
                  className="no-underline bg-[#c8ff00]/18 text-[#eaff99] border-b border-[#c8ff00]/60"
                >
                  {tok.value}
                </ins>
              );
            }
            if (tok.op === "remove") {
              return (
                <del
                  key={i}
                  className="bg-[#ff2a6d]/18 text-[#ff8ab0] line-through decoration-[#ff2a6d]"
                >
                  {tok.value}
                </del>
              );
            }
            return <span key={i}>{tok.value}</span>;
          })}
        </div>
      ) : (
        <div className="space-y-4 text-[15px] sm:text-base leading-relaxed text-[#dde4f8]">
          {current.narrative.split(/\n\s*\n/).map((para, i) => (
            <p key={i}>{para.trim()}</p>
          ))}
        </div>
      )}

      {/* Motifs / Understanding Space */}
      {(current.threads.length > 0 || (threadDiff && threadDiff.removed.length > 0)) && (
        <div className="pt-4 border-t border-[#252e46]">
          <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#00f0ff] mb-2.5">
            ACTIVE MOTIFS IN UNDERSTANDING SPACE
          </h3>
          {threadDiff ? (
            <div className="flex flex-wrap gap-2">
              {threadDiff.added.map((t, i) => (
                <span
                  key={`add-${i}`}
                  className="px-2.5 py-1 bg-[#c8ff00]/15 border border-[#c8ff00] font-mono-tech text-xs text-[#c8ff00]"
                >
                  + #{t}
                </span>
              ))}
              {threadDiff.kept.map((t, i) => (
                <span
                  key={`kept-${i}`}
                  className="px-2.5 py-1 bg-[#00f0ff]/10 border border-[#00f0ff]/40 font-mono-tech text-xs text-[#00f0ff]"
                >
                  #{t}
                </span>
              ))}
              {threadDiff.removed.map((t, i) => (
                <span
                  key={`rem-${i}`}
                  className="px-2.5 py-1 bg-[#ff2a6d]/15 border border-[#ff2a6d]/50 font-mono-tech text-xs text-[#ff2a6d] line-through opacity-75"
                >
                  - #{t}
                </span>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {current.threads.map((thread, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 bg-[#00f0ff]/10 border border-[#00f0ff]/40 font-mono-tech text-xs text-[#00f0ff]"
                >
                  #{thread}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Open Quests */}
      {(current.quests.length > 0 || (questDiff && questDiff.removed.length > 0)) && (
        <div className="pt-4 border-t border-[#252e46]">
          <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#ffb800] mb-2.5">
            OPEN QUESTS FOR THE FILM
          </h3>
          {questDiff ? (
            <ul className="space-y-2">
              {questDiff.added.map((q, i) => (
                <li
                  key={`qa-${i}`}
                  className="bg-[#080a0f] border-l-3 border-[#c8ff00] border-y border-r border-y-[#252e46] border-r-[#252e46] px-3.5 py-2 text-sm text-[#eaff99] flex gap-3"
                >
                  <span className="font-mono-tech text-xs font-bold text-[#c8ff00] shrink-0">
                    +NEW
                  </span>
                  <span>{q}</span>
                </li>
              ))}
              {questDiff.kept.map((q, i) => (
                <li
                  key={`qk-${i}`}
                  className="bg-[#080a0f] border-l-3 border-[#ffb800] border-y border-r border-y-[#252e46] border-r-[#252e46] px-3.5 py-2 text-sm text-[#f3f6ff] flex gap-3"
                >
                  <span className="font-mono-tech text-xs font-bold text-[#ffb800] shrink-0">
                    OPEN
                  </span>
                  <span>{q}</span>
                </li>
              ))}
              {questDiff.removed.map((q, i) => (
                <li
                  key={`qr-${i}`}
                  className="bg-[#080a0f]/70 border-l-3 border-[#ff2a6d] border-y border-r border-y-[#252e46] border-r-[#252e46] px-3.5 py-2 text-sm text-[#ff8ab0] line-through opacity-75 flex gap-3"
                >
                  <span className="font-mono-tech text-xs font-bold text-[#ff2a6d] shrink-0 no-underline">
                    -END
                  </span>
                  <span>{q}</span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="space-y-2">
              {current.quests.map((quest, idx) => (
                <li
                  key={idx}
                  className="bg-[#080a0f] border-l-3 border-[#ffb800] border-y border-r border-y-[#252e46] border-r-[#252e46] px-3.5 py-2.5 text-sm text-[#f3f6ff] flex gap-3"
                >
                  <span className="font-mono-tech text-xs font-bold text-[#ffb800] shrink-0">
                    Q{String(idx + 1).padStart(2, "0")}
                  </span>
                  <span>{quest}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
