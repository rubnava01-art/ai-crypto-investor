"use client";

// Pack Empresa USA (2026-12-20): ruta guiada de 7 pasos con
// checklist interactiva (progreso solo en este navegador,
// gbp-empresa-usa-v1), herramientas externas verificadas, la
// matemática de ahorro y el PDF tras registro (session-only).
// Contenido y reglas de honestidad: lib/empresaUsa.ts.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { getToken, isGuest } from "../lib/api/client";
import { downloadEmpresaUsaPdf } from "../lib/api/empresaUsa";
import {
  AHORRO_CA,
  EMPRESA_USA_KEY,
  HERRAMIENTAS_EXTERNAS,
  PASOS_EMPRESA_USA,
  progresoChecklist,
  siguientePaso,
  type PasoEmpresaId,
} from "../lib/empresaUsa";
import { fmtUsd } from "./herramientasUi";

interface Guardado {
  pasos?: string[];
  estado?: string;
  agente?: boolean;
}

function leerGuardado(): Guardado {
  try {
    const raw = window.localStorage.getItem(EMPRESA_USA_KEY);
    return raw ? (JSON.parse(raw) as Guardado) : {};
  } catch {
    return {};
  }
}

export function EmpresaUsaPanel() {
  const { t, lang } = useLanguage();
  const e = t.empresaUsa;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [marcados, setMarcados] = useState<Set<PasoEmpresaId>>(new Set());
  const [conSesion, setConSesion] = useState<boolean | null>(null);
  const [descargando, setDescargando] = useState(false);
  const [errorPdf, setErrorPdf] = useState(false);

  useEffect(() => {
    const g = leerGuardado();
    const validos = new Set(PASOS_EMPRESA_USA.map((p) => p.id));
    setMarcados(
      new Set((g.pasos ?? []).filter((p): p is PasoEmpresaId => validos.has(p as PasoEmpresaId))),
    );
    setConSesion(Boolean(getToken()) && !isGuest());
  }, []);

  useEffect(() => {
    try {
      const g = leerGuardado();
      window.localStorage.setItem(
        EMPRESA_USA_KEY,
        JSON.stringify({ ...g, pasos: [...marcados] }),
      );
    } catch {
      /* almacenamiento no disponible: la checklist sigue funcionando */
    }
  }, [marcados]);

  const progreso = useMemo(() => progresoChecklist(marcados), [marcados]);
  const siguiente = useMemo(() => siguientePaso(marcados), [marcados]);
  const fecha = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
    new Date("2026-12-20T12:00:00"),
  );

  const alternar = (id: PasoEmpresaId) =>
    setMarcados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const descargar = async () => {
    setDescargando(true);
    setErrorPdf(false);
    try {
      await downloadEmpresaUsaPdf();
    } catch {
      setErrorPdf(true);
    } finally {
      setDescargando(false);
    }
  };

  return (
    <div className="space-y-8">
      <p className="rounded-lg border border-amber-500/30 border-l-4 border-l-amber-400 bg-amber-500/10 p-3.5 text-[13px] leading-relaxed text-amber-200">
        {e.verificadoLabel.replace("{fecha}", fecha)} {e.descargo}
      </p>

      <section aria-label={e.rutaTitle}>
        <h2 className="fintech-h2 text-xl sm:text-2xl">{e.rutaTitle}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">{e.rutaDesc}</p>
        <div className="mt-3">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-valuenow={progreso.porcentaje} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${progreso.porcentaje}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {`${progreso.porcentaje}% · `}
            {e.progresoLabel
              .replace("{hechos}", String(progreso.hechos))
              .replace("{total}", String(progreso.total))}
            {siguiente
              ? ` · ${e.siguienteLabel} ${e[siguiente.titleKey] ?? ""}`
              : ` · ${e.completoLabel}`}
          </p>
        </div>
        <ol className="mt-4 space-y-3">
          {PASOS_EMPRESA_USA.map((paso) => {
            const hecho = marcados.has(paso.id);
            return (
              <li key={paso.id} className="fintech-card p-4">
                <div className="flex items-start gap-3">
                  <label className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-start justify-center pt-1.5">
                    <input
                      type="checkbox"
                      className="h-6 w-6 shrink-0 accent-amber-400"
                    checked={hecho}
                    onChange={() => alternar(paso.id)}
                      aria-label={e.marcarAria.replace("{paso}", e[paso.titleKey] ?? paso.id)}
                    />
                  </label>
                  <div className="min-w-0">
                    <h3 className={`font-semibold ${hecho ? "text-slate-400 line-through" : "text-slate-50"}`}>
                      {e[paso.titleKey]}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">{e[paso.descKey]}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{e[paso.accionKey]}</p>
                    <p className="mt-2.5 flex flex-wrap gap-1.5">
                      <span className="fintech-chip fintech-chip-gold">{paso.costoUsd === 0 ? e.pasoCostoGratis : e.pasoCostoEstado}</span>
                      <span className="fintech-chip">{e[paso.tiempoKey]}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {paso.oficialUrl ? (
                        <a className="inline-flex min-h-[44px] items-center rounded-lg border border-amber-500/40 px-3.5 text-sm font-semibold text-amber-300 hover:bg-amber-500/10" href={paso.oficialUrl} target="_blank" rel="noopener noreferrer">
                          {e.pasoOficialCta}
                        </a>
                      ) : null}
                      {paso.id === "llc" ? (
                        <Link className="inline-flex min-h-[44px] items-center rounded-lg border border-amber-500/40 px-3.5 text-sm font-semibold text-amber-300 hover:bg-amber-500/10" href="/herramientas/calculadora-empresa-usa">
                          {t.herramientas.calculadoraLlcTitle}
                        </Link>
                      ) : null}
                      {paso.growHref ? (
                        <Link className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-3.5 text-sm font-semibold text-slate-200 hover:bg-white/5" href={paso.growHref}>
                          {e.pasoGrowCta}
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-label={e.extTitle}>
        <h2 className="fintech-h2 text-xl sm:text-2xl">{e.extTitle}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">{e.extDesc}</p>
        <div className="fintech-scroll-x mt-4 overflow-x-auto rounded-xl border border-zinc-800">
          <table className="fintech-table min-w-[640px]">
            <thead>
              <tr className="bg-zinc-900 text-slate-200">
                <th className="p-3 font-semibold">{e.extColHerramienta}</th>
                <th className="p-3 font-semibold">{e.extColUso}</th>
                <th className="p-3 font-semibold">{e.extColLimite}</th>
                <th className="p-3 font-semibold">{e.extColPago}</th>
              </tr>
            </thead>
            <tbody>
              {HERRAMIENTAS_EXTERNAS.map((ext) => (
                <tr key={ext.id} className="border-t border-zinc-800 text-slate-300">
                  <td className="p-3">
                    <span className="font-medium text-slate-100">{ext.nombre}</span>
                    <span className="mt-1 flex flex-wrap gap-2">
                      <a className="inline-flex min-h-[44px] items-center text-xs font-semibold text-amber-300 underline" href={ext.url} target="_blank" rel="noopener noreferrer">
                        {e.extOficialCta}
                      </a>
                      {ext.growHref ? (
                        <Link className="inline-flex min-h-[44px] items-center text-xs font-semibold text-slate-300 underline" href={ext.growHref}>
                          {e.extGrowCta}
                        </Link>
                      ) : null}
                    </span>
                  </td>
                  <td className="p-3">{e[ext.usoKey]}</td>
                  <td className="p-3">{e[ext.limiteKey]}</td>
                  <td className="p-3">{e[ext.pagoKey]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label={e.ahorroTitle}>
        <h2 className="fintech-h2 text-xl sm:text-2xl">{e.ahorroTitle}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">{e.ahorroDesc}</p>
        <div className="fintech-scroll-x mt-4 overflow-x-auto rounded-xl border border-zinc-800">
          <table className="fintech-table min-w-[520px]">
            <thead>
              <tr className="bg-zinc-900 text-slate-200">
                <th className="p-3 font-semibold">{e.ahorroColConcepto}</th>
                <th className="p-3 font-semibold">{e.ahorroColPack}</th>
                <th className="p-3 font-semibold">{e.ahorroColPago}</th>
                <th className="p-3 font-semibold">{e.ahorroColAhorro}</th>
              </tr>
            </thead>
            <tbody>
              {AHORRO_CA.map((fila) => (
                <tr key={fila.id} className="border-t border-zinc-800 text-slate-300">
                  <td className="p-3">{e[fila.conceptoKey]}</td>
                  <td className="p-3">{fmtUsd(fila.packUsd, locale)}</td>
                  <td className="p-3">{fmtUsd(fila.pagoUsd, locale)}</td>
                  <td className="p-3 font-medium text-amber-300">{fmtUsd(fila.pagoUsd - fila.packUsd, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label={e.creditoTitle} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
        <h2 className="fintech-h2 text-lg sm:text-xl">{e.creditoTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{e.creditoDesc}</p>
      </section>

      <section aria-label={e.pdfTitle} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5">
        <h2 className="fintech-h2 text-lg sm:text-xl">{e.pdfTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{e.pdfDesc}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">{e.registroNota}</p>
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
              href="/registro?utm_source=empresa-usa&utm_medium=pack&utm_campaign=checklist-pdf"
            >
              {e.pdfCtaRegistro}
            </Link>
          )}
          {errorPdf ? <p className="mt-2 text-sm text-red-300">{e.pdfError}</p> : null}
        </div>
        <p className="mt-3">
          <Link className="inline-flex min-h-[44px] items-center text-sm font-semibold text-amber-300 underline" href="/herramientas/grants-usa">
            {t.grantsUsa.title}
          </Link>
        </p>
      </section>
    </div>
  );
}
