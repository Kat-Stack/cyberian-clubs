# CYBERIAN CLUBS // Founding ACCRU Template (CC0 / No IP)

> **The One Rule of Cyberian Club:** You must stream it so all Cyberians have access to the learnings.

This repository is the open-source, no-IP template built for the founding **ACCRU (Applied/Austin Cyberian Culture Research Unit)** Cyberian Club launch on **January 14, 2027** — and free for any club, cell, or network organism (*Plur*) to fork and make their own Cyberia.

## What's Inside

- **`portal/`** — The **Cyberia Signal Portal & Gemini Narrative Engine** (Next.js + Drizzle/LibSQL + Google Gemini API).
  - Open to anyone (no accounts, no IP).
  - **140-character** classic-Twitter-length transmissions + links to livestreams, clips, audio, visuals, and lore.
  - **ON AIR Strip** showing live streams currently broadcasting.
  - **Living Chronicle:** Every *N* signals (default `5`), **Gemini** automatically rewrites the evolving narrative of Cyberia from what participants actually uploaded—complete with full version history (`v00`, `v01`, `v02`...), inline diffs, emerging Understanding Space motifs, and Open Quests for the documentary.
  - **`/timeline`** — Public **Scrubbable Birth Timeline & Modification Ledger**: VCR-style scrubber & autoplay deck, word-level diffs (`v(N-1) → vN` or `v00 → vN`), causal signals that triggered each mutation, full public event audit log, and one-click CC0 `.md`/`.json` export.
  - **`/join`** — High-contrast **Party Projector / QR Mode** for live events.
  - **`/admin`** — Passphrase-protected Control Deck for manual stage demos ("Synthesize Now") and spam moderation.
- **`kit/`** — Club launch docs & playbooks (starting with `gtv-fest-brief.md`).
- **`PLAN.md`** — 2.5-week roadmap toward Jan 14.

## Run the Portal Locally

```bash
cd portal
cp .env.example .env.local
# Add your GEMINI_API_KEY in .env.local (get one at https://aistudio.google.com/apikey)
npm install
npm run dev
```

Open **http://localhost:3000** (or **http://localhost:3000/join** for projector QR mode).

## License

**CC0 1.0 Universal (Public Domain / No IP).** Cyberia belongs to nobody and everybody. Fork it, mutate it, stream it.
