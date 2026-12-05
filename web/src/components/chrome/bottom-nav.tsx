"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, House, Menu, Users } from "lucide-react";

import { Avatar } from "./avatar";
import { MENU_LINKS } from "./menu-links";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";

const TABS = [
  { href: "/", key: "nav.bacheca", Icon: House },
  { href: "/eventi", key: "nav.eventi", Icon: CalendarDays },
  { href: "/studenti", key: "nav.studenti", Icon: Users },
  { href: "/menu", key: "nav.menu", Icon: Menu },
] as const;

function itemClass(active: boolean) {
  return cn(
    "flex h-12 flex-1 items-center justify-center rounded-full transition-colors",
    active ? "bg-[var(--surface-2)] text-[var(--primary)]" : "text-[var(--text-muted)]",
  );
}

/** Floating pill navigation of the compact layout: icon tabs plus the student's
 * avatar (profile). Everything else lives on the Menu page. */
export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useI18n();
  if (!user) return null;

  const profile = `/u/${user.login}`;
  const inMenu = pathname === "/menu" || MENU_LINKS.some((item) => item.href === pathname);

  return (
    <nav
      aria-label={t("nav.section")}
      className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 mx-auto flex max-w-md items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1.5 retro-shadow-lg desktop:hidden"
    >
      {TABS.map(({ href, key, Icon }) => {
        const active = href === "/menu" ? inMenu : pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-label={t(key)}
            aria-current={active ? "page" : undefined}
            className={itemClass(active)}
          >
            <Icon className="h-6 w-6" strokeWidth={active ? 2.5 : 2} aria-hidden />
          </Link>
        );
      })}
      <Link
        href={profile}
        aria-label={t("nav.profile")}
        aria-current={pathname === profile ? "page" : undefined}
        className={itemClass(pathname === profile)}
      >
        <span
          className={cn(
            "flex rounded-[var(--radius-avatar)]",
            pathname === profile && "ring-2 ring-[var(--primary)]",
          )}
        >
          <Avatar user={user} size={28} />
        </span>
      </Link>
    </nav>
  );
}
