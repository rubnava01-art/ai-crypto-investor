"use client";

// Accesos directos de Estudiar (2026-12-20): el Diplomado completo y
// el Mapa de calor quedaban enterrados (el Diplomado es la 5ª sección
// apilada y Herramientas no estaba en el menú logueado). Estas tres
// tarjetas van arriba de /estudiar para cualquier sesión con módulo
// estudiar; al administrador le dicen explícitamente que tiene
// acceso completo a todo.

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../lib/api";
import { HERRAMIENTAS } from "../lib/herramientas";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";

export function EstudiarDestacados() {
  const { t } = useLanguage();
  const isCancelled = useCancelled();
  const [esAdmin, setEsAdmin] = useState(false);

  useEffect(() => {
    api
      .getPerfil()
      .then((p) => {
        if (!isCancelled()) setEsAdmin(p.is_admin);
      })
      .catch(() => undefined);
  }, [isCancelled]);

  const card =
    "flex min-h-[44px] flex-col justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 transition-colors hover:border-emerald-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60";

  return (
    <section aria-label={t.estudiarGestos.destacadosTitulo} className="mb-6">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold text-zinc-200">
          {t.estudiarGestos.destacadosTitulo}
        </h2>
        {esAdmin && (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
            {t.estudiarGestos.adminAccesoTotal}
          </span>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/estudiar/diplomado" className={card}>
          <span className="text-sm font-semibold text-zinc-100">
            {t.diplomado.panelTitle}
          </span>
          <span className="text-xs font-semibold text-emerald-400">
            {t.estudiarGestos.verDiplomadoCompleto} →
          </span>
        </Link>
        <Link href="/herramientas/mapa-calor-publicitario" className={card}>
          <span className="text-sm font-semibold text-zinc-100">
            {t.herramientas.mapaCalorTitle}
          </span>
          <span className="text-xs font-semibold text-emerald-400">
            {t.herramientas.tryCta} →
          </span>
        </Link>
        <Link href="/herramientas" className={card}>
          <span className="text-sm font-semibold text-zinc-100">
            {t.nav.herramientas.label}
          </span>
          <span className="text-xs font-semibold text-emerald-400">
            {t.estudiarGestos.todasHerramientas.replace(
              "{n}",
              String(HERRAMIENTAS.length),
            )}{" "}
            →
          </span>
        </Link>
      </div>
    </section>
  );
}
