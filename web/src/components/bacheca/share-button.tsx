"use client";

import * as React from "react";
import { Check, Share2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/providers/i18n-provider";

/** Shares the deep link `/?post=<id>` (native share sheet, else clipboard). */
export function ShareButton({ postId, size = "sm" }: { postId: number; size?: "sm" | "md" }) {
  const { t } = useI18n();
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    // Share the short host: drop a leading "www." (no-op on localhost).
    const { protocol, host } = window.location;
    const url = `${protocol}//${host.replace(/^www\./, "")}/?post=${postId}`;
    try {
      if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Share sheet dismissed or clipboard unavailable: nothing to do.
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={t("post.share")}
      className={cn(
        "inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] font-mono text-[var(--text)] retro-shadow-sm hover:bg-[var(--surface-2)] rounded-[var(--radius-pill)]",
        size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-sm",
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
      <span aria-live="polite">{copied ? t("post.shareCopied") : t("post.share")}</span>
    </button>
  );
}
