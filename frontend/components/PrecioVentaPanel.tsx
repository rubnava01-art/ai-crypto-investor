"use client";

// Herramienta pública /herramientas/precio-venta (2026-12-11):
// precio de venta con margen y comisiones. 100 % navegador, sin
// cuenta, sin guardar datos. La comisión la escribe el usuario según
// su plataforma: ninguna tasa viene precargada.
import { useMemo, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { UpsellRegistro } from "./UpsellRegistro";
import { precioVenta } from "../lib/herramientasNuevas";
import {
  AvisoError,
  CajaResultado,
  CampoNumero,
  FilaResultado,
  fmtUsd,
} from "./herramientasUi";

export function PrecioVentaPanel() {
  const { t, lang } = useLanguage();
  const h = t.herramientas;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [costo, setCosto] = useState("");
  const [envio, setEnvio] = useState("");
  const [comision, setComision] = useState("");
  const [margen, setMargen] = useState("");

  const listo = costo.trim() !== "" && comision.trim() !== "" && margen.trim() !== "";
  const resultado = useMemo(
    () =>
      listo
        ? precioVenta(
            Number(costo),
            envio.trim() === "" ? 0 : Number(envio),
            Number(comision),
            Number(margen),
          )
        : null,
    [listo, costo, envio, comision, margen],
  );

  const errorTexto =
    resultado && !resultado.ok
      ? resultado.error === "costoCero"
        ? h.precioVentaErrCostoCero
        : resultado.error === "comision"
          ? h.precioVentaErrComision
          : resultado.error === "margen"
            ? h.precioVentaErrMargen
            : h.nuevaErrMonto
      : null;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoNumero id="pv-costo" label={h.precioVentaCosto} value={costo} onChange={setCosto} placeholder="10" />
        <CampoNumero id="pv-envio" label={h.precioVentaEnvio} value={envio} onChange={setEnvio} placeholder="5" />
        <CampoNumero id="pv-comision" label={h.precioVentaComision} value={comision} onChange={setComision} placeholder="13" />
        <CampoNumero id="pv-margen" label={h.precioVentaMargen} value={margen} onChange={setMargen} placeholder="50" />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">{h.precioVentaAyuda}</p>

      {errorTexto ? <AvisoError texto={errorTexto} /> : null}

      {resultado?.ok ? (
        <CajaResultado titulo={h.nuevaResultado}>
          <FilaResultado label={h.precioVentaPrecio} valor={fmtUsd(resultado.valor.precio, locale)} fuerte />
          <FilaResultado label={h.precioVentaComisionMonto} valor={fmtUsd(resultado.valor.comision, locale)} />
          <FilaResultado label={h.precioVentaRecibe} valor={fmtUsd(resultado.valor.recibe, locale)} />
          <FilaResultado label={h.precioVentaGanancia} valor={fmtUsd(resultado.valor.ganancia, locale)} />
        </CajaResultado>
      ) : null}

      <UpsellRegistro toolId="precio-venta" ready={Boolean(resultado?.ok)} nextPath="/herramientas/precio-venta" />
      <p className="mt-4 text-xs text-slate-500">{h.nuevaNotaNavegador}</p>
    </div>
  );
}
