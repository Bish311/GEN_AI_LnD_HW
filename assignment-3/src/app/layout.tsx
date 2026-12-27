import type { Metadata } from "next";
import { Hanken_Grotesk, IBM_Plex_Mono, Literata } from "next/font/google";
import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import "./globals.css";

const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"] });

// Only for text the model wrote, so the typeface says who is speaking.
const literata = Literata({ variable: "--font-literata", subsets: ["latin"] });

// Only for code, so it is not fetched until something uses it.
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: "400", preload: false });

export const metadata: Metadata = { title: "Coding tutor" };

const navItems = [
  { href: "/chats", label: "Chats" },
  { href: "/history", label: "Saved history" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`dark ${hanken.variable} ${literata.variable} ${plexMono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col fit:h-dvh">
        <AppHeader title="Coding tutor" items={navItems} />
        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}
