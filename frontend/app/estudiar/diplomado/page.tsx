"use client";

// Diplomado de IA en página completa (2026-12-20): antes solo vivía
// como 5ª sección apilada de /estudiar y el administrador no lo
// encontraba. Esta ruta abre el panel completo directo (mismo
// componente, mismo progreso local); el acceso lo decide ModuleShell
// con el módulo estudiar, y el panel marca la vista de
// administrador cuando la sesión es admin.

import Link from "next/link";
import { DiplomadoPanel } from "../../../components/DiplomadoPanel";
import { ModuleShell } from "../../../components/ModuleShell";
import { useLanguage } from "../../../lib/i18n";

export default function DiplomadoPage() {
  const { t } = useLanguage();
  return (
    <ModuleShell moduleTitle={t.diplomado.panelTitle} subtitle={t.academy.pageSubtitle}>
      <p className="mb-4">
        <Link
          href="/estudiar"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          ← {t.estudiarGestos.backToEstudiar}
        </Link>
      </p>
      <div className="premium-scope premium-diplomado" data-canva-slot="diplomado-banner">
        <DiplomadoPanel paginaCompleta />
      </div>
    </ModuleShell>
  );
}
