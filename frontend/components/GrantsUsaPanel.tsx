"use client";

// Grants USA sin humo (2026-12-20): buscador/filtro, fichas
// verificadas con estado por fecha, calendario de cierres, escudo
// anti-estafa y PDF tras registro. Datos y reglas: lib/grantsUsa.ts.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { getToken, isGuest } from "../lib/api/client";
import { downloadGrantsUsaPdf } from "../lib/api/grantsUsa";
import {
  GRANTS,
  calendarioCierres,
  diasParaCierre,
  estadoGrant,
  type GrantEstado,
  type GrantTipo,
  type GrantUbicacion,
} from "../lib/grantsUsa";
import { inputClass } from "./herramientasUi";

const ESTADO_CLASE: Record<GrantEstado, string> = {
  abierto: "border-emerald-500/40 text-emerald-300",
  cierraPronto: "border-amber-500/50 text-amber-300",
  entreRondas: "border-sky-500/40 text-sky-300",
  cerrado: "border-zinc-700 text-slate-400",
  vigilar: "border-violet-500/40 text-violet-300",
};

export function GrantsUsaPanel() {
  const { t, lang } = useLanguage();
  const g = t.grantsUsa;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [ubicacion, setUbicacion] = useState<"todas" | GrantUbicacion>("todas");
  const [tipo, setTipo] = useState<"todos" | GrantTipo>("todos");
  const [soloAbiertos, setSoloAbiertos] = useState(false);
  const [local, setLocal] = useState(false);
  const [empleados, setEmpleados] = useState(false);
  const [exporta, setExporta] = useState(false);
  const [innovacion, setInnovacion] = useState(false);
  const [mujeres, setMujeres] = useState(false);
  const [conSesion, setConSesion] = useState<boolean | null>(null);
  const [descargando, setDescargando] = useState(false);
  const [errorPdf, setErrorPdf] = useState(false);

  useEffect(() => {
    setConSesion(Boolean(getToken()) && !isGuest());
  }, []);

  const hoy = useMemo(() => new Date(), []);
  const fechaVerificado = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
    new Date("2026-12-20T12:00:00"),
  );

  const visibles = useMemo(
    () =>
      GRANTS.filter((grant) => {
        if (ubicacion !== "todas" && grant.ubicacion !== ubicacion) return false;
        if (tipo !== "todos" && grant.tipo !== tipo) return false;
        const estado = estadoGrant(grant, hoy);
        if (soloAbiertos && estado !== "abierto" && estado !== "cierraPronto") return false;
        if (local && !grant.requiereLocal && grant.ubicacion !== "ontario") {
          // Con local, los programas de local y los generales siguen visibles;
          // sin local se ocultan los que exigen local (filtro inverso abajo).
        }
        if (!local && grant.requiereLocal) return false;
        if (!empleados && grant.requiereEmpleados) return false;
        if (!exporta && grant.requiereExportar) return false;
        if (!innovacion && grant.requiereInnovacion) return false;
        if (!mujeres && grant.requierePropiedadMujeres) return false;
        return true;
      }),
    [ubicacion, tipo, soloAbiertos, local, empleados, exporta, innovacion, mujeres, hoy],
  );

  const calendario = useMemo(() => calendarioCierres(hoy), [hoy]);

  const descargar = async () => {
    setDescargando(true);
    setErrorPdf(false);
    try {
      await downloadGrantsUsaPdf();
    } catch {
      setErrorPdf(true);
    } finally {
      setDescargando(false);
    }
  };

  const estadoTexto = (estado: GrantEstado) =>
    estado === "abierto"
      ? g.estadoAbierto
      : estado === "cierraPronto"
        ? g.estadoCierraPronto
        : estado === "entreRondas"
          ? g.estadoEntreRondas
          : estado === "cerrado"
            ? g.estadoCerrado
            : g.estadoVigilar;

  const tipoTexto = (t2: GrantTipo) =>
    t2 === "grant"
      ? g.tipoGrant
      : t2 === "reembolso"
        ? g.tipoReembolso
        : t2 === "creditoFiscal"
          ? g.tipoCreditoFiscal
          : t2 === "prestamoPerdonable"
            ? g.tipoPrestamoPerdonable
            : g.tipoDirectorio;

  const fmtFecha = (iso: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(`${iso}T12:00:00`));

  const check = (label: string, value: boolean, set: (v: boolean) => void) => (
    <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/40 px-3 text-sm text-slate-200">
      <input type="checkbox" className="h-6 w-6 shrink-0 accent-amber-400" checked={value} onChange={(ev) => set(ev.target.checked)} />
      {label}
    </label>
  );

  return (
    <div className="space-y-8">
      <p className="rounded-lg border border-amber-500/30 border-l-4 border-l-amber-400 bg-amber-500/10 p-3.5 text-[13px] leading-relaxed text-amber-200">
        {g.verificadoLabel.replace("{fecha}", fechaVerificado)} {g.descargo}
      </p>

      <section aria-label={g.filtroTitle} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
        <h2 className="fintech-h2 text-lg sm:text-xl">{g.filtroTitle}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-slate-200">{g.filtroUbicacion}</span>
            <select className={`${inputClass} mt-1`} value={ubicacion} onChange={(ev) => setUbicacion(ev.target.value as typeof ubicacion)}>
              <option value="todas">{g.filtroUbicacionTodas}</option>
              <option value="nacional">{g.filtroUbicacionNacional}</option>
              <option value="california">{g.filtroUbicacionCalifornia}</option>
              <option value="ontario">{g.filtroUbicacionOntario}</option>
              <option value="losAngeles">{g.filtroUbicacionLosAngeles}</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-200">{g.filtroTipo}</span>
            <select className={`${inputClass} mt-1`} value={tipo} onChange={(ev) => setTipo(ev.target.value as typeof tipo)}>
              <option value="todos">{g.filtroTipoTodos}</option>
              <option value="grant">{g.tipoGrant}</option>
              <option value="reembolso">{g.tipoReembolso}</option>
              <option value="creditoFiscal">{g.tipoCreditoFiscal}</option>
              <option value="prestamoPerdonable">{g.tipoPrestamoPerdonable}</option>
              <option value="directorio">{g.tipoDirectorio}</option>
            </select>
          </label>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {check(g.filtroSoloAbiertos, soloAbiertos, setSoloAbiertos)}
          {check(g.filtroLocal, local, setLocal)}
          {check(g.filtroEmpleados, empleados, setEmpleados)}
          {check(g.filtroExporta, exporta, setExporta)}
          {check(g.filtroInnovacion, innovacion, setInnovacion)}
          {check(g.filtroMujeres, mujeres, setMujeres)}
        </div>
        <p className="mt-3 text-xs text-slate-400">{g.filtroResultados.replace("{n}", `${visibles.length} / ${GRANTS.length}`)}</p>
        <p className="mt-2">
          <Link className="fintech-btn fintech-btn-secondary px-3.5 py-2 text-sm font-semibold" href="/herramientas/verificador-grants-usa">
            {g.verificadorCta}
          </Link>
        </p>
      </section>

      <section aria-label={g.title}>
        {visibles.length === 0 ? (
          <p className="text-sm text-slate-400">{g.filtroSinResultados}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibles.map((grant) => {
              const estado = estadoGrant(grant, hoy);
              const dias = diasParaCierre(grant, hoy);
              return (
                <article key={grant.id} className="fintech-card fintech-card-hover p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-50">{grant.nombre}</h3>
                    <span className={`rounded-full border px-2 py-0.5 text-xs ${ESTADO_CLASE[estado]}`}>{estadoTexto(estado)}</span>
                    <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-xs text-slate-300">{tipoTexto(grant.tipo)}</span>
                  </div>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{g.fichaMonto}</dt>
                      <dd className="text-base font-bold text-amber-300">{g[grant.montoKey]}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{g.fichaElegibilidad}</dt>
                      <dd className="text-slate-300">{g[grant.elegibilidadKey]}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{g.fichaDeadline}</dt>
                      <dd className="text-slate-300">
                        {grant.deadline ? `${fmtFecha(grant.deadline)}${dias !== null && dias >= 0 ? ` · ${g.fichaDias.replace("{dias}", String(dias))}` : ""}` : g.fichaSinDeadline}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{g.fichaCosto}</dt>
                      <dd className="text-slate-300">{g[grant.costoKey]}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{g.fichaSiguiente}</dt>
                      <dd className="text-slate-300">{g[grant.siguienteKey]}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <a className="inline-flex min-h-[44px] items-center font-semibold text-amber-300 underline" href={grant.url} target="_blank" rel="noopener noreferrer">
                      {g.fichaOficial}
                    </a>
                    <span>{g.fichaVerificado.replace("{fecha}", fechaVerificado)}</span>
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section aria-label={g.calendarioTitle} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
        <h2 className="fintech-h2 text-lg sm:text-xl">{g.calendarioTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-400">{g.calendarioDesc}</p>
        {calendario.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">{g.calendarioVacio}</p>
        ) : (
          <ol className="mt-3 space-y-2">
            {calendario.map((grant) => (
              <li key={grant.id} className="flex items-baseline justify-between gap-3 border-b border-zinc-800 pb-2 text-sm">
                <span className="min-w-0 text-slate-100">{grant.nombre}</span>
                <span className="shrink-0 whitespace-nowrap text-slate-400">
                  {grant.deadline ? fmtFecha(grant.deadline) : ""} · {g.fichaDias.replace("{dias}", String(diasParaCierre(grant, hoy) ?? 0))}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-label={g.antiTitle} className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 sm:p-5">
        <h2 className="fintech-h2 text-lg sm:text-xl">{g.antiTitle}</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-200">
          <li>{g.anti1}</li>
          <li>{g.anti2}</li>
          <li>{g.anti3}</li>
          <li>{g.anti4}</li>
          <li>{g.anti5}</li>
          <li>{g.anti6}</li>
        </ul>
      </section>

      <section aria-label={g.pdfTitle} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5">
        <h2 className="fintech-h2 text-lg sm:text-xl">{g.pdfTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{g.pdfDesc}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">{g.registroNota}</p>
        <div className="mt-3">
          {conSesion === null ? (
            <span aria-hidden="true" className="fintech-btn invisible px-4 py-2.5 text-sm font-semibold">
              {"\u00a0"}
            </span>
          ) : conSesion ? (
            <button type="button" onClick={descargar} disabled={descargando} className="fintech-btn fintech-btn-primary px-4 py-2.5 text-sm font-semibold disabled:opacity-60">
              {descargando ? g.pdfDescargando : g.pdfCtaSesion}
            </button>
          ) : (
            <Link className="fintech-btn fintech-btn-primary px-4 py-2.5 text-sm font-semibold" href="/registro?utm_source=grants-usa&utm_medium=pack&utm_campaign=guia-pdf">
              {g.pdfCtaRegistro}
            </Link>
          )}
          {errorPdf ? <p className="mt-2 text-sm text-red-300">{g.pdfError}</p> : null}
        </div>
        <p className="mt-3">
          <Link className="inline-flex min-h-[44px] items-center text-sm font-semibold text-amber-300 underline" href="/herramientas/empresa-usa">
            {g.empresaCta}
          </Link>
        </p>
      </section>
    </div>
  );
}
