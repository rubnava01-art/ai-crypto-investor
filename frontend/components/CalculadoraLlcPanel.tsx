"use client";

// Calculadora de costo de LLC por estado (Pack Empresa USA,
// 2026-12-20): tarifas oficiales verificadas en lib/llcCostos.ts.
// 100 % navegador, sin cuenta; el estado elegido se guarda en
// localStorage (gbp-empresa-usa-v1) para retomarlo en la ruta.
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { EMPRESA_USA_KEY } from "../lib/empresaUsa";
import {
  ESTADOS_LLC,
  costoLlc,
  coberturaLlc,
  estadoLlc,
} from "../lib/llcCostos";
import { CajaResultado, FilaResultado, fmtUsd, inputClass } from "./herramientasUi";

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

export function CalculadoraLlcPanel() {
  const { t, lang } = useLanguage();
  const e = t.empresaUsa;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [codigo, setCodigo] = useState("CA");
  const [conAgente, setConAgente] = useState(false);

  useEffect(() => {
    const g = leerGuardado();
    if (g.estado && estadoLlc(g.estado)) setCodigo(g.estado);
    if (typeof g.agente === "boolean") setConAgente(g.agente);
  }, []);

  useEffect(() => {
    try {
      const g = leerGuardado();
      window.localStorage.setItem(
        EMPRESA_USA_KEY,
        JSON.stringify({ ...g, estado: codigo, agente: conAgente }),
      );
    } catch {
      /* almacenamiento no disponible: la calculadora sigue funcionando */
    }
  }, [codigo, conAgente]);

  const resultado = useMemo(() => {
    const est = estadoLlc(codigo) ?? ESTADOS_LLC[0];
    return est ? costoLlc(est, conAgente) : null;
  }, [codigo, conAgente]);
  const cobertura = coberturaLlc();
  const fecha = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
    new Date("2026-12-20T12:00:00"),
  );

  const monto = (n: number | null) =>
    n === null ? e.calcSinDato : n === 0 ? e.calcGratis : fmtUsd(n, locale);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <p className="text-sm leading-relaxed text-slate-400">
        {e.calcDesc.replace("{fecha}", fecha)}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-200">{e.calcEstadoLabel}</span>
          <select
            className={`${inputClass} mt-1`}
            value={codigo}
            onChange={(ev) => setCodigo(ev.target.value)}
          >
            {ESTADOS_LLC.map((est) => (
              <option key={est.codigo} value={est.codigo}>
                {est.nombre} ({est.codigo})
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2 self-end text-sm text-slate-300">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 accent-amber-400"
            checked={conAgente}
            onChange={(ev) => setConAgente(ev.target.checked)}
          />
          <span>{e.calcAgenteLabel}</span>
        </label>
      </div>

      {resultado ? (
        <div className="mt-4">
          <CajaResultado titulo={e.calcResultado}>
            <FilaResultado label={e.calcFormacion} valor={monto(resultado.formacionUsd)} />
            <FilaResultado
              label={`${e.calcReporte} (${resultado.estado.reporteNombre})`}
              valor={monto(resultado.reporteAnio1Usd)}
            />
            <FilaResultado
              label={
                resultado.estado.impuestoNombre
                  ? `${e.calcImpuesto} (${resultado.estado.impuestoNombre})`
                  : e.calcImpuesto
              }
              valor={monto(resultado.impuestoUsd)}
            />
            {conAgente ? (
              <FilaResultado label={e.calcAgente} valor={fmtUsd(resultado.agenteUsd, locale)} />
            ) : null}
            <FilaResultado
              label={e.calcAnio1}
              valor={resultado.totalAnio1 === null ? e.calcSinDato : fmtUsd(resultado.totalAnio1, locale)}
              fuerte
            />
            <FilaResultado
              label={e.calcAnioSiguiente}
              valor={
                resultado.totalAnioSiguiente === null
                  ? e.calcSinDato
                  : fmtUsd(resultado.totalAnioSiguiente, locale)
              }
              fuerte
            />
          </CajaResultado>
          <div className="mt-3 space-y-1 text-xs leading-relaxed text-slate-400">
            <p>
              {e.calcReporte}:{" "}
              {resultado.estado.reporteFrecuencia === "bienal"
                ? e.calcBienal
                : resultado.estado.reporteFrecuencia === "ninguno"
                  ? e.calcGratis
                  : e.calcAnual}
              {resultado.estado.reporteUsd !== null && resultado.estado.reporteUsd > 0
                ? ` · ${fmtUsd(resultado.estado.reporteUsd, locale)}`
                : ""}
            </p>
            {resultado.estado.notaPrimerAnio ? (
              <p>{e.calcNotaPrimerAnio.replace("{nota}", resultado.estado.notaPrimerAnio)}</p>
            ) : null}
            <p>
              {e.calcFuente}:{" "}
              <a className="text-amber-300 underline" href={resultado.estado.fuenteFormacion} target="_blank" rel="noopener noreferrer">
                {resultado.estado.nombre}
              </a>
              {resultado.estado.fuenteReporte &&
              resultado.estado.fuenteReporte !== resultado.estado.fuenteFormacion ? (
                <>
                  {" · "}
                  <a className="text-amber-300 underline" href={resultado.estado.fuenteReporte} target="_blank" rel="noopener noreferrer">
                    {e.calcReporte}
                  </a>
                </>
              ) : null}
            </p>
            <p>
              {e.calcCobertura
                .replace("{verificados}", String(cobertura.verificados))
                .replace("{total}", String(cobertura.total))}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
