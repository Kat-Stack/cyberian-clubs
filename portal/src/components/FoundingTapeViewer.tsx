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
    <div className="rounded-xl bg-[#22103d]/80 border border-[#f472b6]/45 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#f9a8d4]">
          <span>★ Hidden Tape Unlocked · Pre-Transmission -01</span>
        </div>
        <button
          type="button"
          onClick={toggleTranscript}
          className="px-2.5 py-1 rounded-md font-mono-tech text-[11px] font-bold uppercase border border-[#f472b6]/60 text-[#f9a8d4] hover:bg-[#f472b6] hover:text-[#080412] transition-colors cursor-pointer"
        >
          {open ? "Hide full chat ▲" : "Read full founding chat ▼"}
        </button>
      </div>

      {open && (
        <div className="rounded-lg bg-[#080412]/90 border border-[rgba(173,136,255,0.24)] p-4 max-h-96 overflow-y-auto">
          {loading ? (
            <p className="font-mono-tech text-xs text-[#b2a3d4] uppercase">
              Loading Winter Solstice transcript...
            </p>
          ) : error ? (
            <p className="font-mono-tech text-xs text-[#f472b6]">{error}</p>
          ) : (
            <pre className="whitespace-pre-wrap font-mono-tech text-xs leading-relaxed text-[#e9e0ff]">
              {transcript}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
