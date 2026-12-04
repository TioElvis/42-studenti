"use client";

import { Avatar } from "@/components/chrome/avatar";
import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";
import type { StatName, StatRow } from "@/lib/types";
import { formatStat } from "./stat-meta";

const PLACES = [
  { medal: "🥇", order: "order-2", step: "h-14", size: 64 },
  { medal: "🥈", order: "order-1", step: "h-9", size: 48 },
  { medal: "🥉", order: "order-3", step: "h-6", size: 48 },
] as const;

/** The top three, first in the middle on the tallest step. */
export function StatPodium({
  stat,
  rows,
  me,
  onSelect,
}: {
  stat: StatName;
  rows: StatRow[];
  me: string | undefined;
  onSelect: (row: StatRow) => void;
}) {
  const { t, lang } = useI18n();
  return (
    <ol className="my-6 grid grid-cols-3 items-end gap-2">
      {rows.slice(0, 3).map((r, i) => {
        const place = PLACES[i]!;
        return (
          <li key={r.login} className={cn("min-w-0", place.order)}>
            <button
              type="button"
              onClick={() => onSelect(r)}
              aria-label={`${i + 1}. ${t("stats.openStudent", { login: r.login })}, ${formatStat(stat, r.value, lang)}`}
              className="hover-lift flex w-full cursor-pointer flex-col items-center gap-1"
            >
              <Avatar user={r} size={place.size} />
              <span
                className={cn(
                  "w-full truncate text-center font-mono text-xs",
                  r.login === me && "font-bold text-[var(--primary)]",
                )}
              >
                @{r.login}
              </span>
              <span className="font-mono text-sm font-bold tabular-nums">
                {formatStat(stat, r.value, lang)}
              </span>
              <span
                className={cn(
                  "flex w-full items-center justify-center border border-[var(--border)] bg-[var(--surface-2)] text-xl rounded-t-[var(--radius-inner)]",
                  place.step,
                )}
                aria-hidden
              >
                {place.medal}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
