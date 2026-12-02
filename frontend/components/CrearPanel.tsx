// Crear — shell (2026-11-17): CopyGenerator y TrendsPanel viven ahora en
// components/crear/ para reutilizarlos en el Content Engine; este archivo
// solo conserva el flujo 1-2-3 y el montaje, sin cambio de comportamiento.
"use client";

import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { useMeProfile } from "../lib/useMeProfile";
import { ApiErrorBanner } from "./ui";
import { LogoGenerator } from "./LogoGenerator";
import { ShirtMockupGenerator } from "./ShirtMockupGenerator";
import { CopyGenerator } from "./crear/CopyGenerator";
import { TrendsPanel } from "./crear/TrendsPanel";

export function CrearPanel() {
  const { t } = useLanguage();
  // F19 (2026-12-02): perfil tri-estado — mientras /me resuelve, las
  // zonas de admin muestran skeleton (no "solo lectura"); si /me falla,
  // banner con reintento en vez de asumir que no es admin.
  const { state: meState, error: meError, isAdmin, retry: retryMe } = useMeProfile();
  // Flujo 1-2-3 clicable (2026-11-17): los pasos 1 y 2 son anclas a su
  // generador en esta página; el paso 3 enlaza al módulo CRM. El orden
  // de montaje sigue la numeración: Tendencias arriba, Copies después.
  const flowSteps = [
    { n: "1", label: t.crear.trendsTitle, href: "#crear-tendencias", external: false },
    { n: "2", label: t.crear.copyTitle, href: "#crear-copies", external: false },
    { n: "3", label: t.nav.crm.label, href: "/crm", external: true },
  ];

  return (
    <div className="space-y-4">
      {meState === "error" && (
        <ApiErrorBanner error={meError} t={t} onRetry={retryMe} />
      )}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          {t.crear.flowLabel}
        </p>
        <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {flowSteps.map((s) => (
            <li key={s.n}>
              {s.external ? (
                <Link href={s.href} className="fintech-card flex items-center gap-3 px-3.5 py-3 transition-colors hover:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
                  <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">{s.n}</span>
                  <span className="text-sm font-semibold text-zinc-100">{s.label}</span>
                  <span aria-hidden="true" className="ml-auto text-zinc-400">→</span>
                </Link>
              ) : (
                <a href={s.href} className="fintech-card flex items-center gap-3 px-3.5 py-3 transition-colors hover:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
                  <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">{s.n}</span>
                  <span className="text-sm font-semibold text-zinc-100">{s.label}</span>
                  <span aria-hidden="true" className="ml-auto text-zinc-400">↓</span>
                </a>
              )}
            </li>
          ))}
        </ol>
      </div>
      <section id="crear-tendencias" className="scroll-mt-4">
        <TrendsPanel isAdmin={isAdmin} profileLoading={meState === "loading"} />
      </section>
      <section id="crear-copies" className="scroll-mt-4">
        <CopyGenerator isAdmin={isAdmin} profileLoading={meState === "loading"} />
      </section>
      <LogoGenerator />
      <ShirtMockupGenerator />
    </div>
  );
}
