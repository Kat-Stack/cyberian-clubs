import { NextResponse } from "next/server";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db, ensureDb } from "@/db";
import { chronicles, signals } from "@/db/schema";
import { toChronicleDTO } from "@/lib/gemini";
import { getGeminiModel, getSynthesisThreshold } from "@/lib/constants";
import { isValidAdmin } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await ensureDb();
    const includeHidden =
      new URL(req.url).searchParams.get("includeHidden") === "1" &&
      isValidAdmin(req);

    const allChronicles = await db
      .select()
      .from(chronicles)
      .orderBy(desc(chronicles.version));

    const chronicleDTOs = allChronicles.map(toChronicleDTO);
    // Keep Transmission 00 (or latest >= 0) as the default main page; -1 is an Easter Egg
    const latestChronicle =
      chronicleDTOs.find((c) => c.version >= 0) ?? chronicleDTOs[0] ?? null;

    const signalRows = await db
      .select()
      .from(signals)
      .where(includeHidden ? undefined : eq(signals.hidden, 0))
      .orderBy(desc(signals.createdAt))
      .limit(200);

    const now = Date.now();
    const liveSignals = await db
      .select()
      .from(signals)
      .where(
        and(
          eq(signals.hidden, 0),
          eq(signals.isLive, 1),
          gt(signals.liveExpiresAt, now)
        )
      )
      .orderBy(desc(signals.createdAt));

    const pendingRows = await db
      .select({ id: signals.id })
      .from(signals)
      .where(and(eq(signals.hidden, 0), isNull(signals.synthesizedInVersion)));

    const visibleSignals = signalRows.filter((s) => s.hidden === 0);
    const uniqueNodes = new Set(
      visibleSignals.map((s) => s.handle.toLowerCase())
    ).size;
    const atxCount = visibleSignals.filter((s) => s.origin === "ATX").length;
    const cyberiaCount = visibleSignals.filter(
      (s) => s.origin === "CYBERIA" || s.origin === "NET"
    ).length;

    return NextResponse.json({
      latestChronicle,
      chronicles: chronicleDTOs,
      signals: signalRows,
      liveSignals,
      stats: {
        totalSignals: visibleSignals.length,
        pendingSignals: pendingRows.length,
        threshold: getSynthesisThreshold(),
        uniqueNodes,
        atxCount,
        cyberiaCount,
        geminiModel: getGeminiModel(),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      },
    });
  } catch (err) {
    console.error("GET /api/state failed:", err);
    return NextResponse.json(
      { error: "Failed to load Cyberia portal state" },
      { status: 500 }
    );
  }
}
