"use client";

// Estrategia de camisetas (2026-12-30): 3 tacticas con calculadora
// honesta en el navegador. Cifras de ejemplo editables; sin promesas.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { fotoCredito, preventa, talonario } from "../lib/camisetas";
import { CampoNumero, fmtUsd } from "./herramientasUi";

const num = (s: string) => {
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

function Fila({ label, valor, fuerte }: { label: string; valor: string; fuerte?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-slate-800 py-2 last:border-0">
      <span className="text-sm text-slate-300">{label}</span>
      <span className={`tabular-nums ${fuerte ? "text-lg font-bold text-amber-200" : "font-semibold text-slate-100"}`}>{valor}</span>
    </div>
  );
}

export function CamisetasPanel() {
  const { t } = useLanguage();
  const e = t.camisetas;
  const [precio, setPrecio] = useState("25");
  const [costo, setCosto] = useState("8");
  const [credito, setCredito] = useState("10");
  const [fee, setFee] = useState("3");
  const [meta, setMeta] = useState("50");
  const [precioPre, setPrecioPre] = useState("30");

  const base = { precio: num(precio), costo: num(costo), feePct: num(fee) };
  const foto = useMemo(() => fotoCredito({ ...base, credito: num(credito) }), [precio, costo, credito, fee]);
  const pre = useMemo(
    () => preventa({ precio: num(precioPre), costo: num(costo), meta: num(meta), feePct: num(fee) }),
    [precioPre, costo, meta, fee],
  );
  const tal = useMemo(
    () => talonario({ ...base, vale: num(credito), pagoNegocio: 3, vales: 20 }),
    [precio, costo, credito, fee],
  );

  const card = "rounded-2xl border border-slate-700/70 bg-slate-900/60 p-5";
  return (
    <div className="space-y-6">
      <section className={card}>
        <h2 className="text-lg font-semibold">{e.tusNumeros}</h2>
        <p className="mt-1 text-sm text-slate-300">{e.tusNumerosDesc}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CampoNumero id="cam-precio" label={e.precio} value={precio} onChange={setPrecio} />
          <CampoNumero id="cam-costo" label={e.costo} value={costo} onChange={setCosto} />
          <CampoNumero id="cam-credito" label={e.credito} value={credito} onChange={setCredito} />
          <CampoNumero id="cam-fee" label={e.fee} value={fee} onChange={setFee} />
        </div>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">{e.t1Title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{e.t1Desc}</p>
        <div className="mt-3">
          <Fila label={e.margenSinFoto} valor={fmtUsd(foto.margenSinFoto)} />
          <Fila label={e.segundaPone} valor={fmtUsd(foto.segundaClientePone)} />
          <Fila label={e.margenConFoto} valor={fmtUsd(foto.margenConFoto)} fuerte />
          <Fila label={e.costoMaximo} valor={fmtUsd(foto.costoMaximo)} />
        </div>
        <p className="mt-3 text-sm text-slate-400">{e.t1Regla}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">{e.t2Title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{e.t2Desc}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <CampoNumero id="cam-precio-pre" label={e.precioPre} value={precioPre} onChange={setPrecioPre} />
          <CampoNumero id="cam-meta" label={e.meta} value={meta} onChange={setMeta} />
        </div>
        <div className="mt-3">
          <Fila label={e.entra} valor={fmtUsd(pre.entra)} />
          <Fila label={e.fabricar} valor={fmtUsd(pre.fabricar)} />
          <Fila label={e.fees} valor={fmtUsd(pre.fees)} />
          <Fila label={e.queda} valor={fmtUsd(pre.queda)} fuerte />
        </div>
        <p className="mt-3 text-sm text-slate-400">{e.t2Regla}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">{e.t3Title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{e.t3Desc}</p>
        <div className="mt-3">
          <Fila label={e.clientePone} valor={fmtUsd(tal.clientePone)} />
          <Fila label={e.margenCamiseta} valor={fmtUsd(tal.margenPorCamiseta)} fuerte />
          <Fila label={e.negocioPaga} valor={fmtUsd(tal.talonarioNegocioPaga)} />
          <Fila label={e.margenTalonario} valor={fmtUsd(tal.margenTalonarioCompleto)} />
        </div>
        <p className="mt-3 text-sm text-slate-400">{e.t3Regla}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">{e.honestoTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{e.honestoDesc}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/contacto" className="inline-flex min-h-11 items-center rounded-full bg-amber-300 px-5 py-2.5 text-sm font-bold text-slate-900">
            {e.ctaContacto}
          </Link>
          <Link href="/registro" className="inline-flex min-h-11 items-center rounded-full border border-slate-600 px-5 py-2.5 text-sm font-semibold text-slate-100">
            {e.ctaRegistro}
          </Link>
        </div>
      </section>
    </div>
  );
}
