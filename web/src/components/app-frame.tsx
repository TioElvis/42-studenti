"use client";

import * as React from "react";
import Link from "next/link";
import { Settings2 } from "lucide-react";

import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { BootScreen } from "@/components/chrome/boot-screen";
import { WakeScreen } from "@/components/chrome/wake-screen";
import { LoginGate } from "@/components/login-gate";
import { TopRibbon } from "@/components/chrome/top-ribbon";
import { Brand } from "@/components/chrome/brand";
import { NavTabs } from "@/components/chrome/nav-tabs";
import { BottomNav } from "@/components/chrome/bottom-nav";
import { PageTitle } from "@/components/chrome/page-title";
import { ScrollToTop } from "@/components/chrome/scroll-to-top";
import { SettingsModal } from "@/components/chrome/settings-modal";
import { UserMenu } from "@/components/chrome/user-menu";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { PushPrompt } from "@/components/notifications/push-prompt";
import { InstallPrompt } from "@/components/install/install-prompt";

/**
 * The authentication gate. Unauthenticated visitors only ever see <LoginGate>;
 * the protected sections (children) render only for a logged-in 42 student.
 */
export function AppFrame({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const { t } = useI18n();
  // One popup at a time: notifications wait for the install invitation.
  const [installDone, setInstallDone] = React.useState(false);
  const finishInstall = React.useCallback(() => setInstallDone(true), []);

  if (status === "loading") {
    return <BootScreen />;
  }

  // The API is asleep / unreachable: a dedicated page until it answers.
  if (status === "waking") {
    return <WakeScreen />;
  }

  if (status === "anonymous") {
    return (
      <React.Suspense fallback={<BootScreen />}>
        <LoginGate />
      </React.Suspense>
    );
  }

  return (
    <div className="flex min-h-screen flex-col compact:min-h-dvh compact:pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      <ScrollToTop />
      <div className="compact:hidden">
        <TopRibbon />
      </div>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-6 compact:sticky compact:top-0 compact:z-40 compact:bg-[var(--bg)] compact:pb-2 compact:pt-[calc(env(safe-area-inset-top)+0.5rem)]">
        <Link href="/" aria-label={t("brand.home")} className="compact:hidden">
          <Brand />
        </Link>
        <PageTitle />
        <div className="flex shrink-0 items-center gap-2">
          <NotificationBell />
          <Button asChild variant="outline" size="icon" className="desktop:hidden">
            <Link href="/impostazioni" aria-label={t("settings.trigger")}>
              <Settings2 className="h-4 w-4" />
            </Link>
          </Button>
          <div className="flex items-center gap-2 compact:hidden">
            <SettingsModal compact />
            <UserMenu />
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-5xl px-4 py-3 compact:hidden">
        <NavTabs />
      </div>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-8 pt-2 desktop:pb-20 compact:has-[>[data-fill]]:flex compact:has-[>[data-fill]]:flex-col compact:has-[>[data-fill]]:pb-0">{children}</main>
      <footer className="mt-auto border-t border-[var(--border)] bg-[var(--surface)] py-5 compact:hidden">
        <div className="mx-auto max-w-5xl px-4 text-center font-mono text-[11px] text-[var(--text-muted)]">
          {t("footer")}
        </div>
      </footer>
      <BottomNav />
      <InstallPrompt onDone={finishInstall} />
      {installDone && <PushPrompt />}
    </div>
  );
}
