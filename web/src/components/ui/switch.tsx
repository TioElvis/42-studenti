"use client";

import { cn } from "@/lib/utils";

/** Visual on/off track + knob. Decorative: put it inside an element that
 * carries `role="switch"` (see `Switch`) or a labelled button. */
export function SwitchTrack({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center border border-[var(--border)] transition-colors rounded-[var(--radius-pill)]",
        checked ? "bg-[var(--primary)]" : "bg-[var(--surface-sunken)]",
      )}
    >
      <span
        className={cn(
          "block h-3.5 w-3.5 border border-[var(--border)] bg-[var(--surface)] transition-transform rounded-[var(--radius-pill)]",
          checked ? "translate-x-4" : "translate-x-0.5",
        )}
      />
    </span>
  );
}

/** Standalone accessible on/off switch. */
export function Switch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex shrink-0 items-center disabled:cursor-not-allowed disabled:opacity-60"
    >
      <SwitchTrack checked={checked} />
    </button>
  );
}
