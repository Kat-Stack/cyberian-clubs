"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type TabId = "home" | "culture" | "method" | "clubs";

const TABS: { id: TabId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "culture", label: "Culture" },
  { id: "method", label: "Method" },
  { id: "clubs", label: "Outposts" },
];

export default function AccruHomeClient() {
  const [tab, setTab] = useState<TabId>("home");
  const [aword, setAword] = useState("Applied");
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const syncFromHash = () => {
      const h = window.location.hash.replace("#", "") as TabId;
      if (TABS.some((t) => t.id === h)) {
        setTab(h);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const words = ["Applied", "Austin"];
    let i = 0;
    const timer = setInterval(() => {
      setFading(true);
      setTimeout(() => {
        i = (i + 1) % words.length;
        setAword(words[i]);
        setFading(false);
      }, 280);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  function goTab(next: TabId) {
    setTab(next);
    window.history.replaceState(null, "", `#${next}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[rgba(173,136,255,0.24)] bg-[#0a0518]/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => goTab("home")}
            className="font-display font-black text-xl tracking-wide text-[#f4eeff] cursor-pointer"
          >
            A<span className="galaxy-gradient-text">CCRU</span>
          </button>

          <nav className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => goTab(t.id)}
                  className={`px-3 py-1.5 rounded-md font-mono-tech text-xs uppercase tracking-wider transition-colors cursor-pointer ${
                    active
                      ? "bg-[#a855f7]/25 text-white border border-[rgba(206,173,255,0.55)]"
                      : "text-[#b2a3d4] border border-transparent hover:text-white hover:border-[rgba(173,136,255,0.24)]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
            <span className="hidden sm:inline-block w-px h-4 bg-[rgba(173,136,255,0.28)] mx-1" />
            <Link
              href="/portal"
              className="px-3 py-1.5 rounded-md font-mono-tech text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-[#9333ea] to-[#db2777] text-white shadow-[0_4px_16px_rgba(147,51,234,0.35)] hover:opacity-95 transition-opacity"
            >
              Signal Portal
            </Link>
            <Link
              href="/timeline"
              className="px-2.5 py-1.5 rounded-md font-mono-tech text-xs uppercase tracking-wider text-[#d8b4fe] border border-[rgba(173,136,255,0.35)] hover:bg-[#a855f7]/20 transition-colors"
            >
              Timeline
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {/* HOME TAB */}
        {tab === "home" && (
          <div className="space-y-10">
            <div className="space-y-5">
              <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe] block">
                Austin, TX · Founding Cyberia Club
              </span>

              <h1 className="font-display font-black text-[clamp(64px,16vw,168px)] leading-[0.86] tracking-tight text-[#f4eeff] drop-shadow-[0_0_40px_rgba(168,85,247,0.28)]">
                <span className="galaxy-gradient-text">A</span>CCRU
              </h1>

              <div className="font-mono-tech text-sm text-[#b2a3d4] flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  A ={" "}
                  <span
                    className={`inline-block min-w-[7ch] font-bold text-[#f472b6] transition-opacity duration-300 ${
                      fading ? "opacity-0" : "opacity-100"
                    }`}
                  >
                    {aword}
                  </span>
                </span>
                <span className="text-[#f4eeff] font-medium">
                  Cyberian Culture Research Unit
                </span>
              </div>

              <p className="text-lg sm:text-xl text-[#e4d8ff] leading-relaxed max-w-2xl">
                An open cybernetic social club in Austin for people who would
                rather make culture than just scroll past it. We get together,
                make something real, send it into the network, and watch where
                it goes.
              </p>

              <p className="font-display font-extrabold text-2xl sm:text-4xl tracking-wide">
                <span className="text-[#f4eeff]">Create. </span>
                <span className="text-[#d8b4fe]">Propagate. </span>
                <span className="text-[#f472b6]">Observe.</span>
              </p>
            </div>

            {/* Rule One Callout */}
            <div className="galaxy-card-glow p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-xl">
                <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.16em] text-[#f472b6] block">
                  Rule One of Cyberia Club
                </span>
                <p className="text-base text-[#f4eeff] leading-relaxed">
                  Cyberia Club gets streamed so all Cyberians have access to the
                  learnings. (You don&apos;t have to run a stream yourself, a
                  few of us host the cameras.)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/portal"
                  className="galaxy-btn-primary px-5 py-3 text-xs inline-block"
                >
                  Open Signal Portal →
                </Link>
                <a
                  href="#join"
                  className="px-4 py-3 rounded-lg font-mono-tech text-xs font-bold uppercase tracking-wider text-[#d8b4fe] border border-[rgba(206,173,255,0.45)] bg-[#150d2c]/80 hover:bg-[#a855f7]/20 hover:text-white transition-colors"
                >
                  Jan 14 Mixer
                </a>
              </div>
            </div>

            {/* Door Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => goTab("culture")}
                className="galaxy-card p-6 text-left space-y-2.5 hover:border-[#f472b6] transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.16em] text-[#d8b4fe] block">
                  01 · Culture
                </span>
                <h2 className="text-lg font-bold text-[#f4eeff]">
                  Stop spectating. Make things together.
                </h2>
                <p className="text-sm text-[#b2a3d4]">
                  Our ethos, how people get involved, and the Virtualist words
                  you&apos;ll hear around the room.
                </p>
                <span className="font-mono-tech text-xs font-bold uppercase text-[#f472b6] inline-block pt-1">
                  Read →
                </span>
              </button>

              <button
                type="button"
                onClick={() => goTab("method")}
                className="galaxy-card p-6 text-left space-y-2.5 hover:border-[#f472b6] transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.16em] text-[#d8b4fe] block">
                  02 · Method
                </span>
                <h2 className="text-lg font-bold text-[#f4eeff]">
                  The two-week cycle
                </h2>
                <p className="text-sm text-[#b2a3d4]">
                  Every meetup kicks off an experiment. Two weeks later we look
                  at how it traveled.
                </p>
                <span className="font-mono-tech text-xs font-bold uppercase text-[#f472b6] inline-block pt-1">
                  Read →
                </span>
              </button>

              <button
                type="button"
                onClick={() => goTab("clubs")}
                className="galaxy-card p-6 text-left space-y-2.5 hover:border-[#f472b6] transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.16em] text-[#d8b4fe] block">
                  03 · Outposts
                </span>
                <h2 className="text-lg font-bold text-[#f4eeff]">
                  Start a Cyberia Club
                </h2>
                <p className="text-sm text-[#b2a3d4]">
                  No head office, no IP. Everything you need to start your own
                  cell wherever you live.
                </p>
                <span className="font-mono-tech text-xs font-bold uppercase text-[#f472b6] inline-block pt-1">
                  Read →
                </span>
              </button>
            </div>
          </div>
        )}

        {/* CULTURE TAB */}
        {tab === "culture" && (
          <div className="space-y-10">
            <div className="space-y-3 border-b border-[rgba(173,136,255,0.24)] pb-7">
              <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
                01 · Cyberian Culture
              </span>
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-tight">
                Applied cybernetics, lived as a scene
              </h1>
              <p className="text-lg text-[#e4d8ff] max-w-2xl">
                Most people spend their days on stand-ins for real life:
                scrolling instead of making, watching instead of trying.
                Cyberians take the real swing, in public, with other people.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="galaxy-card p-5 space-y-2">
                <span className="font-mono-tech text-[11px] font-bold uppercase text-[#7dd3fc]">
                  01 / Making
                </span>
                <h2 className="text-lg font-bold">Production over consumption</h2>
                <p className="text-sm text-[#b2a3d4]">
                  Streamers, engineers, artists, filmmakers, writers, and
                  weirdos. Watching is fine, making is the point.
                </p>
              </div>
              <div className="galaxy-card p-5 space-y-2">
                <span className="font-mono-tech text-[11px] font-bold uppercase text-[#7dd3fc]">
                  02 / Live Lab
                </span>
                <h2 className="text-lg font-bold">Every meetup ships something</h2>
                <p className="text-sm text-[#b2a3d4]">
                  Each gathering picks one creation or experiment to send out
                  into the world. Even a flop gives the group useful data.
                </p>
              </div>
              <div className="galaxy-card p-5 space-y-2">
                <span className="font-mono-tech text-[11px] font-bold uppercase text-[#7dd3fc]">
                  03 / Open Plur
                </span>
                <h2 className="text-lg font-bold">Decentralized and no IP</h2>
                <p className="text-sm text-[#b2a3d4]">
                  Cyberia doesn&apos;t belong to any one person. Fork the tools,
                  remix the culture, build your own version of it.
                </p>
              </div>
              <div className="galaxy-card p-5 space-y-2">
                <span className="font-mono-tech text-[11px] font-bold uppercase text-[#7dd3fc]">
                  04 / Shared Wins
                </span>
                <h2 className="text-lg font-bold">Play for the tribe</h2>
                <p className="text-sm text-[#b2a3d4]">
                  Collaborations, introductions, streams, and prizes go back
                  into the people building beside you.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe] block">
                Ways to jump in
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  [
                    "Stream",
                    "Go live",
                    "Run a camera at meetups, stream your process, and cross-pollinate with other Cyberian channels.",
                  ],
                  [
                    "Build",
                    "Make the thing",
                    "Code, music, film, visuals, writing. Drop something raw and let the rest of the group run with it.",
                  ],
                  [
                    "Guard",
                    "Compete together",
                    "Show up as a collective at streamer events and live competitions. Play to win and share the pool.",
                  ],
                  [
                    "Outpost",
                    "Start a cell",
                    "Spin up a Cyberia Club in your own city. Outposts get built, not chartered.",
                  ],
                ].map(([tag, title, body]) => (
                  <div key={tag} className="galaxy-card p-5 space-y-2">
                    <span className="font-mono-tech text-[11px] font-bold uppercase text-[#7dd3fc]">
                      {tag}
                    </span>
                    <h3 className="text-base font-bold">{title}</h3>
                    <p className="text-sm text-[#b2a3d4]">{body}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Virtualist Glossary */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-4 space-y-2">
                <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
                  Virtualist field notes
                </span>
                <h2 className="text-2xl font-bold">Words you&apos;ll hear</h2>
                <p className="text-sm text-[#b2a3d4]">
                  Simple terms for how we exist and organize as organisms in the
                  internet age.
                </p>
              </div>
              <dl className="md:col-span-8 galaxy-card p-6 grid grid-cols-1 sm:grid-cols-[max-content_1fr] gap-x-6 gap-y-4">
                <dt className="font-mono-tech text-xs font-bold text-[#f472b6] pt-1">
                  Plur
                </dt>
                <dd className="text-sm text-[#e9e0ff] m-0">
                  A plural virtual intelligence: the gene, meme, and teme body
                  acting together in an environment. Clubs, networks, streamers
                  with their audiences, and even individual humans are all plurs.
                </dd>

                <dt className="font-mono-tech text-xs font-bold text-[#f472b6] pt-1">
                  Sing
                </dt>
                <dd className="text-sm text-[#e9e0ff] m-0">
                  A singular virtual intelligence acting as one unit at a
                  specific scale. A human can be looked at as a sing, though
                  underneath we are still plurs living inside an environment
                  (and a streamer is always a plur).
                </dd>

                <dt className="font-mono-tech text-xs font-bold text-[#f472b6] pt-1">
                  Understanding Space
                </dt>
                <dd className="text-sm text-[#e9e0ff] m-0">
                  The entropy and encoding space of our signals, or our living
                  shape inside the Tee.
                </dd>

                <dt className="font-mono-tech text-xs font-bold text-[#f472b6] pt-1">
                  The Tee
                </dt>
                <dd className="text-sm text-[#e9e0ff] m-0">
                  The teleological space where information organisms live,
                  mutate, and propagate.
                </dd>

                <dt className="font-mono-tech text-xs font-bold text-[#f472b6] pt-1">
                  Hyperstition
                </dt>
                <dd className="text-sm text-[#e9e0ff] m-0">
                  A fiction that makes itself real by spreading until people act
                  it into existence.
                </dd>

                <dt className="font-mono-tech text-xs font-bold text-[#f472b6] pt-1">
                  OSRI
                </dt>
                <dd className="text-sm text-[#e9e0ff] m-0">
                  Observe, Self-React, Interact. The loop of intelligence for a
                  person or a collective.
                </dd>
              </dl>
            </div>

            <button
              type="button"
              onClick={() => goTab("method")}
              className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[#d8b4fe] border-b-2 border-[#f472b6] pb-0.5 hover:text-white cursor-pointer"
            >
              Next: The Method →
            </button>
          </div>
        )}

        {/* METHOD TAB */}
        {tab === "method" && (
          <div className="space-y-10">
            <div className="space-y-3 border-b border-[rgba(173,136,255,0.24)] pb-7">
              <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
                02 · The Method
              </span>
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-tight">
                Make it, spread it, watch it mutate
              </h1>
              <p className="text-lg text-[#e4d8ff] max-w-2xl">
                ACCRU runs on a two-week rhythm. Each meetup launches something
                together, and two weeks later we check back in on where it went.
              </p>
            </div>

            {/* 14-Day Visual */}
            <div className="galaxy-card p-5 overflow-x-auto">
              <div className="min-w-[540px] space-y-3">
                <div className="grid grid-cols-15 gap-1">
                  {[
                    "meet",
                    "prop",
                    "prop",
                    "log",
                    "prop",
                    "prop",
                    "prop",
                    "log",
                    "prop",
                    "prop",
                    "log",
                    "prop",
                    "prop",
                    "log",
                    "meet",
                  ].map((t, idx) => (
                    <div
                      key={idx}
                      className={`h-8 rounded ${
                        t === "meet"
                          ? "bg-gradient-to-br from-[#a855f7] to-[#ec4899] border border-[#f472b6]"
                          : t === "log"
                            ? "bg-[#7dd3fc]/55 border border-[#7dd3fc]"
                            : "bg-[#a855f7]/30 border border-[#d8b4fe]/40"
                      }`}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-15 gap-1 font-mono-tech text-[11px] text-[#b2a3d4]">
                  {[
                    "D0",
                    "1",
                    "2",
                    "3",
                    "4",
                    "5",
                    "6",
                    "7",
                    "8",
                    "9",
                    "10",
                    "11",
                    "12",
                    "13",
                    "D14",
                  ].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-5 font-mono-tech text-[11px] uppercase text-[#b2a3d4] pt-1">
                  <span className="flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-sm bg-[#c084fc] inline-block" />
                    Meetup: launch + report
                  </span>
                  <span className="flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-sm bg-[#a855f7]/45 inline-block" />
                    Members propagate
                  </span>
                  <span className="flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-sm bg-[#7dd3fc]/70 inline-block" />
                    Portal / log check-in
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                [
                  "Day 0",
                  "Pick",
                  "Launch one creation, quest, or experiment together while the meetup is streamed.",
                ],
                [
                  "Days 1 to 13",
                  "Propagate",
                  "Carry it into streams, clips, art, music, and group chats across Austin and Cyberia.",
                ],
                [
                  "Continuous",
                  "Log",
                  "Drop short signals into the open portal and watch the shared story evolve.",
                ],
                [
                  "Day 14",
                  "Report",
                  "Look at what landed, how it mutated, and what we want to launch next.",
                ],
              ].map(([when, title, desc]) => (
                <div key={when} className="galaxy-card p-5 space-y-2">
                  <span className="font-mono-tech text-[11px] font-bold uppercase text-[#7dd3fc]">
                    {when}
                  </span>
                  <h2 className="text-lg font-bold">{title}</h2>
                  <p className="text-sm text-[#b2a3d4]">{desc}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 galaxy-card p-6 flex justify-center">
                <svg
                  viewBox="0 0 400 380"
                  className="w-full max-w-[320px] h-auto"
                  role="img"
                  aria-label="The OSRI loop: Observe, Self-React, Interact"
                >
                  <defs>
                    <marker
                      id="ah-galaxy"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="8"
                      markerHeight="8"
                      orient="auto-start-reverse"
                    >
                      <path fill="#f472b6" d="M0,0 L10,5 L0,10 z" />
                    </marker>
                  </defs>
                  <path
                    fill="none"
                    stroke="#a855f7"
                    strokeWidth="2"
                    d="M238,74 A150,150 0 0 1 330,246"
                    markerEnd="url(#ah-galaxy)"
                  />
                  <path
                    fill="none"
                    stroke="#a855f7"
                    strokeWidth="2"
                    d="M282,318 A150,150 0 0 1 118,318"
                    markerEnd="url(#ah-galaxy)"
                  />
                  <path
                    fill="none"
                    stroke="#a855f7"
                    strokeWidth="2"
                    d="M70,246 A150,150 0 0 1 162,74"
                    markerEnd="url(#ah-galaxy)"
                  />
                  <circle
                    cx="200"
                    cy="60"
                    r="44"
                    fill="#110924"
                    stroke="#f472b6"
                    strokeWidth="2.5"
                  />
                  <text
                    x="200"
                    y="65"
                    textAnchor="middle"
                    fill="#f4eeff"
                    fontSize="14"
                    fontWeight="700"
                  >
                    OBSERVE
                  </text>
                  <circle
                    cx="330"
                    cy="290"
                    r="50"
                    fill="#110924"
                    stroke="#d8b4fe"
                    strokeWidth="1.75"
                  />
                  <text
                    x="330"
                    y="286"
                    textAnchor="middle"
                    fill="#f4eeff"
                    fontSize="13"
                    fontWeight="700"
                  >
                    SELF-
                  </text>
                  <text
                    x="330"
                    y="305"
                    textAnchor="middle"
                    fill="#f4eeff"
                    fontSize="13"
                    fontWeight="700"
                  >
                    REACT
                  </text>
                  <circle
                    cx="70"
                    cy="290"
                    r="48"
                    fill="#110924"
                    stroke="#d8b4fe"
                    strokeWidth="1.75"
                  />
                  <text
                    x="70"
                    y="295"
                    textAnchor="middle"
                    fill="#f4eeff"
                    fontSize="14"
                    fontWeight="700"
                  >
                    INTERACT
                  </text>
                  <text
                    x="200"
                    y="198"
                    textAnchor="middle"
                    fill="#d8b4fe"
                    fontSize="18"
                    fontWeight="700"
                  >
                    OSRI
                  </text>
                  <text
                    x="200"
                    y="218"
                    textAnchor="middle"
                    fill="#b2a3d4"
                    fontSize="10"
                  >
                    CYCLE OF INTELLIGENCE
                  </text>
                </svg>
              </div>
              <div className="md:col-span-7 space-y-4">
                <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
                  Self-aware Plur
                </span>
                <h2 className="text-2xl font-bold">
                  The group watches itself learn
                </h2>
                <p className="text-sm sm:text-base text-[#b2a3d4] leading-relaxed">
                  Every intelligent system runs OSRI: observe the world, react
                  internally, and interact back. Streaming and logging our own
                  two-week cycles lets us actually see that loop happen without
                  a boss steering the room.
                </p>
                <div className="galaxy-card p-5 font-mono-tech text-xs text-[#d8b4fe] space-y-1.5">
                  <div className="text-[#f472b6] font-bold">
                    WHAT WE LOG EACH CYCLE:
                  </div>
                  <div>01. ARTIFACT: what we made and who built it</div>
                  <div>02. CHANNELS: streams, clips, chats, and rooms</div>
                  <div>03. MUTATION: how it changed as it moved</div>
                  <div>
                    04. LEARNINGS: shared openly with every Cyberian cell
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => goTab("clubs")}
              className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[#d8b4fe] border-b-2 border-[#f472b6] pb-0.5 hover:text-white cursor-pointer"
            >
              Next: Clubs &amp; Outposts →
            </button>
          </div>
        )}

        {/* OUTPOSTS TAB */}
        {tab === "clubs" && (
          <div className="space-y-10">
            <div className="space-y-3 border-b border-[rgba(173,136,255,0.24)] pb-7">
              <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
                03 · Clubs &amp; Outposts
              </span>
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-tight">
                Outposts get built, not chartered
              </h1>
              <p className="text-lg text-[#e4d8ff] max-w-2xl">
                ACCRU is the founding Austin club. Anywhere else, anyone can
                fork this template and start their own Cyberia Club without
                asking permission.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                [
                  "01",
                  "A room",
                  "A living room, studio, or patio where you can hang out, make things, and set up a camera.",
                ],
                [
                  "2×",
                  "A rhythm",
                  "Twice a month. Often enough to keep momentum, spaced out for two weeks of propagation.",
                ],
                [
                  "01",
                  "A stream",
                  "Rule One. Streaming the club connects your room to every other cell in Cyberia.",
                ],
                [
                  "01",
                  "A quest",
                  "Leave every meetup with one concrete thing to carry out and report back on.",
                ],
              ].map(([num, title, desc]) => (
                <div key={title} className="galaxy-card p-5 space-y-2">
                  <span className="font-display font-black text-3xl galaxy-gradient-text block leading-none">
                    {num}
                  </span>
                  <h2 className="text-lg font-bold">{title}</h2>
                  <p className="text-sm text-[#b2a3d4]">{desc}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-6 galaxy-card-glow p-6 space-y-3">
                <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
                  Growing -CCRU Network
                </span>
                <div className="font-mono-tech text-xs sm:text-sm space-y-2">
                  <div className="text-[#d8b4fe] font-bold">
                    CYBERIA · Decentralized Plur
                  </div>
                  <div className="pl-4 border-l border-[rgba(206,173,255,0.45)] space-y-2 text-[#f4eeff]">
                    <div>
                      <span className="text-[#f472b6]">├─ </span>ACCRU · Austin,
                      TX (Founding Club &amp; Template)
                    </div>
                    <div>
                      <span className="text-[#f472b6]">├─ </span>CCCRU · Canada
                      (Sister Research Unit)
                    </div>
                    <div>
                      <span className="text-[#f472b6]">├─ </span>Wider FUTO
                      &amp; Open Cybernetic Circles
                    </div>
                    <div className="text-[#b2a3d4]">
                      <span className="text-[#f472b6]">└─ </span>Your City ·
                      Fork the repo and start a cell
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-6 space-y-4">
                <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
                  Open-source club kit
                </span>
                <h2 className="text-2xl font-bold">
                  Fork the portal and make your own
                </h2>
                <p className="text-sm sm:text-base text-[#b2a3d4] leading-relaxed">
                  Everything ACCRU builds (our 140-character signal portal,
                  scrubbable birth timeline, QR onboarding page, and launch
                  notes) is CC0 public domain. Take whatever is useful and
                  mutate it.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/portal"
                    className="galaxy-btn-primary px-5 py-2.5 text-xs inline-block"
                  >
                    Try Signal Portal →
                  </Link>
                  <a
                    href="https://github.com/Kat-Stack/cyberian-clubs"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-lg font-mono-tech text-xs font-bold uppercase text-[#d8b4fe] border border-[rgba(206,173,255,0.45)] hover:bg-[#a855f7]/20"
                  >
                    Fork on GitHub ↗
                  </a>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => goTab("home")}
              className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[#d8b4fe] border-b-2 border-[#f472b6] pb-0.5 hover:text-white cursor-pointer"
            >
              Back to Home →
            </button>
          </div>
        )}
      </main>

      {/* Join Strip */}
      <section
        id="join"
        className="border-t border-[rgba(206,173,255,0.35)] bg-gradient-to-b from-[#1e0e3e]/70 to-[#0a0516]/95 py-10"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-5">
          <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.18em] text-[#d8b4fe]">
            Austin · Come Hang
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl">
            Come make something
          </h2>
          <p className="text-base text-[#b2a3d4] max-w-xl">
            Tech folks, cyberneticists, artists, filmmakers, musicians, and
            internet weirdos getting in the same room in Austin. Bring an idea,
            a camera, or just yourself.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#0c061c]/85 border border-[rgba(173,136,255,0.24)] rounded-xl p-4 font-mono-tech text-xs">
              <span className="block text-[10px] uppercase tracking-widest text-[#d8b4fe] mb-1">
                Founding Launch Mixer
              </span>
              Thu Jan 14, 2027 · Austin, TX
            </div>
            <Link
              href="/portal"
              className="bg-[#0c061c]/85 border border-[rgba(173,136,255,0.24)] hover:border-[#f472b6] rounded-xl p-4 font-mono-tech text-xs block transition-colors"
            >
              <span className="block text-[10px] uppercase tracking-widest text-[#d8b4fe] mb-1">
                Live Signal Portal
              </span>
              Drop a 140-char signal →
            </Link>
            <a
              href="https://github.com/Kat-Stack/cyberian-clubs"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#0c061c]/85 border border-[rgba(173,136,255,0.24)] hover:border-[#f472b6] rounded-xl p-4 font-mono-tech text-xs block transition-colors"
            >
              <span className="block text-[10px] uppercase tracking-widest text-[#d8b4fe] mb-1">
                Open Repo
              </span>
              github.com/Kat-Stack/cyberian-clubs ↗
            </a>
            <a
              href="https://thevatstack.substack.com"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#0c061c]/85 border border-[rgba(173,136,255,0.24)] hover:border-[#f472b6] rounded-xl p-4 font-mono-tech text-xs block transition-colors"
            >
              <span className="block text-[10px] uppercase tracking-widest text-[#d8b4fe] mb-1">
                Field Writing
              </span>
              thevatstack.substack.com ↗
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-[rgba(173,136,255,0.24)] bg-[#06030e]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 font-mono-tech text-[11px] uppercase text-[#b2a3d4]">
          <span>
            <strong className="text-[#d8b4fe]">CC0 / NO IP</strong> · CYBERIA
            BELONGS TO EVERYBODY
          </span>
          <span>ACCRU · AUSTIN, TX · CREATE · PROPAGATE · OBSERVE</span>
        </div>
      </footer>
    </div>
  );
}
