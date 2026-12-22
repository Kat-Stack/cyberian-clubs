import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";

export const signals = sqliteTable("signals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  handle: text("handle").notNull().default("anon-node"),
  text: text("text").notNull(),
  url: text("url").notNull(),
  kind: text("kind").notNull().default("stream"),
  origin: text("origin").notNull().default("CYBERIA"),
  isLive: integer("is_live").notNull().default(0),
  liveExpiresAt: integer("live_expires_at"),
  hidden: integer("hidden").notNull().default(0),
  synthesizedInVersion: integer("synthesized_in_version"),
  createdAt: integer("created_at").notNull(),
});

export const chronicles = sqliteTable("chronicles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  version: integer("version").notNull().unique(),
  headline: text("headline").notNull(),
  narrative: text("narrative").notNull(),
  threadsJson: text("threads_json").notNull().default("[]"),
  questsJson: text("quests_json").notNull().default("[]"),
  signalCount: integer("signal_count").notNull().default(0),
  newSignalCount: integer("new_signal_count").notNull().default(0),
  model: text("model").notNull().default("genesis"),
  createdAt: integer("created_at").notNull(),
});

export type SignalRow = typeof signals.$inferSelect;
export type ChronicleRow = typeof chronicles.$inferSelect;
