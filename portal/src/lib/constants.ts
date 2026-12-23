export const MAX_SIGNAL_LENGTH = 140;
export const MAX_HANDLE_LENGTH = 28;
export const DEFAULT_SYNTHESIS_THRESHOLD = 5;
export const LIVE_DURATION_MS = 4 * 60 * 60 * 1000; // 4 hours auto-expiry for ON AIR status

export const SIGNAL_KINDS = [
  { id: "stream", label: "STREAM", desc: "Livestream or VOD" },
  { id: "clip", label: "CLIP", desc: "Footage / B-roll / edit" },
  { id: "audio", label: "AUDIO", desc: "Music / synth / voice" },
  { id: "visual", label: "VISUAL", desc: "Art / poster / glitch" },
  { id: "lore", label: "LORE", desc: "Theory / manifesto / zine" },
] as const;

export type SignalKind = (typeof SIGNAL_KINDS)[number]["id"];

export const SIGNAL_ORIGINS = ["ATX", "CYBERIA"] as const;
export type SignalOrigin = (typeof SIGNAL_ORIGINS)[number];

export function formatVersionTag(version: number): string {
  if (version < 0) {
    return `v-${String(Math.abs(version)).padStart(2, "0")}`;
  }
  return `v${String(version).padStart(2, "0")}`;
}

export function getSynthesisThreshold(): number {
  const raw = Number(process.env.SYNTHESIS_THRESHOLD);
  if (Number.isFinite(raw) && raw >= 1 && raw <= 50) {
    return Math.floor(raw);
  }
  return DEFAULT_SYNTHESIS_THRESHOLD;
}

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

const DEPRECATED_GEMINI_MODELS = new Set([
  "gemini-2.5-flash",
  "models/gemini-2.5-flash",
]);

export function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  if (!configured || DEPRECATED_GEMINI_MODELS.has(configured)) {
    return DEFAULT_GEMINI_MODEL;
  }
  return configured;
}
