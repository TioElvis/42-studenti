"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Sheet from "@radix-ui/react-dialog";
import { CalendarDays, House, LogOut, Menu, Users } from "lucide-react";

import { Avatar } from "./avatar";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";

const TABS = [
  { href: "/", key: "nav.bacheca", Icon: House },
  { href: "/eventi", key: "nav.eventi", Icon: CalendarDays },
  { href: "/studenti", key: "nav.studenti", Icon: Users },
] as const;

const MORE = [
  { href: "/classifiche", key: "nav.classifiche" },
  { href: "/materiale", key: "nav.materiale" },
  { href: "/archivio", key: "nav.archivio" },
  { href: "/club", key: "nav.club" },
  { href: "/staff", key: "nav.staff" },
] as const;

function itemClass(active: boolean) {
  return cn(
    "flex h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 border-t-2 px-1 font-mono text-[10px]",
    active
      ? "border-[var(--primary)] font-bold text-[var(--primary)]"
      : "border-transparent text-[var(--text-muted)]",
  );
}

/** Bottom navigation of the installed app on phones and small tablets (shown
 * through the `app:` CSS variant). Sections that don't fit are under "More". */
export function BottomNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { t } = useI18n();
  if (!user) return null;

  const profile = `/u/${user.login}`;
  const inMore = MORE.some((item) => item.href === pathname);

  return (
    <nav
      aria-label={t("nav.section")}
      className="fixed inset-x-0 bottom-0 z-40 hidden border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] app:block"
    >
      <div className="mx-auto grid max-w-md grid-cols-5">
        {TABS.map(({ href, key, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={itemClass(pathname === href)}
          >
            <Icon className="h-5 w-5" aria-hidden />
            <span className="max-w-full truncate">{t(key)}</span>
          </Link>
        ))}
        <Link
          href={profile}
          aria-current={pathname === profile ? "page" : undefined}
          className={itemClass(pathname === profile)}
        >
          <Avatar user={user} size={20} />
          <span className="max-w-full truncate">{t("nav.profile")}</span>
        </Link>

        <Sheet.Root>
          <Sheet.Trigger className={itemClass(inMore)}>
            <Menu className="h-5 w-5" aria-hidden />
            <span className="max-w-full truncate">{t("nav.more")}</span>
          </Sheet.Trigger>
          <Sheet.Portal>
            <Sheet.Overlay className="fixed inset-0 z-[70] bg-black/55" />
            <Sheet.Content
              aria-describedby={undefined}
              className="window fixed inset-x-0 bottom-0 z-[80] mx-auto flex max-h-[85dvh] max-w-md flex-col gap-1 overflow-y-auto p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] focus:outline-none"
            >
              <Sheet.Title className="px-3 py-1 font-display text-sm font-bold">
                {t("nav.more")}
              </Sheet.Title>
              {MORE.map((item) => (
                <Sheet.Close asChild key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className={cn(
                      "px-3 py-3 font-mono text-sm rounded-[var(--radius-button)]",
                      pathname === item.href
                        ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                        : "text-[var(--text)]",
                    )}
                  >
                    {t(item.key)}
                  </Link>
                </Sheet.Close>
              ))}
              <button
                type="button"
                onClick={() => void logout()}
                className="flex cursor-pointer items-center gap-2 border-t border-[var(--border)] px-3 py-3 font-mono text-sm text-[var(--primary)]"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                {t("userMenu.logout")}
              </button>
            </Sheet.Content>
          </Sheet.Portal>
        </Sheet.Root>
      </div>
    </nav>
  );
}
