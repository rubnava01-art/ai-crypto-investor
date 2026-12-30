"use client";

// Dropshipping: ángulos y márgenes (2026-12-30). Plantillas en el
// navegador, sin IA en vivo ni promesas de ventas. Envío y garantía
// solo aparecen si el usuario los confirma y los escribe.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { calcularDrop, textosDrop } from "../lib/dropshippingIa";
import { inputClass } from "./herramientasUi";

const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const card = "rounded-2xl border border-slate-800 bg-[#0d1424] p-5";
const goldBtn =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-[#d4af37] px-5 py-2.5 text-sm font-bold text-black hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]/60";
const ghostBtn =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-slate-600 px-4 py-2.5 text-sm font-medium text-slate-100 hover:border-[#d4af37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]/60";

export function DropshippingIaPanel() {
  const { t, lang } = useLanguage();
  const e = t.dropshippingIa;
  const [producto, setProducto] = useState(lang === "en" ? "Kitchen organizer" : "Organizador de cocina");
  const [nicho, setNicho] = useState(lang === "en" ? "home organization" : "organización del hogar");
  const [mercado, setMercado] = useState("USA (EN/ES)");
  const [costo, setCosto] = useState(8);
  const [envio, setEnvio] = useState(3);
  const [precio, setPrecio] = useState(29.99);
  const [envioDias, setEnvioDias] = useState("");
  const [garantia, setGarantia] = useState(0);
  const [copiado, setCopiado] = useState("");

  const datos = useMemo(() => ({
    producto, nicho, mercado, costoProveedor: costo, envioUnidad: envio,
    precioVenta: precio, envioDias, garantiaDias: garantia,
  }), [producto, nicho, mercado, costo, envio, precio, envioDias, garantia]);
  const r = useMemo(() => calcularDrop(datos), [datos]);
  const textos = useMemo(() => textosDrop(lang, datos), [lang, datos]);

  const copiar = async (id: string, texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(id);
    } catch {
      setCopiado("");
    }
  };
  const texto = (label: string, valor: string, set: (s: string) => void, ph = "") => (
    <label className="text-sm text-slate-200">{label}
      <input value={valor} placeholder={ph} onChange={(ev) => set(ev.target.value)}
        className={`${inputClass} mt-1 w-full`} />
    </label>
  );
  const numero = (label: string, valor: number, set: (n: number) => void) => (
    <label className="text-sm text-slate-200">{label}
      <input type="number" min={0} step="any" value={valor}
        onChange={(ev) => set(Math.max(0, Number(ev.target.value) || 0))}
        className={`${inputClass} mt-1 w-full`} />
    </label>
  );

  const copyCompleto = [
    textos.copy.headline, textos.copy.subheadline, "",
    ...textos.copy.bullets.map((b) => `- ${b}`), "",
    ...textos.copy.faqs.flatMap((f) => [f.q, f.a, ""]),
  ].join("\n").trim();

  const viabilidadColor =
    r.viabilidad === "optimo" ? "bg-emerald-400" : r.viabilidad === "aceptable" ? "bg-amber-300" : "bg-red-400";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#d4af37]/50 bg-[#0d1424] p-5">
        <h2 className="text-lg font-semibold text-slate-50">{e.honestoTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{e.honestoDesc}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold text-slate-50">{e.formTitle}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {texto(e.productoLabel, producto, setProducto)}
          {texto(e.nichoLabel, nicho, setNicho)}
          {texto(e.mercadoLabel, mercado, setMercado)}
          {numero(e.costoLabel, costo, setCosto)}
          {numero(e.envioLabel, envio, setEnvio)}
          {numero(e.precioLabel, precio, setPrecio)}
          {texto(e.envioDiasLabel, envioDias, setEnvioDias, e.envioDiasPh)}
          {numero(e.garantiaLabel, garantia, setGarantia)}
        </div>
      </section>

      <section className={card} aria-live="polite">
        <h2 className="text-lg font-semibold text-slate-50">{e.metricasTitle}</h2>
        <p className="mt-2 font-semibold text-slate-50">{e[`viabilidad_${r.viabilidad}`]}</p>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-800" role="img" aria-label={e.margen}>
          <div className={`h-full ${viabilidadColor}`} style={{ width: `${Math.min(100, Math.max(0, r.margenPct))}%` }} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [e.contribucion, money(r.contribucion)],
            [e.margen, `${r.margenPct.toFixed(1)}%`],
            [e.cpa, money(r.cpaMaximo)],
            [e.roas, r.roasEquilibrio === null ? "—" : `${r.roasEquilibrio.toFixed(2)}x`],
            [e.multiplicador, r.multiplicador === null ? "—" : `${r.multiplicador.toFixed(2)}x`],
            [e.costoUnidad, money(r.costoUnidad)],
            [e.comision, money(r.comisionPasarela)],
          ].map(([label, valor]) => (
            <div key={label} className="rounded-xl border border-slate-800 bg-[#070b14] p-4">
              <p className="text-sm text-slate-400">{label}</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-50">{valor}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate-400">{e.viabilidadNota}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold text-slate-50">{e.bundlesTitle}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {r.bundles.map((b) => (
            <article key={b.cantidad} className="rounded-xl border border-slate-800 bg-[#070b14] p-4">
              <h3 className="font-semibold text-slate-50">
                {b.cantidad}x {e.bundleUnidad}
                {b.descuentoPct > 0 ? ` · -${b.descuentoPct}%` : ""}
              </h3>
              <p className="mt-2 text-sm text-slate-300">{e.bundlePrecio}: <strong className="text-slate-50">{money(b.precioTotal)}</strong></p>
              <p className="text-sm text-slate-300">{e.bundleContribucion}: <strong className="text-[#d4af37]">{money(b.contribucion)}</strong></p>
            </article>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold text-slate-50">{e.angulosTitle}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {textos.angles.map((a) => (
            <article key={a.title} className="rounded-xl border border-slate-800 bg-[#070b14] p-4">
              <h3 className="font-semibold text-slate-50">{a.title}</h3>
              <p className="mt-2 text-sm text-slate-200">{a.hook}</p>
              <p className="mt-1 text-sm text-slate-400">{a.pain}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-50">{e.copyTitle}</h2>
          <button type="button" onClick={() => copiar("copy", copyCompleto)} className={ghostBtn}>
            {copiado === "copy" ? e.copiado : e.copiarCopy}
          </button>
        </div>
        <h3 className="mt-4 text-xl font-bold text-slate-50">{textos.copy.headline}</h3>
        <p className="mt-1 text-slate-300">{textos.copy.subheadline}</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-200">
          {textos.copy.bullets.map((b) => <li key={b}>{b}</li>)}
        </ul>
        <div className="mt-4 space-y-3">
          {textos.copy.faqs.map((f) => (
            <div key={f.q}>
              <p className="font-semibold text-slate-50">{f.q}</p>
              <p className="text-sm text-slate-300">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold text-slate-50">{e.guionesTitle}</h2>
        <div className="mt-4 grid gap-3">
          {textos.scripts.map((s, i) => (
            <article key={s} className="rounded-xl border border-slate-800 bg-[#070b14] p-4">
              <p className="text-sm leading-relaxed text-slate-200">{s}</p>
              <button type="button" onClick={() => copiar(`script${i}`, s)} className={`${ghostBtn} mt-3`}>
                {copiado === `script${i}` ? e.copiado : e.copiar}
              </button>
            </article>
          ))}
        </div>
        <h2 className="mt-6 text-lg font-semibold text-slate-50">{e.promptsTitle}</h2>
        <div className="mt-4 grid gap-3">
          {textos.prompts.map((p, i) => (
            <article key={p} className="rounded-xl border border-slate-800 bg-[#070b14] p-4">
              <p className="text-sm leading-relaxed text-slate-200">{p}</p>
              <button type="button" onClick={() => copiar(`prompt${i}`, p)} className={`${ghostBtn} mt-3`}>
                {copiado === `prompt${i}` ? e.copiado : e.copiar}
              </button>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-400">{e.descargo}</p>
        <div className="mt-4">
          <Link href="/registro" className={goldBtn}>{e.registroCta}</Link>
        </div>
      </section>
    </div>
  );
}
