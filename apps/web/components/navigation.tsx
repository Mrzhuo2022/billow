"use client";

import clsx from "clsx";
import { BarChart3, Home, User, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";

import { useSettings } from "@/hooks/use-settings";
import { createTranslator, type TranslationKeys } from "@/i18n";

type NavigationTranslationKey = TranslationKeys<"navigation">;

const NAVIGATION_LINKS: Array<{
  href: string;
  key: NavigationTranslationKey;
  fallback: string;
  icon: LucideIcon;
}> = [
  { href: "/home", key: "homeLink", fallback: "Home", icon: Home },
  { href: "/analytics", key: "analyticsLink", fallback: "Analytics", icon: BarChart3 },
  { href: "/profile", key: "profileLink", fallback: "Profile", icon: User },
];

export function Navigation() {
  const pathname = usePathname();
  const language = useSettings((state) => state.language);
  const translate = useMemo(() => createTranslator(language), [language]);

  const links = useMemo(
    () =>
      NAVIGATION_LINKS.map((link) => ({
        href: link.href,
        label: translate("navigation", link.key, link.fallback),
        icon: link.icon,
      })),
    [translate],
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 shadow-[0_1px_12px_-6px_hsl(var(--primary)/0.15)] backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5 lg:px-6">
        <Link href="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-80">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/80 shadow-md shadow-primary/25">
            <span className="text-sm font-bold text-primary-foreground">B</span>
          </div>
          <span className="text-lg font-semibold tracking-tight">Billow</span>
        </Link>
        <nav className="flex items-center gap-0.5">
          {links.map((link) => {
            const isActive = pathname === link.href || pathname?.startsWith(`${link.href}/`);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={clsx(
                  "relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-primary/10 text-primary shadow-sm shadow-primary/5 after:absolute after:inset-x-3 after:-bottom-[calc(0.875rem+1px)] after:h-0.5 after:rounded-full after:bg-primary"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
