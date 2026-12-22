import type { Metadata } from "next";
import TimelineClient from "@/components/TimelineClient";

export const metadata: Metadata = {
  title: "BIRTH TIMELINE // CYBERIA CLUB",
  description:
    "Public scrubbable timeline, word-level diffs, and complete modification ledger watching the birth of Cyberia unfold.",
};

export default function TimelinePage() {
  return <TimelineClient />;
}
