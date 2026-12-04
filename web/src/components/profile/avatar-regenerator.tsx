"use client";

import * as React from "react";
import { Dices } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Window, WindowBar } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import type { AvatarStyle, UserMe } from "@/lib/types";

const STYLES: AvatarStyle[] = ["male", "female", "surprise"];

/** Swap your own picture for a funny one, in a style you pick. */
export function AvatarRegenerator({ onChange }: { onChange: (url: string | null) => void }) {
  const { t } = useI18n();
  const { user, refresh } = useAuth();
  const [style, setStyle] = React.useState<AvatarStyle>("surprise");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function apply(action: () => Promise<UserMe>) {
    setBusy(true);
    setError(null);
    try {
      const me = await action();
      onChange(me.avatar_url);
      await refresh(); // the header picture comes from the session user
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("avatar.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Window className="retro-shadow">
      <WindowBar title={t("avatar.bar")} />
      <div className="flex flex-col gap-3 p-4">
        <p className="text-sm text-[var(--text-muted)]">{t("avatar.intro")}</p>
        <div role="group" aria-label={t("avatar.styleLabel")} className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStyle(s)}
              aria-pressed={style === s}
              className={cn(
                "border px-3 py-1.5 font-mono text-xs transition-colors rounded-[var(--radius-button)]",
                style === s
                  ? "border-[var(--ring)] bg-[var(--surface-2)] font-bold"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]",
              )}
            >
              {t(`avatar.${s}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="sm"
            disabled={busy}
            onClick={() => apply(() => api.regenerateAvatar(style))}
          >
            <Dices className="h-4 w-4" aria-hidden /> {t("avatar.regenerate")}
          </Button>
          {user?.has_funny_avatar && (
            <Button variant="outline" size="sm" disabled={busy} onClick={() => apply(api.resetAvatar)}>
              {t("avatar.reset")}
            </Button>
          )}
        </div>
        {error && (
          <p role="alert" className="font-mono text-xs text-[var(--primary)]">
            {error}
          </p>
        )}
      </div>
    </Window>
  );
}
