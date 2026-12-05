/** Section header. Hidden on compact screens, where the top bar shows the title. */
export function SectionHeading({ label, desc }: { label: string; desc?: string }) {
  return (
    <div className="mb-6 compact:hidden">
      <h2 className="font-display text-2xl font-bold">{label}</h2>
      {desc ? <p className="mt-1 text-sm text-[var(--text-muted)]">{desc}</p> : null}
    </div>
  );
}
