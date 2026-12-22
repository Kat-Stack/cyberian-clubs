import { z } from "zod";
import {
  MAX_HANDLE_LENGTH,
  MAX_SIGNAL_LENGTH,
  SIGNAL_KINDS,
} from "./constants";

const kindIds = SIGNAL_KINDS.map((k) => k.id) as [string, ...string[]];

export const createSignalSchema = z.object({
  handle: z
    .string()
    .trim()
    .max(MAX_HANDLE_LENGTH, `Handle must be ${MAX_HANDLE_LENGTH} chars or fewer`)
    .optional()
    .transform((v) => {
      const cleaned = (v || "")
        .replace(/^@+/, "")
        .replace(/[^a-zA-Z0-9._-]/g, "")
        .slice(0, MAX_HANDLE_LENGTH);
      return cleaned || "anon-node";
    }),
  text: z
    .string()
    .trim()
    .min(1, "Transmission cannot be empty")
    .max(
      MAX_SIGNAL_LENGTH,
      `Keep it punchy: ${MAX_SIGNAL_LENGTH} characters max (classic Twitter rules)`
    ),
  url: z
    .string()
    .trim()
    .min(1, "Drop a link to your stream, clip, track, art, or doc")
    .max(500, "URL is too long")
    .refine(
      (raw) => {
        try {
          const parsed = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Must be a valid http(s) URL" }
    )
    .transform((raw) => (raw.startsWith("http") ? raw : `https://${raw}`)),
  kind: z.enum(kindIds).default("stream"),
  origin: z
    .enum(["ATX", "CYBERIA", "NET"])
    .default("CYBERIA")
    .transform((v) => (v === "NET" ? "CYBERIA" : v)),
  isLive: z.boolean().optional().default(false),
});

// Lightweight in-memory rate limit: max 8 posts per 60 seconds per IP
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 8;

  const history = (rateBuckets.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (history.length >= maxRequests) {
    const oldest = history[0];
    const retryAfterSec = Math.ceil((windowMs - (now - oldest)) / 1000);
    return { allowed: false, retryAfterSec };
  }

  history.push(now);
  rateBuckets.set(ip, history);
  return { allowed: true };
}

export function isValidAdmin(req: Request): boolean {
  const configured = process.env.ADMIN_SECRET?.trim();
  if (!configured) return false;
  const supplied = req.headers.get("x-admin-secret")?.trim();
  return Boolean(supplied && supplied === configured);
}
