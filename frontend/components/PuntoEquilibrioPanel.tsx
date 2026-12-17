"use client";

// Herramienta pública /herramientas/punto-equilibrio (2026-12-11):
// unidades al mes para cubrir costos fijos. 100 % navegador, sin
// cuenta, sin guardar datos; costos reales del usuario, nada inventado.
import { useMemo, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { UpsellRegistro } from "./UpsellRegistro";
import { puntoEquilibrio } from "../lib/herramientasNuevas";
import {
  AvisoError,
  CajaResultado,
  CampoNumero,
  FilaResultado,
  fmtNum,
  fmtUsd,
} from "./herramientasUi";

export function PuntoEquilibrioPanel() {
  const { t, lang } = useLanguage();
  const h = t.herramientas;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [fijos, setFijos] = useState("");
  const [precio, setPrecio] = useState("");
  const [variable, setVariable] = useState("");

  const listo = fijos.trim() !== "" && precio.trim() !== "" && variable.trim() !== "";
  const resultado = useMemo(
    () =>
      listo
        ? puntoEquilibrio(Number(fijos), Number(precio), Number(variable))
        : null,
    [listo, fijos, precio, variable],
  );

  const errorTexto =
    resultado && !resultado.ok
      ? resultado.error === "sinMargen"
        ? h.puntoEquilibrioErrSinMargen
        : resultado.error === "precio"
          ? h.puntoEquilibrioErrPrecio
          : h.nuevaErrMonto
      : null;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <CampoNumero id="pe-fijos" label={h.puntoEquilibrioFijos} value={fijos} onChange={setFijos} placeholder="1000" />
        <CampoNumero id="pe-precio" label={h.puntoEquilibrioPrecioUnidad} value={precio} onChange={setPrecio} placeholder="25" />
        <CampoNumero id="pe-variable" label={h.puntoEquilibrioVariable} value={variable} onChange={setVariable} placeholder="15" />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">{h.puntoEquilibrioAyuda}</p>

      {errorTexto ? <AvisoError texto={errorTexto} /> : null}

      {resultado?.ok ? (
        <CajaResultado titulo={h.nuevaResultado}>
          <FilaResultado
            label={h.puntoEquilibrioUnidades}
            valor={fmtNum(resultado.valor.unidades, locale)}
            fuerte
          />
          <FilaResultado label={h.puntoEquilibrioIngreso} valor={fmtUsd(resultado.valor.ingreso, locale)} />
          <FilaResultado label={h.puntoEquilibrioMargenUnidad} valor={fmtUsd(resultado.valor.margenUnidad, locale)} />
        </CajaResultado>
      ) : null}

      <UpsellRegistro toolId="punto-equilibrio" ready={Boolean(resultado?.ok)} nextPath="/herramientas/punto-equilibrio" />
      <p className="mt-4 text-xs text-slate-500">{h.nuevaNotaNavegador}</p>
    </div>
  );
}
