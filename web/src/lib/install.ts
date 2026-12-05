/** Installing the portal as an app (PWA) on this device. */

import * as React from "react";

/** Chromium's install event (not part of the DOM typings). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

// Listen as soon as the module loads: the browser fires this only once, early.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    emit();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Already running as an installed app. */
export function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone and iPad (iPadOS presents itself as a Mac with a touch screen). */
export function isIos(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1)
  );
}

export function isMobile(): boolean {
  return isIos() || /Android|Mobi/.test(navigator.userAgent);
}

/** Open the browser's own install popup. Call it from a click. Resolves to
 * `null` when the browser offers none, so the manual steps must be shown. */
async function promptInstall(): Promise<"accepted" | "dismissed" | null> {
  const event = deferred;
  if (!event) return null;
  deferred = null; // an event can only be used once
  emit();
  await event.prompt();
  return (await event.userChoice).outcome;
}

export function useInstall() {
  const canPrompt = React.useSyncExternalStore(subscribe, () => deferred !== null, () => false);
  const justInstalled = React.useSyncExternalStore(subscribe, () => installed, () => false);
  return { canPrompt, justInstalled, promptInstall };
}
