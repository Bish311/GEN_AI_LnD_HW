import type { Metadata } from "next";
import { Hanken_Grotesk, IBM_Plex_Mono, Literata } from "next/font/google";
import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import "./globals.css";

const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"] });

// Only for text the model wrote, so the typeface says who is speaking.
const literata = Literata({ variable: "--font-literata", subsets: ["latin"], style: ["normal", "italic"] });

// Only for code.
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = { title: "Study workspace" };

// Short labels, so the three fit beside the name on a phone.
const navItems = [
  { href: "/study-plan", label: "Study plan" },
  { href: "/interview", label: "Interview" },
  { href: "/reviewer", label: "Reviewer" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`dark ${hanken.variable} ${literata.variable} ${plexMono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <AppHeader title="Study workspace" items={navItems} />
        <main className="flex flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}
