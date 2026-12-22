import { GoogleGenAI, Type } from "@google/genai";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db, ensureDb } from "@/db";
import { chronicles, signals, type ChronicleRow } from "@/db/schema";
import { getGeminiModel, getSynthesisThreshold } from "@/lib/constants";

export interface ChronicleDTO {
  id: number;
  version: number;
  headline: string;
  narrative: string;
  threads: string[];
  quests: string[];
  signalCount: number;
  newSignalCount: number;
  model: string;
  createdAt: number;
}

export function toChronicleDTO(row: ChronicleRow): ChronicleDTO {
  let threads: string[] = [];
  let quests: string[] = [];
  try {
    threads = JSON.parse(row.threadsJson);
  } catch {
    threads = [];
  }
  try {
    quests = JSON.parse(row.questsJson);
  } catch {
    quests = [];
  }
  return {
    id: row.id,
    version: row.version,
    headline: row.headline,
    narrative: row.narrative,
    threads,
    quests,
    signalCount: row.signalCount,
    newSignalCount: row.newSignalCount,
    model: row.model,
    createdAt: row.createdAt,
  };
}

let synthesisInFlight: Promise<ChronicleDTO | null> | null = null;

export async function maybeAutoSynthesize(): Promise<ChronicleDTO | null> {
  await ensureDb();
  const threshold = getSynthesisThreshold();
  const pending = await db
    .select()
    .from(signals)
    .where(and(eq(signals.hidden, 0), isNull(signals.synthesizedInVersion)));

  if (pending.length < threshold) {
    return null;
  }

  return runSynthesis({ force: false });
}

export async function runSynthesis(opts: {
  force?: boolean;
}): Promise<ChronicleDTO | null> {
  if (synthesisInFlight) {
    return synthesisInFlight;
  }

  synthesisInFlight = doSynthesis(opts).finally(() => {
    synthesisInFlight = null;
  });

  return synthesisInFlight;
}

async function doSynthesis(opts: {
  force?: boolean;
}): Promise<ChronicleDTO | null> {
  await ensureDb();

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    if (opts.force) {
      throw new Error(
        "GEMINI_API_KEY is not set. Add it to portal/.env.local to synthesize with Gemini."
      );
    }
    return null;
  }

  const pendingSignals = await db
    .select()
    .from(signals)
    .where(and(eq(signals.hidden, 0), isNull(signals.synthesizedInVersion)))
    .orderBy(asc(signals.createdAt));

  if (pendingSignals.length === 0) {
    if (opts.force) {
      throw new Error("No new unsynthesized signals to weave into the Chronicle yet.");
    }
    return null;
  }

  const [latestChronicle] = await db
    .select()
    .from(chronicles)
    .orderBy(desc(chronicles.version))
    .limit(1);

  const allVisibleSignals = await db
    .select()
    .from(signals)
    .where(eq(signals.hidden, 0))
    .orderBy(asc(signals.createdAt));

  const nextVersion = Math.max(0, latestChronicle?.version ?? 0) + 1;
  const modelName = getGeminiModel();

  const formattedNewSignals = pendingSignals
    .map(
      (s, i) =>
        `${i + 1}. [@${s.handle} | ${s.origin} | ${s.kind.toUpperCase()}${
          s.isLive ? " | LIVE" : ""
        }] "${s.text}" (${s.url})`
    )
    .join("\n");

  const recentArchiveContext = allVisibleSignals
    .slice(-30)
    .map((s) => `- @${s.handle} (${s.origin}/${s.kind}): "${s.text}"`)
    .join("\n");

  const prompt = `You are the living Narrative Synthesizer for CYBERIA, a decentralized cybernetic culture, collective organism (Plur), and open-source documentary film being created live on stream across Austin (ATX) and wider CYBERIA nodes worldwide.

Philosophy & tone:
- Cyberia belongs to nobody and everybody (no IP, open culture).
- Grounded in Virtualism: Plur = the plural virtual intelligence (the gene, meme, and teme body acting together in an environment; clubs, networks, streamers with their audiences, and even individual humans are all plurs). Sing = a singular unit viewed at a specific scale. Understanding Space = the entropy/encoding space of our signals inside the Tee. Hyperstition = fictions that make themselves real by spreading.
- Rule One of Cyberia Club: Cyberia Club gets streamed so all Cyberians have access to the learnings.
- Voice: Natural, human, vivid, warm, slightly subversive. Never stiff corporate copy, never generic sci-fi clichés, and NEVER use em-dashes or en-dashes.
- Every claim MUST stay anchored to what real participants actually uploaded below. Credit handles naturally (e.g., @handle) and weave their actual streams, clips, audio, visuals, and lore into an evolving story of who Cyberia is becoming.

PREVIOUS CHRONICLE (v${latestChronicle?.version ?? 0}):
Headline: ${latestChronicle?.headline ?? "None"}
${latestChronicle?.narrative ?? "Blank static."}

NEW SIGNALS TRIGGERING EDITION v${nextVersion} (${pendingSignals.length} new transmissions):
${formattedNewSignals}

RECENT ARCHIVE MEMORY (up to 30 latest signals for continuity):
${recentArchiveContext}

Task:
Rewrite the living Narrative of Cyberia for Edition v${nextVersion}.
- headline: punchy natural title (max 70 chars), prefixed with "Edition ${String(nextVersion).padStart(2, "0")} · ".
- narrative: 3 to 4 crisp paragraphs (separated by blank lines) evolving Cyberia's collective identity based on the actual signals above. Reflect both what just happened and what kind of Plur is emerging.
- threads: 3 to 6 short motif tags (2 to 5 words each) currently shaping the Understanding Space.
- quests: 3 to 4 concrete, exciting Open Quests telling ATX locals and wider CYBERIA nodes what to film, stream, score, or create next to push our 10 to 20 minute collective documentary forward.`;

  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: {
      temperature: 0.9,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          narrative: { type: Type.STRING },
          threads: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          quests: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["headline", "narrative", "threads", "quests"],
      },
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(rawText) as {
    headline: string;
    narrative: string;
    threads: string[];
    quests: string[];
  };

  const now = Date.now();

  const [inserted] = await db
    .insert(chronicles)
    .values({
      version: nextVersion,
      headline: parsed.headline.trim().slice(0, 120),
      narrative: parsed.narrative.trim(),
      threadsJson: JSON.stringify((parsed.threads || []).slice(0, 8)),
      questsJson: JSON.stringify((parsed.quests || []).slice(0, 5)),
      signalCount: allVisibleSignals.length,
      newSignalCount: pendingSignals.length,
      model: modelName,
      createdAt: now,
    })
    .returning();

  // Mark pending signals as absorbed into this chronicle version
  for (const sig of pendingSignals) {
    await db
      .update(signals)
      .set({ synthesizedInVersion: nextVersion })
      .where(eq(signals.id, sig.id));
  }

  return toChronicleDTO(inserted);
}
