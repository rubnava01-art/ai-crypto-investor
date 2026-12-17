"use client";

// Herramienta pública /herramientas/descuento (2026-12-11): precio
// final con descuento e impuesto opcional que escribe el usuario.
// 100 % navegador, sin cuenta, sin guardar datos.
import { useMemo, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { UpsellRegistro } from "./UpsellRegistro";
import { descuento } from "../lib/herramientasNuevas";
import {
  AvisoError,
  CajaResultado,
  CampoNumero,
  FilaResultado,
  fmtUsd,
} from "./herramientasUi";

export function DescuentoPanel() {
  const { t, lang } = useLanguage();
  const h = t.herramientas;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [precio, setPrecio] = useState("");
  const [pct, setPct] = useState("");
  const [impuesto, setImpuesto] = useState("");

  const listo = precio.trim() !== "" && pct.trim() !== "";
  const resultado = useMemo(
    () =>
      listo
        ? descuento(
            Number(precio),
            Number(pct),
            impuesto.trim() === "" ? 0 : Number(impuesto),
          )
        : null,
    [listo, precio, pct, impuesto],
  );

  const errorTexto =
    resultado && !resultado.ok
      ? resultado.error === "descuento"
        ? h.descuentoErrDescuento
        : resultado.error === "impuesto"
          ? h.descuentoErrImpuesto
          : h.nuevaErrMonto
      : null;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <CampoNumero id="de-precio" label={h.descuentoPrecio} value={precio} onChange={setPrecio} placeholder="80" />
        <CampoNumero id="de-pct" label={h.descuentoPct} value={pct} onChange={setPct} placeholder="25" />
        <CampoNumero id="de-impuesto" label={h.descuentoImpuesto} value={impuesto} onChange={setImpuesto} placeholder="0" />
      </div>

      {errorTexto ? <AvisoError texto={errorTexto} /> : null}

      {resultado?.ok ? (
        <CajaResultado titulo={h.nuevaResultado}>
          <FilaResultado label={h.descuentoTotal} valor={fmtUsd(resultado.valor.total, locale)} fuerte />
          <FilaResultado label={h.descuentoFinal} valor={fmtUsd(resultado.valor.precioFinal, locale)} />
          <FilaResultado label={h.descuentoAhorro} valor={fmtUsd(resultado.valor.ahorro, locale)} />
          <FilaResultado label={h.descuentoImpuestoMonto} valor={fmtUsd(resultado.valor.impuesto, locale)} />
        </CajaResultado>
      ) : null}

      <UpsellRegistro toolId="descuento" ready={Boolean(resultado?.ok)} nextPath="/herramientas/descuento" />
      <p className="mt-4 text-xs text-slate-500">{h.nuevaNotaNavegador}</p>
    </div>
  );
}
