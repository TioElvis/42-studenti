"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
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

export function NavTabs() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useI18n();
  // The profile entry is mobile only: from `sm` up the user menu links to it.
  const items = [
    ...TABS.map((tab) => ({ href: tab.href as string, label: t(tab.key) })),
    ...(user ? [{ href: `/u/${user.login}`, label: t("nav.profile") }] : []),
  ];
  const current = items.find((item) => item.href === pathname);

  return (
    <>
      {/* Mobile: a themed menu to switch section — avoids horizontal overflow. */}
      <div className="sm:hidden">
        <Menu.Root>
          <Menu.Trigger
            aria-label={`${t("nav.section")}: ${current?.label ?? ""}`}
            className="group flex w-full cursor-pointer items-center justify-between gap-2 border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-sm text-[var(--text)] retro-shadow-sm rounded-[var(--radius-input)] focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span className="truncate">{current?.label ?? t("nav.section")}</span>
            <ChevronDown
              className="h-4 w-4 shrink-0 transition-transform group-data-[state=open]:rotate-180"
              aria-hidden
            />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content
              sideOffset={6}
              className="z-[60] flex max-h-[var(--radix-dropdown-menu-content-available-height)] w-[var(--radix-dropdown-menu-trigger-width)] flex-col gap-1 overflow-y-auto border border-[var(--border)] bg-[var(--surface)] p-1.5 retro-shadow-lg rounded-[var(--radius-inner)]"
            >
              {items.map((item, index) => {
                const active = pathname === item.href;
                return (
                  <Fragment key={item.href}>
                    {index > 0 && <Menu.Separator className="h-px shrink-0 bg-[var(--border)]" />}
                    <Menu.Item asChild>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2 px-3 py-2 font-mono text-sm outline-none rounded-[var(--radius-button)]",
                          active
                            ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                            : "text-[var(--text)] data-[highlighted]:bg-[var(--surface-2)]",
                        )}
                      >
                        {item.label}
                        {active && <Check className="h-4 w-4 shrink-0" aria-hidden />}
                      </Link>
                    </Menu.Item>
                  </Fragment>
                );
              })}
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      </div>

      {/* sm and up: the retro tab row (wraps rather than overflowing). */}
      <nav className="hidden flex-wrap items-center gap-1 sm:flex" aria-label="Sezioni">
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
    </>
  );
}
