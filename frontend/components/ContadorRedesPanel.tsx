"use client";

// Herramienta pública /herramientas/contador-redes (2026-12-11):
// caracteres, palabras, hashtags y menciones en vivo. Los límites
// por red son los públicos habituales, etiquetados como referencia
// que puede cambiar; el conteo es exacto sobre el texto del usuario.
// 100 % navegador: el texto no se guarda ni se envía.
import { useMemo, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { UpsellRegistro } from "./UpsellRegistro";
import { contarTexto } from "../lib/herramientasNuevas";
import { CajaResultado, fmtNum, inputClass } from "./herramientasUi";

// Límites públicos habituales (referencia, pueden cambiar).
const LIMITES: { red: string; limite: number }[] = [
  { red: "X", limite: 280 },
  { red: "Instagram", limite: 2200 },
  { red: "TikTok", limite: 2200 },
  { red: "LinkedIn", limite: 3000 },
];

export function ContadorRedesPanel() {
  const { t, lang } = useLanguage();
  const h = t.herramientas;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [texto, setTexto] = useState("");
  const conteo = useMemo(() => contarTexto(texto), [texto]);

  const cifras: { label: string; valor: number }[] = [
    { label: h.contadorRedesCaracteres, valor: conteo.caracteres },
    { label: h.contadorRedesSinEspacios, valor: conteo.sinEspacios },
    { label: h.contadorRedesPalabras, valor: conteo.palabras },
    { label: h.contadorRedesLineas, valor: conteo.lineas },
    { label: h.contadorRedesHashtags, valor: conteo.hashtags.length },
    { label: h.contadorRedesMenciones, valor: conteo.menciones.length },
  ];

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <label htmlFor="cr-texto" className="text-xs text-slate-400">
        {h.contadorRedesTexto}
      </label>
      <textarea
        id="cr-texto"
        data-no-swipe
        className={`${inputClass} min-h-[128px] resize-y`}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={h.contadorRedesTextoAyuda}
        rows={5}
      />

      <CajaResultado titulo={h.nuevaResultado}>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {cifras.map((c) => (
            <div key={c.label} className="rounded-lg border border-slate-800 bg-fintech-header px-3 py-2.5">
              <dt className="text-xs text-slate-500">{c.label}</dt>
              <dd className="text-lg font-bold tabular-nums text-slate-100">
                {fmtNum(c.valor, locale)}
              </dd>
            </div>
          ))}
        </dl>

        {conteo.hashtags.length > 0 ? (
          <p className="mt-3 flex flex-wrap gap-1.5">
            {conteo.hashtags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300"
              >
                {tag}
              </span>
            ))}
          </p>
        ) : (
          <p className="mt-3 text-xs text-slate-500">{h.contadorRedesSinHashtags}</p>
        )}

        <h3 className="mb-1 mt-5 text-sm font-semibold text-slate-100">
          {h.contadorRedesLimitesTitulo}
        </h3>
        <ul className="divide-y divide-slate-800">
          {LIMITES.map(({ red, limite }) => {
            const dentro = conteo.caracteres <= limite;
            return (
              <li key={red} className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
                <span className="text-slate-400">{red}</span>
                <span className={`tabular-nums font-semibold ${dentro ? "text-emerald-400" : "text-amber-300"}`}>
                  {fmtNum(conteo.caracteres, locale)} / {fmtNum(limite, locale)}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          {h.contadorRedesLimitesNota}
        </p>
      </CajaResultado>

      <UpsellRegistro toolId="contador-redes" ready={texto.trim().length > 0} nextPath="/herramientas/contador-redes" />
      <p className="mt-4 text-xs text-slate-500">{h.nuevaNotaNavegador}</p>
    </div>
  );
}
