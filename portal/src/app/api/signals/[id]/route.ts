import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDb } from "@/db";
import { signals } from "@/db/schema";
import { isValidAdmin } from "@/lib/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json({ error: "Invalid signal ID" }, { status: 400 });
    }

    const body = (await req.json()) as {
      isLive?: boolean;
      hidden?: boolean;
    };

    const updates: Partial<typeof signals.$inferInsert> = {};

    // Anyone can mark a stream offline; hiding/unhiding requires admin
    if (typeof body.hidden === "boolean") {
      if (!isValidAdmin(req)) {
        return NextResponse.json({ error: "Admin secret required" }, { status: 401 });
      }
      updates.hidden = body.hidden ? 1 : 0;
    }

    if (body.isLive === false) {
      updates.isLive = 0;
      updates.liveExpiresAt = null;
    } else if (body.isLive === true) {
      if (!isValidAdmin(req)) {
        return NextResponse.json({ error: "Admin secret required" }, { status: 401 });
      }
      updates.isLive = 1;
      updates.liveExpiresAt = Date.now() + 4 * 60 * 60 * 1000;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid updates" }, { status: 400 });
    }

    const [updated] = await db
      .update(signals)
      .set(updates)
      .where(eq(signals.id, numericId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Signal not found" }, { status: 404 });
    }

    return NextResponse.json({ signal: updated });
  } catch (err) {
    console.error("PATCH /api/signals/[id] failed:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
