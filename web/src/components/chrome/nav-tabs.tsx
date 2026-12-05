"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";

const TABS = [
  { href: "/", key: "nav.bacheca" },
  { href: "/eventi", key: "nav.eventi" },
  { href: "/studenti", key: "nav.studenti" },
  { href: "/classifiche", key: "nav.classifiche" },
  { href: "/club", key: "nav.club" },
  { href: "/staff", key: "nav.staff" },
  { href: "/materiale", key: "nav.materiale" },
  { href: "/archivio", key: "nav.archivio" },
] as const;

/** The retro tab row of the desktop layout (wraps rather than overflowing). */
export function NavTabs() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav className="flex flex-wrap items-center gap-1" aria-label={t("nav.section")}>
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border px-3.5 py-1.5 font-mono text-sm transition-colors rounded-[var(--radius-button)]",
              active
                ? "border-[var(--border)] bg-[var(--primary)] text-[var(--primary-fg)] retro-shadow-sm"
                : "border-transparent text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]",
            )}
          >
            {t(tab.key)}
          </Link>
        );
      })}
    </nav>
  );
}
