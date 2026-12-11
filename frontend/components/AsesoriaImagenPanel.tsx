"use client";

import { useMemo, useRef, useState } from "react";
import { useLanguage } from "../lib/i18n";
import {
  DRAPING_PAIRS,
  OUTFIT_PHOTOS,
  OUTFIT_STYLES,
  POOL,
  SUBTYPES,
  buildOutfit,
  classify,
  type Contraste,
  type Croma,
  type OutfitStyle,
  type Subtype,
  type Temp,
  type Valor,
  type Variables,
} from "../lib/colorimetria";

type Step = "foto" | "variables" | "draping" | "resultado" | "metodo";

const STEPS: Step[] = ["foto", "variables", "draping", "resultado", "metodo"];

function Swatch({
  poolKey,
  lang,
  big,
}: {
  poolKey: string;
  lang: "es" | "en";
  big?: boolean;
}) {
  const c = POOL[poolKey];
  const [copied, setCopied] = useState(false);
  if (!c) return null;
  const name = lang === "es" ? c.nameEs : c.nameEn;
  return (
    <button
      type="button"
      onClick={() => {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(c.hex).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          });
        }
      }}
      title={`${name} · ${c.hex}`}
      aria-label={`${name} ${c.hex}`}
      className={`group flex flex-col items-start gap-1 rounded-lg border border-slate-700/70 bg-slate-900/50 p-2 text-left transition-colors hover:border-slate-500 ${big ? "min-h-[7rem]" : ""}`}
    >
      <span
        aria-hidden="true"
        className={`w-full rounded-md border border-white/10 ${big ? "h-16" : "h-10"}`}
        style={{ backgroundColor: c.hex }}
      />
      <span className="text-xs font-semibold text-slate-100">{name}</span>
      <span className="font-mono text-[11px] text-slate-400">
        {copied ? "✓ " : ""}
        {c.hex}
      </span>
    </button>
  );
}

export function AsesoriaImagenPanel() {
  const { t, lang } = useLanguage();
  const d = t.asesoriaImagen;
  const [step, setStep] = useState<Step>("foto");
  const [photo, setPhoto] = useState<string | null>(null);
  const [vars, setVars] = useState<Variables>({ temp: null, valor: null, croma: null, contraste: null });
  const [pairId, setPairId] = useState(DRAPING_PAIRS[0].id);
  const [style, setStyle] = useState<OutfitStyle>("casual");
  const fileRef = useRef<HTMLInputElement>(null);

  const complete = vars.temp && vars.valor && vars.croma && vars.contraste;
  const subtype: Subtype | null = useMemo(
    () =>
      complete
        ? SUBTYPES[classify(vars as Required<Variables>)]
        : null,
    [complete, vars],
  );
  const pair = DRAPING_PAIRS.find((p) => p.id === pairId) ?? DRAPING_PAIRS[0];
  const outfit = subtype ? buildOutfit(subtype, style) : null;

  const onFile = (f: File | undefined) => {
    if (!f || !f.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(f); // Solo en memoria del navegador: nunca se sube.
  };

  const setVar = (key: keyof Variables, value: Temp | Valor | Croma | Contraste) =>
    setVars((prev) => ({ ...prev, [key]: value }));

  const stepLabel: Record<Step, string> = {
    foto: d.stepFoto,
    variables: d.stepVariables,
    draping: d.stepDraping,
    resultado: d.stepResultado,
    metodo: d.stepMetodo,
  };

  const varQ = (
    key: "temp" | "valor" | "croma" | "contraste",
    title: string,
    desc: string,
    aLabel: string,
    aDesc: string,
    bLabel: string,
    bDesc: string,
    aVal: Temp | Valor | Croma | Contraste,
    bVal: Temp | Valor | Croma | Contraste,
  ) => (
    <fieldset className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <legend className="px-1 text-sm font-bold text-slate-100">{title}</legend>
      <p className="mb-3 text-sm text-slate-400">{desc}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            { v: aVal, label: aLabel, desc: aDesc },
            { v: bVal, label: bLabel, desc: bDesc },
          ] as const
        ).map((opt) => {
          const active = vars[key] === opt.v;
          return (
            <button
              key={opt.label}
              type="button"
              aria-pressed={active}
              onClick={() => setVar(key, opt.v)}
              className={
                active
                  ? "rounded-lg bg-sky-700 px-4 py-3 text-left text-sm font-semibold text-white shadow-sm ring-1 ring-inset ring-sky-500/50"
                  : "rounded-lg border border-slate-700/70 bg-slate-900/50 px-4 py-3 text-left text-sm font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-800/80 hover:text-slate-100"
              }
            >
              {opt.label}
              <span className={`mt-1 block text-xs font-normal leading-relaxed ${active ? "text-sky-100/90" : "text-slate-400"}`}>
                {opt.desc}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );

  return (
    <div className="space-y-6">
      {/* Nota gratuita + privacidad */}
      <p role="status" className="rounded-xl border border-emerald-700/60 bg-emerald-500/10 px-4 py-3 text-sm leading-relaxed text-emerald-300">
        {d.freeNote}
      </p>

      {/* Pasos */}
      <nav aria-label={d.pageTitle} className="flex flex-wrap gap-2 print:hidden">
        {STEPS.map((s) => {
          const active = step === s;
          const disabled = s === "resultado" && !complete;
          return (
            <button
              key={s}
              type="button"
              disabled={disabled}
              onClick={() => setStep(s)}
              className={
                active
                  ? "rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm ring-1 ring-inset ring-teal-500/50"
                  : "rounded-lg border border-slate-700/70 bg-slate-900/50 px-4 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-800/80 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              }
            >
              {stepLabel[s]}
            </button>
          );
        })}
      </nav>

      {/* PASO 1 · FOTO */}
      {step === "foto" && (
        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-slate-100">{d.fotoTitle}</h2>
          <p className="text-sm leading-relaxed text-slate-400">{d.fotoDesc}</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          {photo ? (
            <div className="flex flex-col items-start gap-3 sm:flex-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" className="max-h-72 w-auto max-w-full rounded-xl border border-slate-700 object-contain" />
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-lg border border-slate-700/70 bg-slate-900/50 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800/80"
                >
                  {d.fotoChange}
                </button>
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className="rounded-lg border border-slate-700/70 bg-slate-900/50 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800/80"
                >
                  {d.fotoRemove}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex min-h-[10rem] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/40 px-4 py-6 text-sm font-semibold text-slate-300 transition-colors hover:border-teal-500/60 hover:text-teal-200"
            >
              <span aria-hidden="true" className="text-2xl">↑</span>
              {d.fotoUpload}
              <span className="text-xs font-normal text-slate-400">{d.fotoNone}</span>
            </button>
          )}
          <p className="text-xs leading-relaxed text-slate-500">{d.fotoPrivacy}</p>
          <p className="text-xs leading-relaxed text-slate-500">{d.fotoTip}</p>
          <p className="text-xs leading-relaxed text-slate-500">{d.fotoNeed}</p>
          <div className="print:hidden">
            <button
              type="button"
              onClick={() => setStep("variables")}
              className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm ring-1 ring-inset ring-teal-500/50"
            >
              {d.nextBtn} →
            </button>
          </div>
        </section>
      )}

      {/* PASO 2 · VARIABLES */}
      {step === "variables" && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-100">{d.varTitle}</h2>
          <p className="text-sm leading-relaxed text-slate-400">{d.varDesc}</p>
          {varQ("temp", d.qTemp, d.qTempDesc, d.qTempA, d.qTempADesc, d.qTempB, d.qTempBDesc, "warm", "cool")}
          {varQ("valor", d.qValor, d.qValorDesc, d.qValorA, d.qValorADesc, d.qValorB, d.qValorBDesc, "light", "deep")}
          {varQ("croma", d.qCroma, d.qCromaDesc, d.qCromaA, d.qCromaADesc, d.qCromaB, d.qCromaBDesc, "bright", "muted")}
          {varQ("contraste", d.qContraste, d.qContrasteDesc, d.qContrasteA, d.qContrasteADesc, d.qContrasteB, d.qContrasteBDesc, "high", "low")}
          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={() => setStep("foto")}
              className="rounded-lg border border-slate-700/70 bg-slate-900/50 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800/80"
            >
              ← {d.backBtn}
            </button>
            <button
              type="button"
              onClick={() => setStep("draping")}
              className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm ring-1 ring-inset ring-teal-500/50"
            >
              {d.nextBtn} →
            </button>
            <button
              type="button"
              disabled={!complete}
              onClick={() => setStep("resultado")}
              className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm ring-1 ring-inset ring-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {d.seeResultBtn}
            </button>
          </div>
          {!complete && <p role="status" className="text-sm text-slate-400">{d.varIncomplete}</p>}
        </section>
      )}

      {/* PASO 3 · DRAPING */}
      {step === "draping" && (
        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-slate-100">{d.drapingTitle}</h2>
          <p className="text-sm leading-relaxed text-slate-400">{d.drapingDesc}</p>
          <div className="flex flex-wrap gap-2 print:hidden" role="group" aria-label={d.drapingTitle}>
            {DRAPING_PAIRS.map((p) => {
              const a = POOL[p.a];
              const b = POOL[p.b];
              const active = pairId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPairId(p.id)}
                  className={
                    active
                      ? "flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white ring-1 ring-inset ring-teal-500/50"
                      : "flex items-center gap-2 rounded-lg border border-slate-700/70 bg-slate-900/50 px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800/80"
                  }
                >
                  <span aria-hidden="true" className="inline-block h-4 w-4 rounded-full border border-white/20" style={{ backgroundColor: a.hex }} />
                  <span aria-hidden="true" className="inline-block h-4 w-4 rounded-full border border-white/20" style={{ backgroundColor: b.hex }} />
                  {lang === "es" ? a.nameEs : a.nameEn} / {lang === "es" ? b.nameEs : b.nameEn}
                </button>
              );
            })}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" className="max-h-80 w-full rounded-xl border border-slate-700 object-contain" />
              ) : (
                <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-400">{d.drapingNoPhoto}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Swatch poolKey={pair.a} lang={lang} big />
              <Swatch poolKey={pair.b} lang={lang} big />
            </div>
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            {d[pair.hintKey as keyof typeof d] as string}
          </p>
          <p className="text-sm font-semibold text-teal-200">{d.drapingLook}</p>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={() => setStep("variables")}
              className="rounded-lg border border-slate-700/70 bg-slate-900/50 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800/80"
            >
              ← {d.backBtn}
            </button>
            <button
              type="button"
              disabled={!complete}
              onClick={() => setStep("resultado")}
              className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm ring-1 ring-inset ring-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {d.seeResultBtn}
            </button>
          </div>
          {!complete && <p role="status" className="text-sm text-slate-400">{d.varIncomplete}</p>}
        </section>
      )}

      {/* PASO 4 · RESULTADO */}
      {step === "resultado" && (
        <section className="space-y-6">
          <h2 className="text-lg font-bold text-slate-100">{d.resultTitle}</h2>
          {!subtype ? (
            <p role="status" className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-sm text-slate-400">
              {d.varIncomplete}{" "}
              <button type="button" onClick={() => setStep("variables")} className="font-semibold text-teal-200 underline">
                {d.stepVariables}
              </button>
            </p>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-slate-400">{d.resultDesc}</p>
              <div className="rounded-xl border border-teal-700/60 bg-teal-500/10 p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-300">{d.resultSeason}</p>
                <p className="mt-1 text-2xl font-bold text-slate-100">
                  {lang === "es" ? subtype.nameEs : subtype.nameEn}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">
                  {lang === "es" ? subtype.descEs : subtype.descEn}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <div className="rounded-lg bg-slate-900/60 px-3 py-2">
                    <dt className="text-xs text-slate-400">{d.resultTemp}</dt>
                    <dd className="font-semibold text-slate-100">{subtype.temp === "warm" ? d.tempWarm : d.tempCool}</dd>
                  </div>
                  <div className="rounded-lg bg-slate-900/60 px-3 py-2">
                    <dt className="text-xs text-slate-400">{d.resultValor}</dt>
                    <dd className="font-semibold text-slate-100">{vars.valor === "light" ? d.valorLight : d.valorDeep}</dd>
                  </div>
                  <div className="rounded-lg bg-slate-900/60 px-3 py-2">
                    <dt className="text-xs text-slate-400">{d.resultCroma}</dt>
                    <dd className="font-semibold text-slate-100">{vars.croma === "bright" ? d.cromaBright : d.cromaMuted}</dd>
                  </div>
                  <div className="rounded-lg bg-slate-900/60 px-3 py-2">
                    <dt className="text-xs text-slate-400">{d.resultContraste}</dt>
                    <dd className="font-semibold text-slate-100">{vars.contraste === "high" ? d.contrastHigh : d.contrastLow}</dd>
                  </div>
                </dl>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-100">{d.paletteTitle}</h3>
                <p className="mb-3 text-sm text-slate-400">{d.paletteDesc}</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                  {subtype.palette.map((k) => (
                    <Swatch key={k} poolKey={k} lang={lang} />
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-100">{d.avoidTitle}</h3>
                <p className="mb-3 text-sm text-slate-400">{d.avoidDesc}</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {subtype.avoid.map((k) => (
                    <Swatch key={k} poolKey={k} lang={lang} />
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-100">{d.outfitsTitle}</h3>
                <p className="mb-3 text-sm text-slate-400">{d.outfitsDesc}</p>
                <div className="mb-3 flex flex-wrap gap-2 print:hidden" role="group" aria-label={d.outfitsTitle}>
                  {OUTFIT_STYLES.map((s) => {
                    const key = `style${s[0].toUpperCase()}${s.slice(1)}` as keyof typeof d;
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={style === s}
                        onClick={() => setStyle(s)}
                        className={
                          style === s
                            ? "rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white ring-1 ring-inset ring-teal-500/50"
                            : "rounded-lg border border-slate-700/70 bg-slate-900/50 px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800/80"
                        }
                      >
                        {d[key] as string}
                      </button>
                    );
                  })}
                </div>
                {outfit && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                    <p className="mb-3 text-sm leading-relaxed text-slate-300">
                      {d[`style${style[0].toUpperCase()}${style.slice(1)}Note` as keyof typeof d] as string}
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div>
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{d.outfitTop}</p>
                        <Swatch poolKey={outfit.top} lang={lang} />
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{d.outfitBottom}</p>
                        <Swatch poolKey={outfit.bottom} lang={lang} />
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{d.outfitShoes}</p>
                        <Swatch poolKey={outfit.shoes} lang={lang} />
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{d.outfitAccessory}</p>
                        <Swatch poolKey={outfit.accessory} lang={lang} />
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-400">
                      {subtype.temp === "warm" ? d.hairWarm : d.hairCool}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">
                      {subtype.temp === "warm" ? d.makeupWarm : d.makeupCool}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-100">{d.outfitsRecTitle}</h3>
                <p className="mb-3 text-sm text-slate-400">{d.outfitsRecDesc}</p>
                <p className="mb-3 rounded-lg border border-amber-700/60 bg-amber-500/10 px-3 py-2 text-sm leading-relaxed text-amber-100/90">
                  {d.outfitsRecNote}
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {OUTFIT_STYLES.map((s) => {
                    const o = buildOutfit(subtype, s);
                    const styleKey = `style${s[0].toUpperCase()}${s.slice(1)}` as keyof typeof d;
                    const pieces = [
                      { label: d.outfitTop, key: o.top },
                      { label: d.outfitBottom, key: o.bottom },
                      { label: d.outfitShoes, key: o.shoes },
                      { label: d.outfitAccessory, key: o.accessory },
                    ];
                    return (
                      <article key={s} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={OUTFIT_PHOTOS[s]}
                          alt={`${d.photoAlt}: ${d[styleKey] as string}`}
                          loading="lazy"
                          className="h-56 w-full object-cover"
                        />
                        <div className="space-y-3 p-4">
                          <h4 className="text-sm font-bold text-slate-100">{d[styleKey] as string}</h4>
                          <div className="grid grid-cols-2 gap-2">
                            {pieces.map((p) => (
                              <div key={p.label}>
                                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{p.label}</p>
                                <Swatch poolKey={p.key} lang={lang} />
                              </div>
                            ))}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-slate-500">{d.photosCredit}</p>
              </div>

              <div className="flex flex-wrap gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm ring-1 ring-inset ring-emerald-500/50"
                >
                  {d.printBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVars({ temp: null, valor: null, croma: null, contraste: null });
                    setPhoto(null);
                    setStep("foto");
                  }}
                  className="rounded-lg border border-slate-700/70 bg-slate-900/50 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800/80"
                >
                  {d.restartBtn}
                </button>
              </div>
              <p className="text-xs text-slate-500 print:hidden">{d.printHint}</p>
            </>
          )}
        </section>
      )}

      {/* MÉTODO */}
      {step === "metodo" && (
        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-slate-100">{d.methodTitle}</h2>
          <p className="text-sm leading-relaxed text-slate-400">{d.methodDesc}</p>
          <ul className="space-y-2 text-sm leading-relaxed text-slate-300">
            <li>· {d.methodItten}</li>
            <li>· {d.methodDorr}</li>
            <li>· {d.methodJackson}</li>
            <li>· {d.methodKorea}</li>
          </ul>
          <h3 className="text-base font-bold text-slate-100">{d.methodRuleTitle}</h3>
          <p className="text-sm leading-relaxed text-slate-400">{d.methodRuleDesc}</p>
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-300">
                  <th className="px-3 py-2">{d.resultTemp}</th>
                  <th className="px-3 py-2">{d.resultValor}</th>
                  <th className="px-3 py-2">{d.resultCroma}</th>
                  <th className="px-3 py-2">{d.resultContraste}</th>
                  <th className="px-3 py-2">{d.resultSeason}</th>
                </tr>
              </thead>
              <tbody className="text-slate-400">
                {(
                  [
                    ["warm", "light", "bright", "low", "lightSpring"],
                    ["warm", "deep", "bright", "low", "trueSpring"],
                    ["warm", "—", "bright", "high", "brightSpring"],
                    ["warm", "light", "muted", "—", "softAutumn"],
                    ["warm", "deep", "muted", "low", "trueAutumn"],
                    ["warm", "deep", "muted", "high", "deepAutumn"],
                    ["cool", "light", "muted", "low", "lightSummer"],
                    ["cool", "deep", "muted", "low", "trueSummer"],
                    ["cool", "—", "muted", "high", "softSummer"],
                    ["cool", "deep", "bright", "low", "trueWinter"],
                    ["cool", "deep", "bright", "high", "deepWinter"],
                    ["cool", "light", "bright", "—", "brightWinter"],
                  ] as const
                ).map(([temp, valor, croma, contraste, id]) => {
                  const st = SUBTYPES[id];
                  return (
                    <tr key={id} className="border-b border-slate-800/60 last:border-0">
                      <td className="px-3 py-2">{temp === "warm" ? d.tempWarm : d.tempCool}</td>
                      <td className="px-3 py-2">{valor === "—" ? "—" : valor === "light" ? d.valorLight : d.valorDeep}</td>
                      <td className="px-3 py-2">{croma === "bright" ? d.cromaBright : d.cromaMuted}</td>
                      <td className="px-3 py-2">{contraste === "—" ? "—" : contraste === "high" ? d.contrastHigh : d.contrastLow}</td>
                      <td className="px-3 py-2 font-semibold text-slate-200">{lang === "es" ? st.nameEs : st.nameEn}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="rounded-xl border border-amber-700/60 bg-amber-500/10 px-4 py-3">
            <h3 className="text-sm font-bold text-amber-200">{d.honestTitle}</h3>
            <p className="mt-1 text-sm leading-relaxed text-amber-100/90">{d.honestBody}</p>
          </div>
        </section>
      )}
    </div>
  );
}
