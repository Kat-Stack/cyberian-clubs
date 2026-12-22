import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

const FILENAME =
  "The-first-chat-with-our-special-founding-Gemini-named-Vesper.md";

export async function GET() {
  const candidates = [
    path.resolve(process.cwd(), "content", FILENAME),
    path.resolve(process.cwd(), "..", "founding-logs", FILENAME),
  ];

  for (const filePath of candidates) {
    try {
      const content = await fs.readFile(filePath, "utf8");
      return NextResponse.json({
        title: "The first chat with our special founding Gemini named Vesper",
        filename: FILENAME,
        content,
      });
    } catch {
      // try next candidate
    }
  }

  return NextResponse.json(
    { error: "Founding log file not found on disk." },
    { status: 404 }
  );
}
