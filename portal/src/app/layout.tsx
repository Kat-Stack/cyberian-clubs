import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ACCRU · Cyberia Club",
  description:
    "Applied and Austin Cyberian Culture Research Unit. Create. Propagate. Observe. Open 140-character signal portal, living Gemini Chronicle, and scrubbable birth timeline. CC0 / No IP.",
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
          href="https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@75..150,700..900&family=JetBrains+Mono:wght@400;500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-[#a855f7] selection:text-white">
        {children}
      </body>
    </html>
  );
}
