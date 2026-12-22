"use client";

import { useState } from "react";

export function FoundingTapeViewer() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggleTranscript() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (transcript !== null) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/founding-log", { cache: "no-store" });
      if (!res.ok) {
        setError("Founding log not available on this host.");
        return;
      }
      const data = await res.json();
      setTranscript(data.content);
    } catch {
      setError("Could not load founding log.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-[#160d18] border border-[#ffb800]/70 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#ffb800]">
          <span>★ HIDDEN TAPE UNLOCKED // PRE-TRANSMISSION -01</span>
        </div>
        <button
          type="button"
          onClick={toggleTranscript}
          className="px-2.5 py-1 font-mono-tech text-[11px] font-bold uppercase border border-[#ffb800] text-[#ffb800] hover:bg-[#ffb800] hover:text-[#080a0f] transition-colors cursor-pointer"
        >
          {open ? "HIDE FULL CHAT ▲" : "READ FULL FOUNDING CHAT ▼"}
        </button>
      </div>

      {open && (
        <div className="bg-[#080a0f] border border-[#252e46] p-4 max-h-96 overflow-y-auto">
          {loading ? (
            <p className="font-mono-tech text-xs text-[#8f9bb8] uppercase">
              LOADING WINTER SOLSTICE TRANSCRIPT...
            </p>
          ) : error ? (
            <p className="font-mono-tech text-xs text-[#ff2a6d]">{error}</p>
          ) : (
            <pre className="whitespace-pre-wrap font-mono-tech text-xs leading-relaxed text-[#dde4f8]">
              {transcript}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
