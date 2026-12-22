import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db, ensureDb } from "@/db";
import { chronicles, signals, type SignalRow } from "@/db/schema";
import { toChronicleDTO, type ChronicleDTO } from "@/lib/gemini";
import { getSynthesisThreshold } from "@/lib/constants";

export const dynamic = "force-dynamic";

export interface TimelineEvent {
  id: string;
  type: "chronicle" | "signal";
  timestamp: number;
  version?: number;
  headline?: string;
  model?: string;
  newSignalCount?: number;
  signal?: SignalRow;
}

export interface TimelineResponse {
  chronicles: ChronicleDTO[];
  signalsByVersion: Record<string, SignalRow[]>;
  pendingSignals: SignalRow[];
  events: TimelineEvent[];
  stats: {
    totalVersions: number;
    totalSignals: number;
    uniqueNodes: number;
    threshold: number;
    firstEventAt: number | null;
    lastEventAt: number | null;
  };
}

export async function GET() {
  try {
    await ensureDb();

    const chronicleRows = await db
      .select()
      .from(chronicles)
      .orderBy(asc(chronicles.version));

    const signalRows = await db
      .select()
      .from(signals)
      .where(eq(signals.hidden, 0))
      .orderBy(asc(signals.createdAt));

    const chronicleDTOs = chronicleRows.map(toChronicleDTO);

    const signalsByVersion: Record<string, SignalRow[]> = {};
    const pendingSignals: SignalRow[] = [];

    for (const c of chronicleDTOs) {
      signalsByVersion[String(c.version)] = [];
    }

    for (const sig of signalRows) {
      if (sig.synthesizedInVersion !== null) {
        const key = String(sig.synthesizedInVersion);
        if (!signalsByVersion[key]) signalsByVersion[key] = [];
        signalsByVersion[key].push(sig);
      } else {
        pendingSignals.push(sig);
      }
    }

    const events: TimelineEvent[] = [
      ...chronicleDTOs.map((c) => ({
        id: `chronicle-${c.version}`,
        type: "chronicle" as const,
        timestamp: c.createdAt,
        version: c.version,
        headline: c.headline,
        model: c.model,
        newSignalCount: c.newSignalCount,
      })),
      ...signalRows.map((s) => ({
        id: `signal-${s.id}`,
        type: "signal" as const,
        timestamp: s.createdAt,
        signal: s,
      })),
    ].sort((a, b) => a.timestamp - b.timestamp);

    const uniqueNodes = new Set(signalRows.map((s) => s.handle.toLowerCase())).size;

    const payload: TimelineResponse = {
      chronicles: chronicleDTOs,
      signalsByVersion,
      pendingSignals,
      events,
      stats: {
        totalVersions: chronicleDTOs.length,
        totalSignals: signalRows.length,
        uniqueNodes,
        threshold: getSynthesisThreshold(),
        firstEventAt: events[0]?.timestamp ?? null,
        lastEventAt: events[events.length - 1]?.timestamp ?? null,
      },
    };

    return NextResponse.json(payload);
  } catch (err) {
    console.error("GET /api/timeline failed:", err);
    return NextResponse.json(
      { error: "Failed to load Cyberia timeline" },
      { status: 500 }
    );
  }
}
