# Cyberian Club Template — How to Fork Your Own Cell (CC0 / No IP)

> **The One Rule of Cyberian Club:** You must stream it so all Cyberians have access to the learnings.

Cyberia is not a franchise and has no copyright. It is a decentralized *Plur* made of autonomous local and online cells (`ACCRU`, `CCCRU`, and whatever your city or network builds next). Use this playbook to spin up a Cyberian Club anywhere.

---

## 1. The Minimum Viable Club Cell
You only need three ingredients:
1. **A collision of worlds:** Mix at least two scenes that don't usually share a room (e.g., engineers/open-source builders + local artists/musicians/filmmakers + internet researchers).
2. **A shared time-boxed quest:** Don't just hold endless theory meetings. Pick a concrete 1–2 week creative or technical artifact the group has to ship *together* (a short film, a pirate radio night, a zine, a game, a live stream festival, a neighborhood synth jam).
3. **Radical broadcast openness:** Stream the sessions, post the links, and let remote Cyberians remix and contribute.

## 2. Spin Up Your Own Portal Instance
The `portal/` app in this repository is built to be forked for any Cyberian Club:
1. Clone/fork this repo.
2. Copy `portal/.env.example` to `portal/.env.local`.
3. Add a Google Gemini API key (`GEMINI_API_KEY`) and set your `SYNTHESIS_THRESHOLD` (e.g. `5` signals per narrative rewrite) and `ADMIN_SECRET`.
4. Run locally with zero DB setup (`DATABASE_URL=file:./cyberia.db`), or deploy to Railway / Fly.io / a VPS / Vercel + Turso.
5. Customize the Genesis broadcast in `portal/src/db/index.ts` and the Gemini prompt in `portal/src/lib/gemini.ts` for your city or quest.

## 3. Connect Back to the Wider Plur
- Cross-post your portal URL and livestreams to sister `-CCRU` cells and wider Cyberia channels.
- Save VODs and export your Chronicle version history (`v00` → `vXX`) at the end of each quest so future clubs inherit the learnings.

---

**License:** CC0 / Public Domain. Take it, mutate it, stream it.
