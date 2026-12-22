import type { Metadata } from "next";
import PortalClient from "@/components/PortalClient";

export const metadata: Metadata = {
  title: "Signal Portal · Cyberia Club",
  description:
    "Drop a 140-character signal and link into Cyberia. Every 5 uploads, Gemini rewrites the living Chronicle. CC0 / No IP.",
};

export default function SignalPortalPage() {
  return <PortalClient />;
}
