# Cyberian Clubs — 2.5-Week Launch Plan (Target: Jan 14, 2027)

**Goal:** Launch the founding ACCRU Cyberian Club in Austin on **Jan 14, 2027**, unveil the collective **GTV Film Festival** quest (Jan 14–28), and run a live, Gemini-powered **Cyberia Portal & Narrative Engine** that turns distributed livestreams and creative artifacts into an evolving collective mythos and a finished 10–20 minute documentary.

---

## Repository Blueprint (Built as a Forkable Cyberian Club Template)

```text
CyberiaClubs/
├── PLAN.md                   # This roadmap
├── portal/                   # Next.js + Gemini Narrative Engine web app
└── kit/                      # Founding Cyberian Club playbook & Jan 14 launch kit
    ├── gtv-fest-brief.md     # Verified GTV Film Fest rules, deadlines & 15-day spine
    ├── anr-promo.md          # Mystery-preserving party/mixer copy for ANR & Austin scenes
    ├── jan14-talk.md         # Virtualism + Hyperstition primer & GTV reveal script/deck
    └── club-template.md      # Forkable guide for future -CCRU / Cyberian Clubs
```

---

## Core System: The Cyberia Portal (`portal/`)

### Tech Stack
- **Frontend & API:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Database:** Drizzle ORM + LibSQL/SQLite (zero-config local file in dev; 1-env-var swap to Turso for cloud deploy, or persistent disk on Railway/Fly/VPS)
- **Narrative Engine:** Google Gemini API (`@google/genai`) — `gemini-2.5-flash` (fast/low-cost) or `gemini-2.5-pro` (deeper synthesis), configurable via env var

### MVP Features (Must Ship Before Jan 14)
1. **The Living Chronicle ("Narrative of Cyberia"):**
   - Displays the latest Gemini-synthesized narrative of the nation/Plur of Cyberia, plus **Emerging Threads**, **Open Quests** (prompts for what creators should film/make next), and **Active Nodes**.
   - **Version Timeline:** Scrub through every past edition (`v0.1` → `v0.2` → ...) to watch the Plur's Understanding Space mutate in real time (also doubles as killer documentary footage).
   - **Auto-Synthesis Trigger:** Every `N` approved/new uploads (default `5`, configurable), Gemini automatically synthesizes a new Chronicle edition from the previous Chronicle + new uploads. Also includes a password-protected **Admin Synthesize Now** button for live party demos on Jan 14!
2. **Signal Submission Portal ("Transmit to the Plur"):**
   - Mobile-first form: Link (YouTube/Twitch/Kick/X/TikTok/Drive/etc.), Title, Description / Lore note, Creator/Node Handle, Origin (`Austin Local` / `Remote / Internet`), Artifact Type (`Livestream`, `Clip / Footage`, `Music / Audio`, `Visual / Art`, `Lore / Writing`), and optional **Currently Live** toggle.
   - Instant feedback showing *"Signal 3 of 5 until next Narrative Mutation"* (creates an awesome game-like collective progress bar!).
3. **Live Stream Directory & Signal Feed:**
   - **"ON AIR" Strip:** Highlights nodes currently livestreaming (with direct links & auto-expiring live status so it stays fresh).
   - **Filterable Archive Feed:** Browse by type, local vs. remote, or search—doubles as the footage/asset bin for film editors and transparent proof-of-livestream for GTV judges.
4. **Jan 14 Party QR / Onboarding Mode:**
   - Dedicated `/join` (or QR modal) route designed to be projected on screen right after the reveal so everyone in the room scans, picks a node handle, and transmits their first signal live on stream.

---

## Timeline (~2.5 Weeks: Dec 22 – Jan 14)

- **Phase 1 (Dec 22 – Dec 26) — Core Portal & Gemini Engine:**
  - Scaffold `portal/`, database schema, Signal submission + feed, Gemini Narrative Synthesizer + version history, admin controls.
  - Test end-to-end with a real Gemini API key and seed data.
- **Phase 2 (Dec 27 – Jan 2) — Event Kit, Promo & Visual Polish:**
  - Draft ANR / Austin promo copy (`kit/anr-promo.md`) so recruitment goes out early.
  - Draft the Virtualism + Hyperstition talk + GTV reveal (`kit/jan14-talk.md`) + clean presentation deck.
  - Polish portal UI (distinctive Cyberian aesthetic—NOT generic slop!), mobile QR onboarding, ON AIR bar, and live progress meter toward next rewrite.
- **Phase 3 (Jan 3 – Jan 9) — Deploy, Stress-Test & GTV Application:**
  - Deploy portal to production with custom domain (if desired).
  - Submit official GTV Film Fest application (before Jan 14 deadline!).
  - Dry-run the portal with a few ACCRU members to verify uploads, live links, and Gemini rewrites feel great.
- **Phase 4 (Jan 10 – Jan 13) — Lock Logistics & Club Template:**
  - Finalize Jan 14 stream rig (make sure party ideation + reveal are livestreamed & VODs saved!).
  - Write `kit/club-template.md` so the repo is ready as the open-source template for wider Cyberian Clubs.
- **Launch Day (Thu Jan 14):** Party → Talk → Reveal → First Chronicle Mutation live on stream!
