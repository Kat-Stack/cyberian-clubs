import { NextResponse } from "next/server";
import { runSynthesis } from "@/lib/gemini";
import { isValidAdmin } from "@/lib/validation";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!isValidAdmin(req)) {
    return NextResponse.json(
      { error: "Unauthorized: valid ADMIN_SECRET required" },
      { status: 401 }
    );
  }

  try {
    const chronicle = await runSynthesis({ force: true });
    return NextResponse.json({ chronicle }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Synthesis failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
