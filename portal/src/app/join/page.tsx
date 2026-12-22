"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";

interface LiveStats {
  totalSignals: number;
  pendingSignals: number;
  threshold: number;
  uniqueNodes: number;
  latestVersion: number;
}

export default function JoinPartyPage() {
  const [siteUrl, setSiteUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const base =
      process.env.NEXT_PUBLIC_SITE_URL?.trim() || window.location.origin;
    const portalUrl = `${base.replace(/\/$/, "")}/portal`;
    setSiteUrl(portalUrl);

    QRCode.toDataURL(portalUrl, {
      width: 420,
      margin: 2,
      color: {
        dark: "#110924",
        light: "#f4eeff",
      },
    })
      .then(setQrDataUrl)
      .catch(() => {});

    async function poll() {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        setStats({
          totalSignals: data.stats.totalSignals,
          pendingSignals: data.stats.pendingSignals,
          threshold: data.stats.threshold,
          uniqueNodes: data.stats.uniqueNodes,
          latestVersion: data.latestChronicle?.version ?? 0,
        });
      } catch {
        // ignore
      }
    }

    poll();
    const timer = setInterval(poll, 6000);
    return () => clearInterval(timer);
  }, []);

  async function copyUrl() {
    if (!siteUrl) return;
    try {
      await navigator.clipboard.writeText(siteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between p-6 sm:p-10 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/portal"
          className="font-mono-tech text-xs uppercase tracking-widest text-[#d8b4fe] hover:text-white"
        >
          ← Back to Portal
        </Link>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#a855f7]/20 border border-[rgba(206,173,255,0.45)] font-mono-tech text-xs font-bold uppercase text-[#d8b4fe]">
          Jan 14 Launch · Projector Mode
        </div>
      </div>

      <main className="my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-block px-3 py-1 rounded-full bg-[#f472b6]/20 border border-[#f472b6]/45 text-[#f9a8d4] font-mono-tech text-xs font-bold uppercase tracking-[0.16em]">
            ACCRU Cyberia Club · Austin TX
          </div>

          <h1 className="font-display font-black text-4xl sm:text-6xl leading-[0.98] tracking-tight text-[#f4eeff]">
            Welcome to <span className="galaxy-gradient-text">Cyberia.</span>
          </h1>

          <div className="space-y-3 text-lg sm:text-xl text-[#e9e0ff] max-w-xl">
            <p>
              <strong className="text-[#f472b6] font-mono-tech uppercase text-sm">
                Rule One of Cyberia Club:
              </strong>{" "}
              Cyberia Club gets streamed so all Cyberians have access to the
              learnings.
            </p>
            <p>
              <strong className="text-[#7dd3fc] font-mono-tech uppercase text-sm">
                The Quest:
              </strong>{" "}
              From <strong>Jan 14 to Jan 28</strong>, we are making a 10 to 20
              minute live documentary on the birth of a Plur for the{" "}
              <strong>GTV Film Fest</strong> ($5,000+ prize pool).
            </p>
          </div>

          <ol className="space-y-2.5 font-mono-tech text-sm text-[#f4eeff] pt-2">
            <li className="flex items-start gap-3">
              <span className="px-2 py-0.5 rounded bg-[#a855f7] text-white font-bold">
                01
              </span>
              <span>Scan the QR code. No signup, no accounts, no IP.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="px-2 py-0.5 rounded bg-[#7dd3fc] text-[#080412] font-bold">
                02
              </span>
              <span>
                Drop a link and a 140-character note about what you&apos;re
                making or streaming.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="px-2 py-0.5 rounded bg-[#f472b6] text-[#080412] font-bold">
                03
              </span>
              <span>
                Every {stats?.threshold ?? 5} uploads, Gemini rewrites the
                living Narrative of Cyberia.
              </span>
            </li>
          </ol>

          {stats && (
            <div className="grid grid-cols-3 gap-3 pt-4 max-w-lg">
              <div className="galaxy-card p-3 text-center">
                <div className="font-display text-3xl font-black text-[#d8b4fe]">
                  {stats.totalSignals}
                </div>
                <div className="font-mono-tech text-[10px] text-[#b2a3d4] uppercase">
                  Signals live
                </div>
              </div>
              <div className="galaxy-card p-3 text-center">
                <div className="font-display text-3xl font-black text-[#7dd3fc]">
                  v{String(stats.latestVersion).padStart(2, "0")}
                </div>
                <div className="font-mono-tech text-[10px] text-[#b2a3d4] uppercase">
                  Chronicle
                </div>
              </div>
              <div className="galaxy-card p-3 text-center">
                <div className="font-display text-3xl font-black text-[#f472b6]">
                  {stats.pendingSignals}/{stats.threshold}
                </div>
                <div className="font-mono-tech text-[10px] text-[#b2a3d4] uppercase">
                  Next rewrite
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="galaxy-card-glow p-5 flex flex-col items-center gap-4 w-full max-w-sm">
            <div className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
              Scan to open Signal Portal
            </div>

            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="QR code to Cyberia Signal Portal"
                className="w-64 h-64 sm:w-72 sm:h-72 rounded-xl border-2 border-[rgba(206,173,255,0.5)]"
              />
            ) : (
              <div className="w-64 h-64 rounded-xl bg-[#160d2e] flex items-center justify-center font-mono-tech text-xs text-[#b2a3d4]">
                Generating QR...
              </div>
            )}

            <button
              type="button"
              onClick={copyUrl}
              className="w-full py-2 px-3 rounded-lg bg-[#0b051a]/85 border border-[rgba(173,136,255,0.28)] hover:border-[#7dd3fc] font-mono-tech text-xs text-[#7dd3fc] truncate cursor-pointer"
            >
              {copied ? "Copied to clipboard!" : siteUrl || "..."}
            </button>
          </div>
        </div>
      </main>

      <footer className="font-mono-tech text-[11px] uppercase text-[#b2a3d4] flex flex-wrap justify-between gap-2 border-t border-[rgba(173,136,255,0.22)] pt-4">
        <span>CC0 / No IP · Cyberia belongs to everybody</span>
        <span className="text-[#d8b4fe]">
          Premiere: Fri Jan 29 @ Sip Haus · 715 Red River St, Austin
        </span>
      </footer>
    </div>
  );
}
