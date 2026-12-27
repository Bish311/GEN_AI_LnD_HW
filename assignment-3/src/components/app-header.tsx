"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type AppHeaderProps = { title: string; items: { href: string; label: string }[] };

export function AppHeader({ title, items }: AppHeaderProps) {
  const pathname = usePathname();

  return (
    <header className="flex h-12 shrink-0 items-stretch gap-5 border-b px-4 md:h-13 md:gap-8">
      <p className="self-center font-semibold">{title}</p>
      <nav aria-label="Main">
        <ul className="flex h-full gap-2">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-full items-center border-b-2 px-2 text-sm font-medium transition-colors",
                  "focus-visible:-outline-offset-4",
                  pathname === item.href
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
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
