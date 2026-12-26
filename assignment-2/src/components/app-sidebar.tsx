"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type AppSidebarProps = { title: string; items: { href: string; label: string }[] };

export function AppSidebar({ title, items }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <header className="border-b bg-card md:w-60 md:shrink-0 md:border-r md:border-b-0">
      <p className="px-5 pt-3 font-semibold md:pt-6">{title}</p>
      <nav aria-label="Main">
        <ul className="flex flex-wrap gap-1 p-2 md:flex-col">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-2.5 text-sm font-medium",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  pathname === item.href ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
