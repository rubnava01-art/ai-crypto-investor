"use client";

// Mapa del administrador (2026-12-20, orden de Rubén): de un vistazo,
// todo lo que el admin controla — las 34 herramientas integradas, los
// cursos (Diplomado + Academia), los usuarios/perfiles y las cuentas
// de prueba marcadas. Solo se muestra a sesiones admin; los conteos
// salen de las mismas APIs que usa el resto del panel.

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../lib/api";
import { HERRAMIENTAS } from "../lib/herramientas";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";
import { Panel } from "./Panel";

export function AdminMapaPanel() {
  const { t } = useLanguage();
  const isCancelled = useCancelled();
  const [cursos, setCursos] = useState<number | null>(null);
  const [cuentas, setCuentas] = useState<number | null>(null);
  const [pendientes, setPendientes] = useState<number | null>(null);

  useEffect(() => {
    api
      .listCourses({})
      .then((rows) => {
        if (!isCancelled()) setCursos(rows.length);
      })
      .catch(() => undefined);
    api
      .listUsers()
      .then((rows) => {
        if (isCancelled()) return;
        setCuentas(rows.length);
        setPendientes(rows.filter((u) => u.status === "pending").length);
      })
      .catch(() => undefined);
  }, [isCancelled]);

  const card =
    "flex min-h-[44px] flex-col justify-between gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 transition-colors hover:border-emerald-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60";
  const num = (n: number | null) => (n === null ? "…" : String(n));

  return (
    <Panel title={t.dashboard.adminMapaTitulo}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/herramientas" className={card}>
          <span className="text-sm font-semibold text-zinc-100">
            {t.dashboard.adminMapaHerramientas}
          </span>
          <span className="text-xs leading-relaxed text-zinc-400">
            {t.dashboard.adminMapaHerramientasDesc.replace(
              "{n}",
              String(HERRAMIENTAS.length),
            )}
          </span>
          <span className="text-xs font-semibold text-emerald-400">
            {t.dashboard.adminMapaVer} →
          </span>
        </Link>
        <Link href="/estudiar/diplomado" className={card}>
          <span className="text-sm font-semibold text-zinc-100">
            {t.dashboard.adminMapaCursos}
          </span>
          <span className="text-xs leading-relaxed text-zinc-400">
            {t.dashboard.adminMapaCursosDesc.replace("{n}", num(cursos))}
          </span>
          <span className="text-xs font-semibold text-emerald-400">
            {t.dashboard.adminMapaVer} →
          </span>
        </Link>
        <Link href="/usuarios" className={card}>
          <span className="text-sm font-semibold text-zinc-100">
            {t.dashboard.adminMapaUsuarios}
          </span>
          <span className="text-xs leading-relaxed text-zinc-400">
            {t.dashboard.adminMapaUsuariosDesc
              .replace("{n}", num(cuentas))
              .replace("{p}", num(pendientes))}
          </span>
          <span className="text-xs font-semibold text-emerald-400">
            {t.dashboard.adminMapaVer} →
          </span>
        </Link>
        <Link href="/usuarios?filtro=prueba" className={card}>
          <span className="text-sm font-semibold text-zinc-100">
            {t.dashboard.adminMapaPruebas}
          </span>
          <span className="text-xs leading-relaxed text-zinc-400">
            {t.dashboard.adminMapaPruebasDesc}
          </span>
          <span className="text-xs font-semibold text-emerald-400">
            {t.dashboard.adminMapaVer} →
          </span>
        </Link>
      </div>
    </Panel>
  );
}
