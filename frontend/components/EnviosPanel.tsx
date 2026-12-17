"use client";

// Módulo Envíos — Fase 2, Nivel 1 (2026-11-25): SIMULACIÓN.
// Calculadora comparativa (ejemplo) + guía USDC→Bitso→SPEI +
// selector de cobro + formulario demostrativo con seguimiento simulado.
// Todo se calcula en el navegador (lib/envios.ts): sin llamadas a APIs,
// sin backend, sin guardar nada (ni localStorage, ni cookies, ni
// servidor). Las cifras son EJEMPLOS del informe de investigación del
// 25-11-2026, con tipo de cambio fijo de ejemplo 17,00 MXN/USD.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { UpsellRegistro } from "./UpsellRegistro";
import {
  ENVIOS_ENLACES,
  ENVIOS_ESTADOS,
  ENVIOS_FX_EJEMPLO,
  ENVIOS_MONTO_EJEMPLO,
  avanzarSeguimiento,
  calcularRutas,
  crearSeguimientoEjemplo,
  estadoActual,
  mejorRuta,
  montoValido,
  type BancoDestino,
  type MetodoCobro,
  type RutaEnvio,
  type RutaId,
  type RutaNoDisponible,
  type SeguimientoEjemplo,
} from "../lib/envios";

const fmtUsd = (n: number, locale: string) =>
  n.toLocaleString(locale, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtMxn = (n: number, locale: string) =>
  n.toLocaleString(locale, { style: "currency", currency: "MXN", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtFx = (n: number, locale: string) =>
  n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function SectionCard({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-label={title}
      className="scroll-mt-24 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
    >
      <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
      {children}
    </section>
  );
}

export function EnviosPanel() {
  const { lang, t } = useLanguage();
  const e = t.envios;
  const locale = lang === "en" ? "en-US" : "es-MX";

  // Calculadora (todo en memoria; nada se guarda).
  const [montoTexto, setMontoTexto] = useState(String(ENVIOS_MONTO_EJEMPLO));
  const [metodoCobro, setMetodoCobro] = useState<MetodoCobro>("banco");
  const [banco, setBanco] = useState<BancoDestino>("otro");
  const monto = Number(montoTexto.replace(",", "."));
  const montoOk = montoValido(monto);
  const rutas: RutaEnvio[] = useMemo(
    () => (montoOk ? calcularRutas(monto, metodoCobro, banco) : []),
    [monto, montoOk, metodoCobro, banco],
  );
  const mejor = montoOk ? mejorRuta(rutas) : null;

  // Formulario demostrativo + seguimiento simulado (memoria local).
  const [nombre, setNombre] = useState("");
  const [rutaElegida, setRutaElegida] = useState<RutaId>("remitly");
  const [seguimiento, setSeguimiento] = useState<SeguimientoEjemplo | null>(null);
  const rutaParaDemo = rutas.find((r) => r.id === rutaElegida);
  const puedeCrear =
    nombre.trim() !== "" && montoOk && rutaParaDemo !== undefined && rutaParaDemo.disponible;

  const motivoTexto: Record<RutaNoDisponible, string> = {
    "sin-efectivo": e.whyNoCashWise,
    "sin-efectivo-usdc": e.whyNoCashUsdc,
    "banco-excluido": e.whyBankExcluded,
  };
  const nombreRuta: Record<RutaId, string> = {
    wise: e.wiseName,
    remitly: e.remitlyName,
    "usdc-bitso": e.usdcName,
  };
  const descRuta: Record<RutaId, string> = {
    wise: e.wiseDesc,
    remitly: e.remitlyDesc,
    "usdc-bitso": e.usdcDesc,
  };
  const notaComision: Record<RutaId, string> = {
    wise: e.wiseFeeNote,
    remitly: metodoCobro === "efectivo" ? e.remitlyFeeEfectivo : e.remitlyFeeBanco,
    "usdc-bitso": e.usdcFeeNote,
  };
  const estadoTexto: Record<(typeof ENVIOS_ESTADOS)[number], string> = {
    creado: e.trackCreated,
    "en-proceso": e.trackProcessing,
    entregado: e.trackDelivered,
  };

  const crearDemo = () => {
    if (!puedeCrear || !rutaParaDemo) return;
    setSeguimiento(
      crearSeguimientoEjemplo({
        destinatario: nombre,
        ruta: rutaElegida,
        metodoCobro,
        montoUsd: monto,
        recibeMxn: rutaParaDemo.recibeMxn,
      }),
    );
  };

  return (
    <div className="space-y-5">
      {/* Avisos permanentes: simulación + ejemplo + corredor. */}
      <div className="flex flex-wrap items-center gap-2" role="note">
        <span className="inline-flex items-center rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
          {e.simBadge}
        </span>
        <span className="inline-flex items-center rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-300">
          {e.exampleBadge}
        </span>
        <span className="text-sm text-slate-400">
          {e.corridorLabel}: <strong className="font-semibold text-slate-200">{e.corridorValue}</strong> ·{" "}
          {e.corridorPending}
        </span>
      </div>

      {/* 1. Calculadora comparativa (ejemplo). */}
      <SectionCard id="envios-calculadora" title={e.calcTitle}>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{e.calcIntro}</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="envios-monto" className="block text-sm font-semibold text-slate-200">
              {e.amountLabel}
            </label>
            <input
              id="envios-monto"
              type="number"
              inputMode="decimal"
              min={1}
              max={10000}
              step="any"
              value={montoTexto}
              onChange={(ev) => setMontoTexto(ev.target.value)}
              placeholder={e.amountPlaceholder}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
            />
            {!montoOk && (
              <p role="status" className="mt-1 text-sm text-amber-300">
                {e.amountError}
              </p>
            )}
          </div>
          <fieldset>
            <legend className="text-sm font-semibold text-slate-200">{e.payoutLabel}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  ["banco", e.payoutBanco],
                  ["efectivo", e.payoutEfectivo],
                ] as [MetodoCobro, string][]
              ).map(([valor, etiqueta]) => (
                <button
                  key={valor}
                  type="button"
                  aria-pressed={metodoCobro === valor}
                  onClick={() => setMetodoCobro(valor)}
                  className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
                    metodoCobro === valor
                      ? "border-blue-500 bg-blue-600 text-white"
                      : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-blue-500/40"
                  }`}
                >
                  {etiqueta}
                </button>
              ))}
            </div>
            {metodoCobro === "banco" && (
              <div className="mt-3">
                <label htmlFor="envios-banco" className="block text-sm font-semibold text-slate-200">
                  {e.bankLabel}
                </label>
                <select
                  id="envios-banco"
                  value={banco}
                  onChange={(ev) => setBanco(ev.target.value as BancoDestino)}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 [&>option]:bg-slate-900"
                >
                  <option value="otro">{e.bankOtro}</option>
                  <option value="banco-azteca">{e.bankAzteca}</option>
                  <option value="bancoppel">{e.bankBancoppel}</option>
                  <option value="caja-popular">{e.bankCajaPopular}</option>
                  <option value="ci-banco">{e.bankCiBanco}</option>
                  <option value="intercam">{e.bankIntercam}</option>
                  <option value="vector">{e.bankVector}</option>
                </select>
                <p className="mt-1 text-sm text-slate-400">{e.bankHint}</p>
              </div>
            )}
          </fieldset>
        </div>

        <p className="mt-4 text-sm text-slate-400">
          {e.fxLabel}: <strong className="font-semibold text-slate-200">{e.fxValue}</strong>
        </p>
        <p className="mt-1 text-sm leading-relaxed text-slate-400">{e.fxNote}</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-400">{e.feeSnapshotNote}</p>

        {montoOk && (
          <>
            <h3 className="mb-2 mt-5 text-sm font-semibold text-zinc-100">{e.routesTitle}</h3>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {rutas.map((ruta) => (
                <article
                  key={ruta.id}
                  aria-label={`${nombreRuta[ruta.id]} — ${
                    ruta.disponible ? e.bestBadge : e.notAvailable
                  }`}
                  className={`flex flex-col rounded-xl border p-4 ${
                    ruta.disponible
                      ? "border-white/10 bg-white/[0.03]"
                      : "border-white/5 bg-white/[0.015] opacity-70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-base font-bold text-slate-50">{nombreRuta[ruta.id]}</h4>
                    {mejor?.id === ruta.id && (
                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                        {e.bestBadge}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">
                    {descRuta[ruta.id]}
                  </p>
                  {ruta.disponible ? (
                    <dl className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">{e.colComision}</dt>
                        <dd className="font-semibold text-slate-200">
                          {ruta.comisionEjemploUsd !== null
                            ? fmtUsd(ruta.comisionEjemploUsd, locale)
                            : `${fmtUsd(ruta.comisionMinEjemploUsd ?? 0, locale)} – ${fmtUsd(
                                ruta.comisionMaxEjemploUsd ?? 0,
                                locale,
                              )}`}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">{e.colTipoCambio}</dt>
                        <dd className="font-semibold text-slate-200">
                          {fmtFx(ruta.tipoCambioEjemplo, locale)} MXN/USD
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">{e.colRecibe}</dt>
                        <dd className="font-bold text-emerald-300">
                          {ruta.recibeMinMxn !== undefined && ruta.recibeMaxMxn !== undefined
                            ? `${fmtMxn(ruta.recibeMinMxn, locale)} – ${fmtMxn(ruta.recibeMaxMxn, locale)}`
                            : fmtMxn(ruta.recibeMxn ?? 0, locale)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">{e.colCobro}</dt>
                        <dd className="font-semibold text-slate-200">
                          {metodoCobro === "banco" ? e.payoutBanco : e.payoutEfectivo}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-3 border-t border-white/10 pt-3 text-sm leading-relaxed text-amber-300/90">
                      {e.notAvailable}
                      {ruta.motivoNoDisponible ? ` — ${motivoTexto[ruta.motivoNoDisponible]}` : ""}
                    </p>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{notaComision[ruta.id]}</p>
                </article>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              {e.exampleBadge} · {e.fxLabel}: {fmtFx(ENVIOS_FX_EJEMPLO, locale)} MXN/USD
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={ENVIOS_ENLACES.wise}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
              >
                {e.calcCtaWise}
              </a>
              <a
                href={ENVIOS_ENLACES.remitly}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-5 py-3 text-sm font-bold text-zinc-100 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
              >
                {e.calcCtaRemitly}
              </a>
              <a
                href={ENVIOS_ENLACES.bitsoFees}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-5 py-3 text-sm font-bold text-zinc-100 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
              >
                {e.calcCtaBitso}
              </a>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">{e.noAffiliateNote}</p>
          </>
        )}
      </SectionCard>

      {/* 2. Guía educativa USDC → Bitso → SPEI. */}
      <SectionCard id="envios-guia" title={e.guideTitle}>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{e.guideIntro}</p>
        <ol className="mt-4 space-y-3">
          {(
            [
              [e.guideStep1Title, e.guideStep1Body],
              [e.guideStep2Title, e.guideStep2Body],
              [e.guideStep3Title, e.guideStep3Body],
              [e.guideStep4Title, e.guideStep4Body],
              [e.guideStep5Title, e.guideStep5Body],
              [e.guideStep6Title, e.guideStep6Body],
            ] as [string, string][]
          ).map(([titulo, cuerpo]) => (
            <li key={titulo} className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm font-semibold text-slate-100">{titulo}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{cuerpo}</p>
            </li>
          ))}
        </ol>
        <div
          role="note"
          className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/[0.07] p-4"
        >
          <p className="text-sm font-semibold text-amber-300">{e.guideWarnTitle}</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">{e.guideWarnBody}</p>
        </div>
      </SectionCard>

      {/* 3. Formulario demostrativo + seguimiento simulado. */}
      <SectionCard id="envios-demo" title={e.demoTitle}>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{e.demoIntro}</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="envios-nombre" className="block text-sm font-semibold text-slate-200">
              {e.demoNameLabel}
            </label>
            <input
              id="envios-nombre"
              type="text"
              autoComplete="off"
              value={nombre}
              onChange={(ev) => setNombre(ev.target.value)}
              placeholder={e.demoNamePlaceholder}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
            />
          </div>
          <div>
            <label htmlFor="envios-ruta" className="block text-sm font-semibold text-slate-200">
              {e.demoRouteLabel}
            </label>
            <select
              id="envios-ruta"
              value={rutaElegida}
              onChange={(ev) => setRutaElegida(ev.target.value as RutaId)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 [&>option]:bg-slate-900"
            >
              {rutas.map((ruta) => (
                <option key={ruta.id} value={ruta.id} disabled={!ruta.disponible}>
                  {nombreRuta[ruta.id]}
                  {ruta.disponible ? "" : ` — ${e.notAvailable}`}
                </option>
              ))}
            </select>
            <p className="mt-1 text-sm text-slate-400">
              {e.demoMethodLabel}: {metodoCobro === "banco" ? e.payoutBanco : e.payoutEfectivo}
            </p>
          </div>
        </div>
        {!puedeCrear && (
          <p role="status" className="mt-3 text-sm text-amber-300">
            {e.demoEmpty}
          </p>
        )}
        <div className="mt-4">
          <button
            type="button"
            disabled={!puedeCrear}
            onClick={crearDemo}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            {e.demoCreate}
          </button>
        </div>

        {seguimiento && (
          <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-slate-100">{e.trackTitle}</h3>
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">{e.trackFolio}</dt>
                <dd className="font-mono font-semibold text-slate-200">{seguimiento.folio}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">{e.demoNameLabel}</dt>
                <dd className="font-semibold text-slate-200">{seguimiento.destinatario}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">{e.demoRouteLabel}</dt>
                <dd className="font-semibold text-slate-200">{nombreRuta[seguimiento.ruta]}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">{e.amountLabel}</dt>
                <dd className="font-semibold text-slate-200">{fmtUsd(seguimiento.montoUsd, locale)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">{e.colRecibe}</dt>
                <dd className="font-semibold text-emerald-300">
                  {seguimiento.recibeMxn !== null ? fmtMxn(seguimiento.recibeMxn, locale) : "—"}
                </dd>
              </div>
            </dl>
            <ol className="mt-4 flex flex-wrap items-center gap-2" aria-label={e.trackTitle}>
              {ENVIOS_ESTADOS.map((estado, i) => {
                const activo = i === seguimiento.estadoIndex;
                const hecho = i < seguimiento.estadoIndex;
                return (
                  <li key={estado} className="flex items-center gap-2">
                    <span
                      aria-current={activo ? "step" : undefined}
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${
                        activo
                          ? "bg-blue-600 text-white"
                          : hecho
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-white/[0.05] text-slate-400"
                      }`}
                    >
                      {estadoTexto[estado]}
                    </span>
                    {i < ENVIOS_ESTADOS.length - 1 && (
                      <span aria-hidden="true" className="text-slate-600">
                        →
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 text-sm text-slate-400">
              {estadoTexto[estadoActual(seguimiento)]}
              {" — "}
              {e.trackNote}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={seguimiento.estadoIndex >= ENVIOS_ESTADOS.length - 1}
                onClick={() => setSeguimiento((s) => (s ? avanzarSeguimiento(s) : s))}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
              >
                {e.trackAdvance}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSeguimiento(null);
                  setNombre("");
                }}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-5 py-3 text-sm font-bold text-zinc-100 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
              >
                {e.trackReset}
              </button>
            </div>
          </div>
        )}
      </SectionCard>

      <UpsellRegistro toolId="envios" ready={seguimiento !== null} nextPath="/herramientas/envios" />

      {/* 4. Avisos legales. */}
      <SectionCard id="envios-legal" title={e.legalTitle}>
        <ul className="mt-2 space-y-3 text-sm leading-relaxed text-slate-300">
          <li>{e.legalNotTransmitter}</li>
          <li>{e.legalNotAdvice}</li>
          <li>{e.legalTax}</li>
          <li>
            <strong className="font-semibold text-slate-100">{e.legalSources}:</strong>{" "}
            {e.legalSourcesBody}
          </li>
        </ul>
        <p className="mt-4">
          <Link
            href="/herramientas"
            className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-semibold text-blue-400 hover:text-blue-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
          >
            ← {e.backToTools}
          </Link>
        </p>
      </SectionCard>
    </div>
  );
}
