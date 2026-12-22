import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CYBERIA CLUB // Open Plur Signal Portal",
  description:
    "Rule 01: You must stream it. Drop a 140-character signal & link into the Plur. Every 5 transmissions, Gemini rewrites the living Chronicle of Cyberia. CC0 / No IP.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Chakra+Petch:ital,wght@0,500;0,600;0,700;1,700&family=JetBrains+Mono:wght@400;500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-[#c8ff00] selection:text-[#080a0f]">
        {children}
      </body>
    </html>
  );
}
