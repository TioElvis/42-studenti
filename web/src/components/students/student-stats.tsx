"use client";

import * as React from "react";

import { Avatar } from "@/components/chrome/avatar";
import { SectionHeading } from "@/components/chrome/section-heading";
import { Window, WindowBar } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import type { StatName, StatRow, StudentStats } from "@/lib/types";
import { GROUPS, ICONS, formatStat, isStatName, needs42 } from "./stat-meta";
import { StatDetailDialog } from "./stat-detail-dialog";
import { StatPodium } from "./stat-podium";

/** The ranking named by `?tab=`, so it can be shared and survives "back". */
function initialStat(): StatName {
  if (typeof window === "undefined") return "followers";
  const tab = new URLSearchParams(window.location.search).get("tab");
  return isStatName(tab) ? tab : "followers";
}

const chip = (active: boolean) =>
  cn(
    "inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 font-mono text-xs transition-colors rounded-[var(--radius-button)]",
    active
      ? "border-[var(--ring)] bg-[var(--surface-2)]"
      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]",
  );

/** "Classifiche": podium, your own place, top 10 and a card per student. */
export function StudentStats() {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const [stat, setStat] = React.useState<StatName>(initialStat);
  const [selected, setSelected] = React.useState<StatRow | null>(null);
  const [data, setData] = React.useState<StudentStats | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    api
      .studentStats()
      .then((d) => active && setData(d))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  // The 42-based boards are empty until the first background snapshot is ready:
  // poll gently so they fill in without a reload.
  React.useEffect(() => {
    if (!data || data.intra_ready) return;
    const id = setTimeout(() => {
      api.studentStats().then(setData).catch(() => undefined);
    }, 8000);
    return () => clearTimeout(id);
  }, [data]);

  function select(next: StatName) {
    setStat(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  }

  const group = GROUPS.find((g) => (g.stats as readonly StatName[]).includes(stat)) ?? GROUPS[0];
  const rows: StatRow[] = data?.[stat] ?? [];
  const preparing = needs42(stat) && data !== null && !data.intra_ready;

  const mine = user ? data?.standings[user.login]?.[stat] : undefined;

  const updated =
    needs42(stat) && data?.intra_updated_at
      ? new Date(data.intra_updated_at).toLocaleTimeString(lang === "en" ? "en-GB" : "it-IT", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : null;

  const myPlace = (
    <div className="my-6 border border-[var(--ring)] bg-[var(--surface-2)] p-3 rounded-[var(--radius-inner)]">
      <div className="font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
        {t("stats.yourPlace")}
      </div>
      {mine ? (
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2 font-mono">
          <span>
            <span className="text-2xl font-bold">#{mine.rank}</span>{" "}
            <span className="text-xs text-[var(--text-muted)]">
              {t("stats.outOf", { n: data?.ranked[stat] ?? 0 })}
            </span>
          </span>
          <span className="text-sm font-bold tabular-nums">
            {formatStat(stat, mine.value, lang)}
          </span>
        </div>
      ) : (
        <div className="mt-1 text-sm">{t("stats.notRanked")}</div>
      )}
    </div>
  );

  return (
    <section>
      <SectionHeading label={t("stats.title")} desc={t("stats.desc")} />
      <Window className="retro-shadow">
        <WindowBar title={t("stats.bar")} />
        <div className="p-4">
          <div className="mb-3 flex gap-2" role="group" aria-label={t("stats.groupLabel")}>
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={group.id === g.id}
                onClick={() => group.id !== g.id && select(g.stats[0])}
                className={cn(
                  "flex-1 cursor-pointer border border-[var(--border)] px-3 py-1.5 font-mono text-sm transition-colors rounded-[var(--radius-button)]",
                  group.id === g.id
                    ? "bg-[var(--primary)] text-[var(--primary-fg)] retro-shadow-sm"
                    : "bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]",
                )}
              >
                {t(g.label)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("stats.title")}>
            {group.stats.map((id) => {
              const Icon = ICONS[id];
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={stat === id}
                  onClick={() => select(id)}
                  className={chip(stat === id)}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden /> {t(`stats.${id}`)}
                </button>
              );
            })}
          </div>

          <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
            {t(`stats.hint.${stat}`, { days: data?.cluster_days ?? 30 })}
          </p>

          <div className="mt-4" role="tabpanel">
            {failed ? (
              <p className="font-mono text-sm text-[var(--primary)]" role="alert">
                {t("stats.error")}
              </p>
            ) : data === null ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : preparing ? (
              <p className="font-mono text-sm text-[var(--text-muted)]">
                {t("stats.preparing")}
                <span className="cursor-blink">_</span>
              </p>
            ) : (
              <>
                {rows.length === 0 ? (
                  <>
                    <p className="font-mono text-sm text-[var(--text-muted)]">{t("stats.empty")}</p>
                    {myPlace}
                  </>
                ) : (
                  <>
                    <StatPodium stat={stat} rows={rows} me={user?.login} onSelect={setSelected} />
                    {myPlace}
                    <ol className="flex flex-col gap-1.5" start={4}>
                      {rows.slice(3).map((r, i) => (
                        <li key={r.login}>
                          <button
                            type="button"
                            onClick={() => setSelected(r)}
                            aria-label={`${i + 4}. ${t("stats.openStudent", { login: r.login })}, ${formatStat(stat, r.value, lang)}`}
                            className={cn(
                              "flex w-full cursor-pointer items-center gap-2.5 border bg-[var(--surface-sunken)] p-2 text-left transition-colors hover:bg-[var(--surface-2)] rounded-[var(--radius-inner)]",
                              r.login === user?.login
                                ? "border-[var(--primary)]"
                                : "border-[var(--border-subtle)]",
                            )}
                          >
                            <Avatar user={r} size={28} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold">
                                {r.display_name ?? r.login}
                              </span>
                              <span className="block truncate font-mono text-xs text-[var(--text-muted)]">
                                @{r.login}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-sm font-bold tabular-nums">
                              {formatStat(stat, r.value, lang)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </>
            )}
          </div>

          {updated && !preparing && (
            <p className="mt-3 font-mono text-[11px] text-[var(--text-muted)]">
              {t("stats.updated", { time: updated })}
            </p>
          )}
        </div>
      </Window>

      <StatDetailDialog
        student={selected}
        standings={data?.standings ?? {}}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}
