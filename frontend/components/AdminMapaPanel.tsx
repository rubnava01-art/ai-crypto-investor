"use client";

// Mapa del administrador (2026-12-20, orden de Rubén): de un vistazo,
// todo lo que el admin controla — las 38 herramientas integradas, los
// cursos (Diplomado + Academia), los usuarios/perfiles y las cuentas
// de prueba marcadas. Solo se muestra a sesiones admin; los conteos
// salen de las mismas APIs que usa el resto del panel.

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type CertificadoAdmin } from "../lib/api";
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
  // Certificados verificables (2026-12-21): registro con revocación.
  const [certificados, setCertificados] = useState<CertificadoAdmin[] | null>(null);
  const [revocando, setRevocando] = useState<string | null>(null);

  useEffect(() => {
    api
      .listCourses({})
      .then((rows) => {
        if (!isCancelled()) setCursos(rows.length);
      })
      .catch(() => undefined);
    api
      .listarCertificados()
      .then((rows) => {
        if (!isCancelled()) setCertificados(rows);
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

  const revocar = async (publicId: string) => {
    setRevocando(publicId);
    try {
      const actualizado = await api.revocarCertificado(publicId);
      setCertificados((prev) =>
        prev ? prev.map((c) => (c.public_id === publicId ? actualizado : c)) : prev,
      );
    } catch {
      // La lista conserva el estado anterior; el admin puede reintentar.
    } finally {
      setRevocando(null);
    }
  };

  const card =
    "fintech-card fintech-card-hover flex min-h-[44px] flex-col justify-between gap-1.5 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60";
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
      <div className="mt-5 border-t border-zinc-800 pt-4">
        <p className="text-sm font-semibold text-zinc-100">{t.dashboard.adminCertsTitulo}</p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">{t.dashboard.adminCertsDesc}</p>
        {certificados !== null && certificados.length === 0 && (
          <p className="mt-3 text-sm text-zinc-400">{t.dashboard.adminCertsVacio}</p>
        )}
        {certificados && certificados.length > 0 && (
          <ul className="mt-3 space-y-2">
            {certificados.map((c) => (
              <li
                key={c.public_id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-zinc-100">
                    {c.holder_name} · {c.course_title}
                  </span>
                  <span className="block font-mono text-xs tracking-wide text-zinc-400">
                    {c.public_id} · @{c.username}
                  </span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    c.status === "vigente"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {c.status === "vigente" ? t.dashboard.adminCertsVigente : t.dashboard.adminCertsRevocado}
                </span>
                <Link
                  href={c.verify_path}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
                >
                  {t.dashboard.adminCertsVerificar}
                </Link>
                {c.status === "vigente" && (
                  <button
                    type="button"
                    onClick={() => revocar(c.public_id)}
                    disabled={revocando === c.public_id}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-rose-800/70 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-950/40 disabled:opacity-50"
                  >
                    {t.dashboard.adminCertsRevocar}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
