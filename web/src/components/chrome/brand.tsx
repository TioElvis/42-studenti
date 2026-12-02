"use client";
import { useTheme } from "@/providers/theme-provider";
import { useI18n } from "@/providers/i18n-provider";
import { cn } from "@/lib/utils";

export function Brand() {
  const { theme } = useTheme();
  const { t } = useI18n();
  const hacker = theme === "hacker";
  const classicModern = theme === "classic-modern";
  const hackerModern = theme === "hacker-modern";
  const intra = theme === "42-intra";
  const green = hacker || hackerModern; // hacker family uses a green mark
  const badge = classicModern || hackerModern || intra; // modern rounded logo badge

  return (
    <div className="flex items-center gap-3.5">
      <div
        className={cn(
          "font-display font-bold leading-none",
          badge
            ? cn(
                "flex items-center justify-center border text-xl",
                intra ? "h-10 w-12 rounded-[2px]" : "h-12 w-12 rounded-[14px]",
              )
            : "text-3xl",
        )}
        style={{
          color: classicModern || intra
            ? "var(--primary-fg)"
            : green
              ? "var(--status-online)"
              : "var(--primary)",
          textShadow: green ? "var(--glow)" : "none",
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
          boxShadow: classicModern
            ? "0 6px 16px rgba(155, 41, 40, 0.25)"
            : hackerModern
              ? "0 0 24px rgba(0, 255, 136, 0.15)"
              : undefined,
        }}
      >
        42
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
