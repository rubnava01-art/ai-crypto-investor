"use client";

// Asesoría de Deudas (2026-12-21): calculadora interactiva 100 %
// navegador (ejemplo genérico precargado, editable) + guía honesta
// + PDF del plan tras registro (session-only, patrón Empresa/Grants
// USA). Matemática pura en lib/asesoriaDeudas.ts; textos en
// t.asesoriaDeudas (ES/EN).
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { getToken, isGuest } from "../lib/api/client";
import { downloadAsesoriaDeudasPdf } from "../lib/api/asesoriaDeudas";
import {
  EJEMPLO_DEUDAS,
  EJEMPLO_EXTRA,
  EJEMPLO_INGRESO,
  EJEMPLO_VIVIENDA,
  GUIA_DEUDAS,
  resumenDeudas,
  simularTresEscenarios,
  type DeudaInput,
  type EstrategiaDeuda,
} from "../lib/asesoriaDeudas";
import { fmtUsd, inputClass } from "./herramientasUi";

interface DeudaForm {
  id: string;
  nombre: string;
  saldo: string;
  apr: string;
  pagoMinimo: string;
}

const aForm = (d: DeudaInput): DeudaForm => ({
  id: d.id,
  nombre: d.nombre,
  saldo: String(d.saldo),
  apr: String(d.apr),
  pagoMinimo: String(d.pagoMinimo),
});

const num = (v: string) => {
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

let contador = 100;

export function AsesoriaDeudasPanel() {
  const { t, lang } = useLanguage();
  const e = t.asesoriaDeudas;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [deudas, setDeudas] = useState<DeudaForm[]>(EJEMPLO_DEUDAS.map(aForm));
  const [ingreso, setIngreso] = useState(String(EJEMPLO_INGRESO));
  const [vivienda, setVivienda] = useState(String(EJEMPLO_VIVIENDA));
  const [extra, setExtra] = useState(String(EJEMPLO_EXTRA));
  const [conSesion, setConSesion] = useState<boolean | null>(null);
  const [descargando, setDescargando] = useState(false);
  const [errorPdf, setErrorPdf] = useState(false);

  useEffect(() => {
    setConSesion(Boolean(getToken()) && !isGuest());
  }, []);

  const deudasNum: DeudaInput[] = useMemo(
    () =>
      deudas.map((d) => ({
        id: d.id,
        nombre: d.nombre.trim() || d.id,
        saldo: num(d.saldo),
        apr: num(d.apr),
        pagoMinimo: num(d.pagoMinimo),
      })),
    [deudas],
  );
  const resumen = useMemo(
    () => resumenDeudas(deudasNum, num(ingreso), num(vivienda)),
    [deudasNum, ingreso, vivienda],
  );
  const escenarios = useMemo(
    () => simularTresEscenarios(deudasNum, num(extra)),
    [deudasNum, extra],
  );
  const saldoMayor = Math.max(1, ...deudasNum.map((d) => d.saldo));
  const crecenNombres = useMemo(() => {
    const ids = new Set(escenarios.minimos.crecen);
    return deudasNum.filter((d) => ids.has(d.id)).map((d) => d.nombre);
  }, [escenarios, deudasNum]);

  const actualizar = (id: string, campo: keyof DeudaForm, valor: string) =>
    setDeudas((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [campo]: valor } : d)),
    );

  const descargar = async () => {
    setDescargando(true);
    setErrorPdf(false);
    try {
      await downloadAsesoriaDeudasPdf({
        deudas: deudasNum.filter((d) => d.saldo > 0),
        ingreso: num(ingreso),
        vivienda: num(vivienda),
        extra: num(extra),
        lang,
      });
    } catch {
      setErrorPdf(true);
    } finally {
      setDescargando(false);
    }
  };

  const semaforoTexto =
    resumen.semaforo === "critico"
      ? e.semaforoCritico
      : resumen.semaforo === "riesgo"
        ? e.semaforoRiesgo
        : resumen.semaforo === "saludable"
          ? e.semaforoSaludable
          : e.semaforoSinDatos;
  const semaforoClase =
    resumen.semaforo === "critico"
      ? "border-red-500/40 border-l-red-400 bg-red-500/10 text-red-200"
      : resumen.semaforo === "riesgo"
        ? "border-amber-500/40 border-l-amber-400 bg-amber-500/10 text-amber-200"
        : "border-emerald-500/40 border-l-emerald-400 bg-emerald-500/10 text-emerald-200";

  const filasEscenario: { id: EstrategiaDeuda; titulo: string; desc: string }[] = [
    { id: "minimos", titulo: e.escMinimos, desc: e.escMinimosDesc },
    { id: "avalancha", titulo: e.escAvalancha, desc: e.escAvalanchaDesc },
    { id: "bolaNieve", titulo: e.escBola, desc: e.escBolaDesc },
  ];

  const fechaFmt = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat(locale, {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(`${iso}T12:00:00Z`))
      : e.noTermina;

  return (
    <div className="space-y-8">
      <p className="rounded-lg border border-amber-500/30 border-l-4 border-l-amber-400 bg-amber-500/10 p-3.5 text-[13px] leading-relaxed text-amber-200">
        {e.descargo}{" "}
        <a
          className="inline-flex min-h-[44px] items-center align-middle font-semibold underline"
          href="https://www.nfcc.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          {e.nfccCta}
        </a>
      </p>

      <section aria-label={e.calcTitle}>
        <h2 className="fintech-h2 text-xl sm:text-2xl">{e.calcTitle}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">
          {e.calcDesc}
        </p>
        <p className="mt-2 max-w-3xl rounded-lg border border-zinc-800 bg-zinc-900/40 p-3 text-[13px] leading-relaxed text-slate-300">
          {e.ejemploNota}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(
            [
              ["ingreso", e.ingresoLabel, ingreso, setIngreso],
              ["vivienda", e.viviendaLabel, vivienda, setVivienda],
              ["extra", e.extraLabel, extra, setExtra],
            ] as const
          ).map(([id, label, valor, setter]) => (
            <div key={id}>
              <label
                htmlFor={`deudas-${id}`}
                className="block text-sm font-medium text-slate-200"
              >
                {label}
              </label>
              <input
                id={`deudas-${id}`}
                data-no-swipe
                className={inputClass}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={valor}
                onChange={(ev) => setter(ev.target.value)}
              />
            </div>
          ))}
        </div>

        <ul className="mt-4 space-y-3">
          {deudas.map((d) => (
            <li key={d.id} className="fintech-card p-4">
              <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr_0.8fr_1fr_auto] sm:items-end">
                <div>
                  <label
                    htmlFor={`deuda-nombre-${d.id}`}
                    className="block text-sm font-medium text-slate-200"
                  >
                    {e.nombreLabel}
                  </label>
                  <input
                    id={`deuda-nombre-${d.id}`}
                    data-no-swipe
                    className={inputClass}
                    type="text"
                    value={d.nombre}
                    onChange={(ev) =>
                      actualizar(d.id, "nombre", ev.target.value)
                    }
                  />
                </div>
                {(
                  [
                    ["saldo", e.saldoLabel],
                    ["apr", e.aprLabel],
                    ["pagoMinimo", e.minimoLabel],
                  ] as const
                ).map(([campo, label]) => (
                  <div key={campo}>
                    <label
                      htmlFor={`deuda-${campo}-${d.id}`}
                      className="block text-sm font-medium text-slate-200"
                    >
                      {label}
                    </label>
                    <input
                      id={`deuda-${campo}-${d.id}`}
                      data-no-swipe
                      className={inputClass}
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={d[campo]}
                      onChange={(ev) =>
                        actualizar(d.id, campo, ev.target.value)
                      }
                    />
                  </div>
                ))}
                <button
                  type="button"
                  aria-label={e.quitarAria.replace("{nombre}", d.nombre)}
                  onClick={() =>
                    setDeudas((prev) => prev.filter((x) => x.id !== d.id))
                  }
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-zinc-700 px-3.5 text-sm font-semibold text-slate-200 hover:bg-white/5"
                >
                  {e.quitarCta}
                </button>
              </div>
              <div
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-800"
                role="progressbar"
                aria-valuenow={Math.round((num(d.saldo) / saldoMayor) * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={d.nombre}
              >
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{
                    width: `${Math.min(100, (num(d.saldo) / saldoMayor) * 100)}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setDeudas((prev) => [
                ...prev,
                {
                  id: `d${++contador}`,
                  nombre: "",
                  saldo: "",
                  apr: "",
                  pagoMinimo: "",
                },
              ])
            }
            className="fintech-btn fintech-btn-primary px-4 py-2.5 text-sm font-semibold"
          >
            {e.agregarCta}
          </button>
          <button
            type="button"
            onClick={() => {
              setDeudas(EJEMPLO_DEUDAS.map(aForm));
              setIngreso(String(EJEMPLO_INGRESO));
              setVivienda(String(EJEMPLO_VIVIENDA));
              setExtra(String(EJEMPLO_EXTRA));
            }}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-3.5 text-sm font-semibold text-slate-200 hover:bg-white/5"
          >
            {e.restaurarEjemplo}
          </button>
          <button
            type="button"
            onClick={() =>
              setDeudas([
                { id: `d${++contador}`, nombre: "", saldo: "", apr: "", pagoMinimo: "" },
              ])
            }
            className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-3.5 text-sm font-semibold text-slate-200 hover:bg-white/5"
          >
            {e.limpiarCta}
          </button>
        </div>
      </section>

      <section aria-label={e.resumenTitle} className="fintech-card p-4 sm:p-5">
        <h2 className="fintech-h2 text-lg sm:text-xl">{e.resumenTitle}</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              [e.totalDeuda, fmtUsd(resumen.totalDeuda, locale)],
              [e.sumaMinimos, fmtUsd(resumen.sumaMinimos, locale)],
              [e.disponibleLabel, fmtUsd(resumen.disponible, locale)],
              [
                e.pctDisponible,
                resumen.pctDisponible === null
                  ? "—"
                  : `${resumen.pctDisponible.toLocaleString(locale)}%`,
              ],
              [
                e.pctIngreso,
                resumen.pctIngreso === null
                  ? "—"
                  : `${resumen.pctIngreso.toLocaleString(locale)}%`,
              ],
              [e.quedaLabel, fmtUsd(resumen.quedaTrasMinimos, locale)],
            ] as const
          ).map(([label, valor]) => (
            <div key={label}>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                {label}
              </dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-50">
                {valor}
              </dd>
            </div>
          ))}
        </dl>
        <p
          role="status"
          className={`mt-4 rounded-lg border border-l-4 p-3.5 text-sm leading-relaxed ${semaforoClase}`}
        >
          {semaforoTexto}
        </p>
        {crecenNombres.length > 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-red-300">
            {e.creceAviso.replace("{nombres}", crecenNombres.join(", "))}
          </p>
        ) : null}
      </section>

      <section aria-label={e.escenariosTitle}>
        <h2 className="fintech-h2 text-xl sm:text-2xl">{e.escenariosTitle}</h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-400">
          {e.escenariosDesc}
        </p>
        <div className="fintech-scroll-x mt-4 overflow-x-auto rounded-xl border border-zinc-800">
          <table className="fintech-table min-w-[640px]">
            <thead>
              <tr className="bg-zinc-900 text-slate-200">
                <th className="p-3 font-semibold">{e.colEscenario}</th>
                <th className="p-3 font-semibold">{e.colFecha}</th>
                <th className="p-3 font-semibold">{e.colMeses}</th>
                <th className="p-3 font-semibold">{e.colInteres}</th>
              </tr>
            </thead>
            <tbody>
              {filasEscenario.map((fila) => {
                const esc = escenarios[fila.id];
                return (
                  <tr key={fila.id} className="border-t border-zinc-800 text-slate-300">
                    <td className="p-3">
                      <span className="font-medium text-slate-100">
                        {fila.titulo}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">
                        {fila.desc}
                      </span>
                    </td>
                    <td className="p-3 tabular-nums">{fechaFmt(esc.fechaLibre)}</td>
                    <td className="p-3 tabular-nums">
                      {esc.meses === null
                        ? "—"
                        : e.mesesUnidad.replace("{n}", String(esc.meses))}
                    </td>
                    <td className="p-3 tabular-nums">
                      {esc.meses === null
                        ? "—"
                        : fmtUsd(esc.interesTotal, locale)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h3 className="fintech-h2 mt-6 text-lg">{e.ordenTitle}</h3>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-400">
          {e.ordenDesc}
        </p>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {filasEscenario.map((fila) => (
            <div key={fila.id} className="fintech-card p-4">
              <h4 className="text-sm font-semibold text-slate-100">
                {fila.titulo}
              </h4>
              <ol className="mt-2 space-y-1.5 text-sm text-slate-300">
                {escenarios[fila.id].ordenAtaque.map((item, i) => (
                  <li key={item.id} className="flex items-baseline justify-between gap-2">
                    <span>
                      {i + 1}. {item.nombre}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-slate-400">
                      {item.mesLiquidacion === null
                        ? e.ordenSinMes
                        : e.ordenMes.replace(
                            "{n}",
                            String(item.mesLiquidacion),
                          )}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section aria-label={e.guiaTitle}>
        <h2 className="fintech-h2 text-xl sm:text-2xl">{e.guiaTitle}</h2>
        <div className="mt-4 space-y-3">
          {GUIA_DEUDAS.map((seccion) => (
            <article key={seccion.id} className="fintech-card p-4 sm:p-5">
              <h3 className="font-semibold text-slate-50">
                {e[seccion.titleKey]}
              </h3>
              {seccion.bodyKeys.map((key) => (
                <p
                  key={key}
                  className="mt-1.5 text-sm leading-relaxed text-slate-300"
                >
                  {e[key]}
                </p>
              ))}
            </article>
          ))}
        </div>
      </section>

      <section
        aria-label={e.pdfTitle}
        className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5"
      >
        <h2 className="fintech-h2 text-lg sm:text-xl">{e.pdfTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">
          {e.pdfDesc}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          {e.registroNota}
        </p>
        <div className="mt-3">
          {conSesion === null ? (
            <span aria-hidden="true" className="fintech-btn invisible px-4 py-2.5 text-sm font-semibold">
              {"\u00a0"}
            </span>
          ) : conSesion ? (
            <button
              type="button"
              onClick={descargar}
              disabled={descargando}
              className="fintech-btn fintech-btn-primary px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {descargando ? e.pdfDescargando : e.pdfCtaSesion}
            </button>
          ) : (
            <Link
              className="fintech-btn fintech-btn-primary px-4 py-2.5 text-sm font-semibold"
              href="/registro?utm_source=asesoria-deudas&utm_medium=herramienta&utm_campaign=plan-pdf"
            >
              {e.pdfCtaRegistro}
            </Link>
          )}
          {errorPdf ? (
            <p className="mt-2 text-sm text-red-300">{e.pdfError}</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
