"use client";

import Link from "next/link";

import { Avatar } from "@/components/chrome/avatar";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useI18n } from "@/providers/i18n-provider";
import type { StatRow, StudentStats } from "@/lib/types";
import { ALL_STATS, ICONS, formatStat } from "./stat-meta";

/** One student's value and place in every ranking. */
export function StatDetailDialog({
  student,
  standings,
  onClose,
}: {
  student: StatRow | null;
  standings: StudentStats["standings"];
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const own = student ? (standings[student.login] ?? {}) : {};

  return (
    <Dialog open={student != null} onOpenChange={(open) => !open && onClose()}>
      {student && (
        <DialogContent
          title={student.display_name ?? student.login}
          barTitle={t("stats.detailBar")}
        >
          <div className="mb-4 flex items-center gap-3">
            <Avatar user={student} size={48} />
            <span className="font-mono text-sm text-[var(--text-muted)]">@{student.login}</span>
          </div>
          <dl className="grid grid-cols-2 gap-2">
            {ALL_STATS.map((stat) => {
              const Icon = ICONS[stat];
              const standing = own[stat];
              return (
                <div
                  key={stat}
                  className="border border-[var(--border-subtle)] bg-[var(--surface-sunken)] p-2 rounded-[var(--radius-inner)]"
                >
                  <dt className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                    <Icon className="h-3.5 w-3.5" aria-hidden /> {t(`stats.${stat}`)}
                  </dt>
                  <dd className="mt-1 flex items-baseline justify-between gap-2 font-mono">
                    <span className="text-sm font-bold tabular-nums">
                      {standing ? formatStat(stat, standing.value, lang) : "—"}
                    </span>
                    {standing && (
                      <span className="text-[11px] text-[var(--text-muted)]">#{standing.rank}</span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
          <Link
            href={`/u/${student.login}`}
            className="mt-4 inline-flex w-full justify-center border border-[var(--border)] bg-[var(--primary)] px-3 py-2 font-mono text-sm text-[var(--primary-fg)] retro-shadow-sm rounded-[var(--radius-button)]"
          >
            {t("stats.goProfile")}
          </Link>
        </DialogContent>
      )}
    </Dialog>
  );
}
