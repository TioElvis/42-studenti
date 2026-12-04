import { Award, ClipboardCheck, Clock, Coins, Heart, MessageSquare, PenLine, Users } from "lucide-react";

import type { StatName } from "@/lib/types";

export const GROUPS = [
  { id: "community", label: "stats.groupCommunity", stats: ["followers", "daje", "posts", "comments"] },
  { id: "intra", label: "stats.group42", stats: ["level", "wallet", "correction", "cluster"] },
] as const satisfies readonly { id: string; label: string; stats: readonly StatName[] }[];

export const ICONS: Record<StatName, typeof Users> = {
  followers: Users,
  daje: Heart,
  posts: PenLine,
  comments: MessageSquare,
  level: Award,
  wallet: Coins,
  correction: ClipboardCheck,
  cluster: Clock,
};

export const ALL_STATS: StatName[] = GROUPS.flatMap((g) => [...g.stats]);

export function isStatName(value: string | null): value is StatName {
  return ALL_STATS.includes(value as StatName);
}

/** Rankings that come from the background 42 snapshot. */
export function needs42(stat: StatName): boolean {
  return (GROUPS[1].stats as readonly StatName[]).includes(stat);
}

/** 12345 → "12.345" (locale-aware); level → "4,26"; seconds → "86h 20m". */
export function formatStat(stat: StatName, value: number, lang: string): string {
  if (stat === "cluster") {
    const h = Math.floor(value / 3600);
    const m = Math.floor((value % 3600) / 60);
    return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
  }
  const digits = stat === "level" ? 2 : 0;
  const n = value.toLocaleString(lang === "en" ? "en-GB" : "it-IT", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return stat === "wallet" ? `${n} ₳` : n;
}
