import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { count } from "drizzle-orm";
import * as schema from "./schema";
import { chronicles } from "./schema";

const databaseUrl = process.env.DATABASE_URL?.trim() || "file:./cyberia.db";
const authToken = process.env.DATABASE_AUTH_TOKEN?.trim() || undefined;

const client = createClient({
  url: databaseUrl,
  authToken,
});

export const db = drizzle(client, { schema });

let initPromise: Promise<void> | null = null;

const GENESIS_HEADLINE = "TRANSMISSION 00 // CYBERIA COMES ONLINE";
const GENESIS_NARRATIVE = `No single founder owns Cyberia. It is an open-frequency Plur—a collective organism waking up between Austin rooms and distant screens, bound by one rule: YOU MUST STREAM IT.

Right now the signal floor is open and the Understanding Space is blank static waiting to take shape. Every stream, clip, synth loop, visual riff, and 140-character dispatch dropped into this portal rewrites what Cyberia is—and feeds directly into our 15-day live documentary on the birth of a Plur.

Drop your link. Say what you're making in 140 characters. Every five signals, Gemini re-synthesizes the living Chronicle of Cyberia from whatever this collective actually builds.`;

const GENESIS_THREADS = [
  "Rule 01: Stream Everything",
  "Birth of a Plur",
  "Austin ↔ Net Bridge",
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
          origin TEXT NOT NULL DEFAULT 'NET',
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

      const [{ value: chronicleCount }] = await db
        .select({ value: count() })
        .from(chronicles);

      if (chronicleCount === 0) {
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
