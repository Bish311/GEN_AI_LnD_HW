import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = { title: "Study workspace" };

const navItems = [
  { href: "/study-plan", label: "Study plan" },
  { href: "/interview", label: "Interview prep" },
  { href: "/reviewer", label: "Project reviewer" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col md:flex-row">
        <AppSidebar title="Study workspace" items={navItems} />
        <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
      </body>
    </html>
  );
}
