"use client";
import { LogoMark } from "@/components/chrome/logo-mark";
import { useTheme } from "@/providers/theme-provider";
import { useI18n } from "@/providers/i18n-provider";
import { cn } from "@/lib/utils";

export function Brand() {
  const { theme } = useTheme();
  const { t } = useI18n();
  const hacker = theme === "hacker";
  const classicModern = theme === "classic-modern";
  const hackerModern = theme === "hacker-modern";
  const intraFlat = theme === "42-intra";
  const intraModern = theme === "42-intra-modern";
  const intra = intraFlat || intraModern;
  const green = hacker || hackerModern; // hacker family uses a green mark
  const badge = classicModern || hackerModern || intra; // modern rounded logo badge

  return (
    <div className="flex items-center gap-3.5">
      <div
        className={cn(
          badge &&
            cn(
              "flex items-center justify-center border",
              intraFlat ? "h-10 w-12 rounded-[2px]" : "h-12 w-12 rounded-[14px]",
            ),
        )}
        style={{
          color: classicModern || intra
            ? "var(--primary-fg)"
            : green
              ? "var(--status-online)"
              : "var(--primary)",
          filter: hacker ? "drop-shadow(var(--glow))" : undefined,
          background: intra
            ? "var(--ribbon-bg)"
            : classicModern
            ? "var(--primary)"
            : hackerModern
              ? "rgba(0, 255, 136, 0.1)"
              : "transparent",
          borderColor: classicModern || intra
            ? "transparent"
            : hackerModern
              ? "rgba(0, 255, 136, 0.4)"
              : "var(--border)",
          boxShadow: intraModern
            ? "0 4px 12px rgba(78, 85, 102, 0.25)"
            : classicModern
            ? "0 6px 16px rgba(155, 41, 40, 0.25)"
            : hackerModern
              ? "0 0 24px rgba(0, 255, 136, 0.15)"
              : undefined,
        }}
      >
        <LogoMark />
      </div>
      <div>
        <span className="font-[family-name:var(--font-ui)] text-sm font-bold tracking-wide">
          STUDENTI
        </span>
        <div className="font-mono text-xs text-[var(--text-muted)]">{t("brand.subtitle")}</div>
      </div>
    </div>
  );
}
