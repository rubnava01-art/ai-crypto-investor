"use client";

/** Banderas de origen del fundador y la cofundadora (orden de
 * Rubén 2026-12-18): SVG inline pequeños, sin dependencias.
 * Rubén: Ecuador + USA. Betsain: México + USA. */

type FlagProps = { label: string; className?: string };

function FlagShell({ label, className, children }: FlagProps & { children: React.ReactNode }) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex h-[14px] w-[21px] shrink-0 overflow-hidden rounded-[3px] ring-1 ring-white/30 ${className ?? ""}`}
    >
      <svg viewBox="0 0 24 16" width="21" height="14" aria-hidden="true" focusable="false" className="block h-full w-full">
        {children}
      </svg>
    </span>
  );
}

export function FlagEcuador({ label, className }: FlagProps) {
  return (
    <FlagShell label={label} className={className}>
      <rect width="24" height="8" fill="#FFD100" />
      <rect y="8" width="24" height="4" fill="#003DA5" />
      <rect y="12" width="24" height="4" fill="#DA291C" />
      <ellipse cx="12" cy="8" rx="2.4" ry="2.8" fill="#B8860B" />
      <ellipse cx="12" cy="8" rx="1.5" ry="1.9" fill="#7FB3D5" />
    </FlagShell>
  );
}

export function FlagMexico({ label, className }: FlagProps) {
  return (
    <FlagShell label={label} className={className}>
      <rect width="8" height="16" fill="#006847" />
      <rect x="8" width="8" height="16" fill="#FFFFFF" />
      <rect x="16" width="8" height="16" fill="#CE1126" />
      <circle cx="12" cy="8" r="2.2" fill="#8A6D3B" />
      <circle cx="12" cy="7.4" r="1.1" fill="#5B4636" />
    </FlagShell>
  );
}

export function FlagUsa({ label, className }: FlagProps) {
  return (
    <FlagShell label={label} className={className}>
      <rect width="24" height="16" fill="#FFFFFF" />
      {[0, 2, 4, 6].map((i) => (
        <rect key={i} y={i * 2.285} width="24" height="2.285" fill="#B22234" />
      ))}
      <rect width="10" height="8.6" fill="#3C3B6E" />
      {[1.8, 4.2, 6.6].map((y) =>
        [1.8, 4.4, 7].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.7" fill="#FFFFFF" />),
      )}
    </FlagShell>
  );
}

export function OriginFlags({
  origin,
  originLabel,
  usaLabel,
}: {
  origin: "ecuador" | "mexico";
  originLabel: string;
  usaLabel: string;
}) {
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      {origin === "ecuador" ? <FlagEcuador label={originLabel} /> : <FlagMexico label={originLabel} />}
      <FlagUsa label={usaLabel} />
    </span>
  );
}
