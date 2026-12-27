"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type AppHeaderProps = { title: string; items: { href: string; label: string }[] };

export function AppHeader({ title, items }: AppHeaderProps) {
  const pathname = usePathname();

  return (
    <header className="shrink-0 border-b bg-card">
      <div className="mx-auto flex w-full max-w-[70rem] flex-wrap items-stretch gap-x-2 px-3 sm:gap-x-5 sm:px-4 md:gap-x-8">
        <p className="self-center py-2 text-sm font-semibold text-primary sm:text-base">{title}</p>
        <nav aria-label="Main">
          <ul className="flex h-full flex-wrap gap-x-0.5 sm:gap-x-2">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={cn(
                    "-mb-px flex h-full min-h-[48px] items-center border-b-2 px-1.5 text-sm font-medium transition-colors sm:px-2 md:min-h-[52px]",
                    "focus-visible:-outline-offset-4",
                    pathname === item.href
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground forced-colors:border-[Canvas]",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
