"use client";

// Estrategia de camisetas (2026-12-30, orden de Rubén): calculadora de
// costo/margen + canales + plan de 7 días. 100 % navegador
// (lib/estrategiaCamisetas.ts), textos t.estrategiaCamisetas.
// Sin promesas de ventas: aritmética con los números del usuario.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import {
  calcularCamisetas, PASOS_CAMISETAS, CANALES_CAMISETAS,
} from "../lib/estrategiaCamisetas";
import { inputClass } from "./herramientasUi";
import { CamisetasPanel } from "./CamisetasPanel";

const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export function EstrategiaCamisetasPanel() {
  const { t } = useLanguage();
  const e = t.estrategiaCamisetas;
  const [prenda, setPrenda] = useState(6);
  const [impresion, setImpresion] = useState(4);
  const [envio, setEnvio] = useState(2);
  const [comisionPct, setComisionPct] = useState(10);
  const [precio, setPrecio] = useState(25);
  const [costoFijo, setCostoFijo] = useState(100);
  const [margenObjetivoPct, setMargenObjetivoPct] = useState(40);
  const [hechos, setHechos] = useState<boolean[]>(Array(7).fill(false));

  const r = useMemo(
    () => calcularCamisetas({
      prenda, impresion, envio, comisionPct, precio, costoFijo, margenObjetivoPct,
    }),
    [prenda, impresion, envio, comisionPct, precio, costoFijo, margenObjetivoPct],
  );

  const campo = (
    label: string, valor: number, set: (n: number) => void, max = 100000,
  ) => (
    <label className="text-sm">{label}
      <input type="number" min={0} max={max} step="0.01" value={valor}
        onChange={(ev) => set(Math.max(0, Number(ev.target.value) || 0))}
        className={`${inputClass} mt-1 w-full`} />
    </label>
  );

  const veredictoColor =
    r.veredicto === "perdida"
      ? "border-red-400/60 bg-red-400/10"
      : r.veredicto === "justo"
        ? "border-amber-300/60 bg-amber-300/10"
        : "border-emerald-400/60 bg-emerald-400/10";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-5">
        <h2 className="text-lg font-semibold">{e.calcTitle}</h2>
        <p className="mt-1 text-sm text-slate-300">{e.calcDesc}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {campo(e.prendaLabel, prenda, setPrenda)}
          {campo(e.impresionLabel, impresion, setImpresion)}
          {campo(e.envioLabel, envio, setEnvio)}
          {campo(e.comisionLabel, comisionPct, setComisionPct, 90)}
          {campo(e.precioLabel, precio, setPrecio)}
          {campo(e.costoFijoLabel, costoFijo, setCostoFijo)}
          {campo(e.margenObjetivoLabel, margenObjetivoPct, setMargenObjetivoPct, 90)}
        </div>
        <div aria-live="polite" className={`mt-5 rounded-xl border p-4 ${veredictoColor}`}>
          <p className="font-semibold">{e[`veredicto_${r.veredicto}`]}</p>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            <li>{e.costoUnidad}: <strong>{money(r.costoUnidad)}</strong></li>
            <li>{e.comisionUnidad}: <strong>{money(r.comisionUnidad)}</strong></li>
            <li>{e.gananciaUnidad}: <strong>{money(r.gananciaUnidad)}</strong> ({r.margenPct.toFixed(1)}%)</li>
            <li>{e.equilibrio}: <strong>{r.unidadesEquilibrio === null ? e.sinEquilibrio : `${r.unidadesEquilibrio} ${e.unidades}`}</strong></li>
            <li>{e.precioRecomendado}: <strong>{r.precioRecomendado === null ? e.sinPrecio : money(r.precioRecomendado)}</strong></li>
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-5">
        <h2 className="text-lg font-semibold">{e.estrategiaTitle}</h2>
        <p className="mt-1 text-sm text-slate-300">{e.estrategiaDesc}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {CANALES_CAMISETAS.map((c) => (
            <article key={c} className="rounded-xl border border-slate-700/60 p-4">
              <h3 className="font-semibold">{e[`canal${c}Title`]}</h3>
              <p className="mt-1 text-sm text-slate-300">{e[`canal${c}Desc`]}</p>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-300">{e.reglaOro}</p>
      </section>

      {/* Tacticas del reel verificado 2026-12-30: foto=credito,
          preventa numerada y talonarios, con calculadora honesta. */}
      <CamisetasPanel />

      <section className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-5">
        <h2 className="text-lg font-semibold">{e.planTitle}</h2>
        <p className="mt-1 text-sm text-slate-300">{e.planDesc}</p>
        <ol className="mt-4 space-y-3">
          {PASOS_CAMISETAS.map((p, i) => (
            <li key={p} className="flex items-start gap-3 rounded-xl border border-slate-700/60 p-3">
              <input type="checkbox" checked={hechos[i]} aria-label={`${e.dia} ${p}`}
                onChange={(ev) => setHechos(hechos.map((h, j) => (j === i ? ev.target.checked : h)))}
                className="mt-1 h-5 w-5" />
              <span className="text-sm"><strong>{e.dia} {p}</strong> — {e[`paso${p}`]}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-slate-300">{e.descargo}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/registro" className="fintech-btn fintech-btn-primary inline-flex min-h-11 items-center px-4 py-2.5 text-sm font-semibold">{e.registroCta}</Link>
          <Link href="/herramientas/precio-venta" className="inline-flex min-h-11 items-center rounded-full border border-slate-600 px-4 py-2.5 text-sm font-medium">{e.precioVentaCta}</Link>
        </div>
      </section>
    </div>
  );
}
