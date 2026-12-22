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
      {canDiff && previous && diffStats && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0b051a]/85 border border-[rgba(173,136,255,0.28)] font-mono-tech text-[11px] uppercase">
          <span className="text-[#d8b4fe]">
            Diff: {formatVersionTag(previous.version)} →{" "}
            {formatVersionTag(current.version)}
          </span>
          <div className="flex items-center gap-3">
            <span className="text-[#7dd3fc] font-bold">
              +{diffStats.addedWords} words
            </span>
            <span className="text-[#f472b6] font-bold">
              -{diffStats.removedWords} words
            </span>
          </div>
        </div>
      )}

      <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#f4eeff] leading-snug">
        {headlineTokens
          ? headlineTokens.map((tok, i) => {
              if (tok.op === "add") {
                return (
                  <ins
                    key={i}
                    className="no-underline bg-[#7dd3fc]/20 text-[#bae6fd] rounded px-0.5"
                  >
                    {tok.value}
                  </ins>
                );
              }
              if (tok.op === "remove") {
                return (
                  <del
                    key={i}
                    className="bg-[#f472b6]/20 text-[#f9a8d4] line-through decoration-[#f472b6] rounded px-0.5 opacity-80"
                  >
                    {tok.value}
                  </del>
                );
              }
              return <span key={i}>{tok.value}</span>;
            })
          : current.headline}
      </h2>

      {narrativeTokens ? (
        <div className="whitespace-pre-wrap text-[15px] sm:text-base leading-relaxed text-[#e9e0ff]">
          {narrativeTokens.map((tok, i) => {
            if (tok.op === "add") {
              return (
                <ins
                  key={i}
                  className="no-underline bg-[#7dd3fc]/18 text-[#e0f2fe] border-b border-[#7dd3fc]/60"
                >
                  {tok.value}
                </ins>
              );
            }
            if (tok.op === "remove") {
              return (
                <del
                  key={i}
                  className="bg-[#f472b6]/18 text-[#fbcfe8] line-through decoration-[#f472b6]"
                >
                  {tok.value}
                </del>
              );
            }
            return <span key={i}>{tok.value}</span>;
          })}
        </div>
      ) : (
        <div className="space-y-4 text-[15px] sm:text-base leading-relaxed text-[#e9e0ff]">
          {current.narrative.split(/\n\s*\n/).map((para, i) => (
            <p key={i}>{para.trim()}</p>
          ))}
        </div>
      )}

      {(current.threads.length > 0 || (threadDiff && threadDiff.removed.length > 0)) && (
        <div className="pt-4 border-t border-[rgba(173,136,255,0.22)]">
          <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d8b4fe] mb-2.5">
            Active motifs in Understanding Space
          </h3>
          {threadDiff ? (
            <div className="flex flex-wrap gap-2">
              {threadDiff.added.map((t, i) => (
                <span
                  key={`add-${i}`}
                  className="px-2.5 py-1 rounded-full bg-[#7dd3fc]/15 border border-[#7dd3fc]/60 font-mono-tech text-xs text-[#bae6fd]"
                >
                  + #{t}
                </span>
              ))}
              {threadDiff.kept.map((t, i) => (
                <span
                  key={`kept-${i}`}
                  className="px-2.5 py-1 rounded-full bg-[#a855f7]/15 border border-[rgba(206,173,255,0.35)] font-mono-tech text-xs text-[#d8b4fe]"
                >
                  #{t}
                </span>
              ))}
              {threadDiff.removed.map((t, i) => (
                <span
                  key={`rem-${i}`}
                  className="px-2.5 py-1 rounded-full bg-[#f472b6]/15 border border-[#f472b6]/45 font-mono-tech text-xs text-[#f9a8d4] line-through opacity-75"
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
                  className="px-2.5 py-1 rounded-full bg-[#a855f7]/15 border border-[rgba(206,173,255,0.35)] font-mono-tech text-xs text-[#d8b4fe]"
                >
                  #{thread}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {(current.quests.length > 0 || (questDiff && questDiff.removed.length > 0)) && (
        <div className="pt-4 border-t border-[rgba(173,136,255,0.22)]">
          <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#f472b6] mb-2.5">
            Open quests for the Plur
          </h3>
          {questDiff ? (
            <ul className="space-y-2">
              {questDiff.added.map((q, i) => (
                <li
                  key={`qa-${i}`}
                  className="rounded-lg bg-[#0b051a]/80 border-l-3 border-[#7dd3fc] border border-[rgba(173,136,255,0.2)] px-3.5 py-2 text-sm text-[#e0f2fe] flex gap-3"
                >
                  <span className="font-mono-tech text-xs font-bold text-[#7dd3fc] shrink-0">
                    +NEW
                  </span>
                  <span>{q}</span>
                </li>
              ))}
              {questDiff.kept.map((q, i) => (
                <li
                  key={`qk-${i}`}
                  className="rounded-lg bg-[#0b051a]/80 border-l-3 border-[#a855f7] border border-[rgba(173,136,255,0.2)] px-3.5 py-2 text-sm text-[#f4eeff] flex gap-3"
                >
                  <span className="font-mono-tech text-xs font-bold text-[#d8b4fe] shrink-0">
                    OPEN
                  </span>
                  <span>{q}</span>
                </li>
              ))}
              {questDiff.removed.map((q, i) => (
                <li
                  key={`qr-${i}`}
                  className="rounded-lg bg-[#0b051a]/60 border-l-3 border-[#f472b6] border border-[rgba(173,136,255,0.18)] px-3.5 py-2 text-sm text-[#fbcfe8] line-through opacity-75 flex gap-3"
                >
                  <span className="font-mono-tech text-xs font-bold text-[#f472b6] shrink-0 no-underline">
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
                  className="rounded-lg bg-[#0b051a]/80 border-l-3 border-[#a855f7] border border-[rgba(173,136,255,0.2)] px-3.5 py-2.5 text-sm text-[#f4eeff] flex gap-3"
                >
                  <span className="font-mono-tech text-xs font-bold text-[#f472b6] shrink-0">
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
