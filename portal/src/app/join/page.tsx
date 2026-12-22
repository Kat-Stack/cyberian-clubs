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
    const resolved =
      process.env.NEXT_PUBLIC_SITE_URL?.trim() || window.location.origin;
    setSiteUrl(resolved);

    QRCode.toDataURL(resolved, {
      width: 420,
      margin: 2,
      color: {
        dark: "#080a0f",
        light: "#c8ff00",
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
          href="/"
          className="font-mono-tech text-xs uppercase tracking-widest text-[#00f0ff] hover:underline"
        >
          ← BACK TO PORTAL
        </Link>
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#ff2a6d]/15 border border-[#ff2a6d] font-mono-tech text-xs font-bold uppercase text-[#ff2a6d]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff2a6d] rec-dot" />
          JAN 14 LAUNCH // PROJECTOR MODE
        </div>
      </div>

      <main className="my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-block px-3 py-1 bg-[#c8ff00] text-[#080a0f] font-mono-tech text-xs font-bold uppercase tracking-[0.2em]">
            ACCRU CYBERIAN CLUB // AUSTIN TX
          </div>

          <h1 className="font-display font-bold text-4xl sm:text-6xl uppercase leading-[0.98] tracking-wide text-[#f3f6ff]">
            WELCOME TO <span className="text-[#c8ff00]">CYBERIA.</span>
          </h1>

          <div className="space-y-3 text-lg sm:text-xl text-[#dde4f8] max-w-xl">
            <p>
              <strong className="text-[#ff2a6d] font-mono-tech uppercase text-base">
                RULE 01:
              </strong>{" "}
              You must stream it so all Cyberians have access to the learnings.
            </p>
            <p>
              <strong className="text-[#00f0ff] font-mono-tech uppercase text-base">
                THE QUEST:
              </strong>{" "}
              From <strong>Jan 14 → Jan 28</strong>, we are making a 10–20
              minute live documentary on the birth of a Plur for the{" "}
              <strong>GTV Film Fest</strong> ($5,000+ prize pool).
            </p>
          </div>

          <ol className="space-y-2.5 font-mono-tech text-sm text-[#f3f6ff] pt-2">
            <li className="flex items-start gap-3">
              <span className="px-2 py-0.5 bg-[#c8ff00] text-[#080a0f] font-bold">
                01
              </span>
              <span>Scan the QR code — no signup, no accounts, no IP.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="px-2 py-0.5 bg-[#00f0ff] text-[#080a0f] font-bold">
                02
              </span>
              <span>
                Drop a link + 140-character transmission of what you&apos;re
                streaming or making.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="px-2 py-0.5 bg-[#ff2a6d] text-[#080a0f] font-bold">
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
              <div className="club-box p-3 text-center">
                <div className="font-display text-3xl font-bold text-[#c8ff00]">
                  {stats.totalSignals}
                </div>
                <div className="font-mono-tech text-[10px] text-[#8f9bb8] uppercase">
                  SIGNALS LIVE
                </div>
              </div>
              <div className="club-box p-3 text-center">
                <div className="font-display text-3xl font-bold text-[#00f0ff]">
                  v{String(stats.latestVersion).padStart(2, "0")}
                </div>
                <div className="font-mono-tech text-[10px] text-[#8f9bb8] uppercase">
                  CHRONICLE
                </div>
              </div>
              <div className="club-box p-3 text-center">
                <div className="font-display text-3xl font-bold text-[#ff2a6d]">
                  {stats.pendingSignals}/{stats.threshold}
                </div>
                <div className="font-mono-tech text-[10px] text-[#8f9bb8] uppercase">
                  NEXT MUTATION
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="club-box-acid p-5 bg-[#0e121b] flex flex-col items-center gap-4 w-full max-w-sm">
            <div className="font-mono-tech text-xs font-bold uppercase tracking-[0.2em] text-[#c8ff00]">
              SCAN TO ENTER THE PLUR
            </div>

            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="QR code to Cyberia Portal"
                className="w-64 h-64 sm:w-72 sm:h-72 border-2 border-[#080a0f]"
              />
            ) : (
              <div className="w-64 h-64 bg-[#141926] flex items-center justify-center font-mono-tech text-xs text-[#8f9bb8]">
                GENERATING QR...
              </div>
            )}

            <button
              type="button"
              onClick={copyUrl}
              className="w-full py-2 px-3 bg-[#080a0f] border border-[#252e46] hover:border-[#00f0ff] font-mono-tech text-xs text-[#00f0ff] truncate cursor-pointer"
            >
              {copied ? "COPIED TO CLIPBOARD!" : siteUrl || "..."}
            </button>
          </div>
        </div>
      </main>

      <footer className="font-mono-tech text-[11px] uppercase text-[#8f9bb8] flex flex-wrap justify-between gap-2 border-t border-[#252e46] pt-4">
        <span>CC0 / NO IP — CYBERIA BELONGS TO EVERYBODY</span>
        <span className="text-[#c8ff00]">
          PREMIERE: FRI JAN 29 @ SIP HAUS · 715 RED RIVER ST, AUSTIN
        </span>
      </footer>
    </div>
  );
}
