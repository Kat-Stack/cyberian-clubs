import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db, ensureDb } from "@/db";
import { signals } from "@/db/schema";
import { getSynthesisThreshold, LIVE_DURATION_MS } from "@/lib/constants";
import { maybeAutoSynthesize } from "@/lib/gemini";
import { checkRateLimit, createSignalSchema } from "@/lib/validation";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    await ensureDb();

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";

    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Signal cooldown active. Transmit again in ${rate.retryAfterSec}s.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = createSignalSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid transmission";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const { handle, text, url, kind, origin, isLive } = parsed.data;
    const now = Date.now();
    const liveFlag = isLive ? 1 : 0;
    const liveExpiresAt = isLive ? now + LIVE_DURATION_MS : null;

    const [created] = await db
      .insert(signals)
      .values({
        handle,
        text,
        url,
        kind,
        origin,
        isLive: liveFlag,
        liveExpiresAt,
        hidden: 0,
        createdAt: now,
      })
      .returning();

    let synthesizedChronicle = null;
    let synthesisNote: string | null = null;
    try {
      synthesizedChronicle = await maybeAutoSynthesize();
    } catch (err) {
      console.error("Auto-synthesis failed (signal still saved):", err);
      synthesisNote = "Signal saved; Gemini synthesis will retry on next wave.";
    }

    const pendingRows = await db
      .select({ id: signals.id })
      .from(signals)
      .where(and(eq(signals.hidden, 0), isNull(signals.synthesizedInVersion)));

    return NextResponse.json(
      {
        signal: created,
        synthesizedChronicle,
        synthesisNote,
        pendingSignals: pendingRows.length,
        threshold: getSynthesisThreshold(),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/signals failed:", err);
    return NextResponse.json(
      { error: "Failed to transmit signal" },
      { status: 500 }
    );
  }
}
