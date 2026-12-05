"use client";

import Link from "next/link";
import { ChevronRight, LogOut } from "lucide-react";

import { MENU_LINKS } from "./menu-links";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";

const ROW = "flex w-full items-center gap-3 px-4 py-3.5 font-mono text-sm";

export function MenuView() {
  const { logout } = useAuth();
  const { t } = useI18n();

  // `data-fill` makes the frame stretch this page: links on top, logout at the bottom.
  return (
    <section data-fill className="flex flex-1 flex-col justify-between gap-4">
      <nav
        aria-label={t("nav.menu")}
        className="window retro-shadow divide-y divide-[var(--border-subtle)] overflow-hidden"
      >
        {MENU_LINKS.map(({ href, key, Icon }) => (
          <Link key={href} href={href} className={`${ROW} hover:bg-[var(--surface-2)]`}>
            <Icon className="h-5 w-5 shrink-0" aria-hidden />
            <span className="flex-1">{t(key)}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden />
          </Link>
        ))}
      </nav>

      <button
        type="button"
        onClick={() => void logout()}
        className={`window retro-shadow ${ROW} text-[var(--primary)]`}
      >
        <LogOut className="h-5 w-5 shrink-0" aria-hidden />
        {t("userMenu.logout")}
      </button>
    </section>
  );
}
