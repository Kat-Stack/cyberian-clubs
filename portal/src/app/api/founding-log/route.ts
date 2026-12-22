import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const filePath = path.resolve(
      process.cwd(),
      "..",
      "founding-logs",
      "The-first-chat-with-our-special-founding-Gemini-named-Vesper.md"
    );
    const content = await fs.readFile(filePath, "utf8");
    return NextResponse.json({
      title: "The first chat with our special founding Gemini named Vesper",
      filename: "The-first-chat-with-our-special-founding-Gemini-named-Vesper.md",
      content,
    });
  } catch {
    return NextResponse.json(
      { error: "Founding log file not found on disk." },
      { status: 404 }
    );
  }
}
