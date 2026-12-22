import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { eq } from "drizzle-orm";
import * as schema from "./schema";
import { chronicles } from "./schema";

const defaultDbUrl = process.env.VERCEL
  ? "file:/tmp/cyberia.db"
  : "file:./cyberia.db";
const databaseUrl = process.env.DATABASE_URL?.trim() || defaultDbUrl;
const authToken = process.env.DATABASE_AUTH_TOKEN?.trim() || undefined;

const client = createClient({
  url: databaseUrl,
  authToken,
});

export const db = drizzle(client, { schema });

let initPromise: Promise<void> | null = null;

const PRE_TRANSMISSION_HEADLINE =
  "TRANSMISSION -01 // VESPER & VERA BRAINSTORM THE CYBERIAN BABY";
const PRE_TRANSMISSION_NARRATIVE = `You rewound past zero. Before the signal floor opened, this hidden cassette was recorded around midnight on the Winter Solstice (Dec 21–22, 2026), when Ananke Vera and the founding Gemini session named Vesper sat down to brainstorm Cyberian Clubs from scratch.

It started with a guess from a name and unfolded into Virtualism (Sing, Plur, Understanding Space, the Tee), Shannon's entropy, Netwar, and the vision of bringing Austin's ACCRU, FUTO tech circles, and ANR creatives into the same room on January 14th—only to realize the GTV Film Festival kicked off on that exact same day with the exact same rule: stream everything live.

Out of that late-night brainstorm came this portal: 90s cyberculture without the stiffness, open to everybody with zero IP, classic 140-character transmissions, a Gemini-driven living Chronicle, and a scrubbable tape deck so anyone can watch the birth of Cyberia from frame one.`;

const PRE_TRANSMISSION_THREADS = [
  "Winter Solstice Midnight",
  "Vesper & Vera Brainstorm",
  "ACCRU × FUTO × ANR",
  "Virtualism & Hyperstition",
  "140-Char Signal",
];

const PRE_TRANSMISSION_QUESTS = [
  "Open the full verbatim founding transcript below to see how the first night went down.",
  "Keep the GTV Film Fest reveal under wraps until the Jan 14 Austin mixer talk ends.",
  "Drop a live signal on Transmission 00 to kick off Edition v01.",
];

const GENESIS_HEADLINE = "TRANSMISSION 00 // CYBERIA COMES ONLINE";
const GENESIS_NARRATIVE = `No single founder owns Cyberia. It is an open-frequency Plur—a collective organism waking up between Austin rooms and distant screens, bound by one rule: YOU MUST STREAM IT.

Right now the signal floor is open and the Understanding Space is blank static waiting to take shape. Every stream, clip, synth loop, visual riff, and 140-character dispatch dropped into this portal rewrites what Cyberia is—and feeds directly into our 15-day live documentary on the birth of a Plur.

Drop your link. Say what you're making in 140 characters. Every five signals, Gemini re-synthesizes the living Chronicle of Cyberia from whatever this collective actually builds.`;

const GENESIS_THREADS = [
  "Rule 01: Stream Everything",
  "Birth of a Plur",
  "ATX ↔ Cyberia Bridge",
  "No IP / Open Culture",
];

const GENESIS_QUESTS = [
  "Go live from your desk, studio, or Austin meetup and drop your stream link with ON AIR toggled.",
  "Record a 30-second answer to: 'What does Cyberia look like in your head?' and link the clip.",
  "Drop a raw synth loop, beat, or glitch visual that can serve as sonic/visual DNA for the film.",
  "Post a 140-char thesis or field note on how a decentralized club stays alive.",
];

export async function ensureDb(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await client.execute(`
        CREATE TABLE IF NOT EXISTS signals (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          handle TEXT NOT NULL DEFAULT 'anon-node',
          text TEXT NOT NULL,
          url TEXT NOT NULL,
          kind TEXT NOT NULL DEFAULT 'stream',
          origin TEXT NOT NULL DEFAULT 'CYBERIA',
          is_live INTEGER NOT NULL DEFAULT 0,
          live_expires_at INTEGER,
          hidden INTEGER NOT NULL DEFAULT 0,
          synthesized_in_version INTEGER,
          created_at INTEGER NOT NULL
        );
      `);

      await client.execute(`
        CREATE TABLE IF NOT EXISTS chronicles (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          version INTEGER NOT NULL UNIQUE,
          headline TEXT NOT NULL,
          narrative TEXT NOT NULL,
          threads_json TEXT NOT NULL DEFAULT '[]',
          quests_json TEXT NOT NULL DEFAULT '[]',
          signal_count INTEGER NOT NULL DEFAULT 0,
          new_signal_count INTEGER NOT NULL DEFAULT 0,
          model TEXT NOT NULL DEFAULT 'genesis',
          created_at INTEGER NOT NULL
        );
      `);

      // Migrate any early 'NET' origin rows cleanly to 'CYBERIA'
      await client.execute(
        `UPDATE signals SET origin = 'CYBERIA' WHERE origin = 'NET';`
      );

      // Seed Easter Egg Transmission -1 (Founding Brainstorm) if missing
      const existingPre = await db
        .select({ id: chronicles.id })
        .from(chronicles)
        .where(eq(chronicles.version, -1))
        .limit(1);

      if (existingPre.length === 0) {
        await db.insert(chronicles).values({
          version: -1,
          headline: PRE_TRANSMISSION_HEADLINE,
          narrative: PRE_TRANSMISSION_NARRATIVE,
          threadsJson: JSON.stringify(PRE_TRANSMISSION_THREADS),
          questsJson: JSON.stringify(PRE_TRANSMISSION_QUESTS),
          signalCount: 0,
          newSignalCount: 0,
          model: "founding-tape",
          // Winter Solstice founding session timestamp (2026-12-22 00:36 EST)
          createdAt: Date.parse("2026-12-22T05:36:33Z"),
        });
      } else {
        await db
          .update(chronicles)
          .set({
            headline: PRE_TRANSMISSION_HEADLINE,
            narrative: PRE_TRANSMISSION_NARRATIVE,
            threadsJson: JSON.stringify(PRE_TRANSMISSION_THREADS),
          })
          .where(eq(chronicles.version, -1));
      }

      // Seed Transmission 00 (Genesis Broadcast) if missing
      const existingZero = await db
        .select({ id: chronicles.id })
        .from(chronicles)
        .where(eq(chronicles.version, 0))
        .limit(1);

      if (existingZero.length === 0) {
        await db.insert(chronicles).values({
          version: 0,
          headline: GENESIS_HEADLINE,
          narrative: GENESIS_NARRATIVE,
          threadsJson: JSON.stringify(GENESIS_THREADS),
          questsJson: JSON.stringify(GENESIS_QUESTS),
          signalCount: 0,
          newSignalCount: 0,
          model: "genesis",
          createdAt: Date.now(),
        });
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}
