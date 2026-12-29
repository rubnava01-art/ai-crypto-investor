"use client";

// Muestra gratuita del Módulo 1 del Diplomado de IA (2026-12-21,
// orden de Rubén): el prospecto ingresa el código especial, el
// servidor lo valida (nunca el cliente) y solo entonces se muestra
// el Módulo 1 completo. Sin certificado y sin acceso a los
// módulos 2–6; al final, CTA honesto al Diplomado completo.
//
// Auto-desbloqueo (2026-12-22): si el enlace compartido trae
// ?code=…, al montar se lee de window.location.search (sin
// useSearchParams, para no exigir Suspense ni romper el build
// estático) y se valida contra el servidor igual que el envío
// manual. Válido → Módulo 1 desbloqueado sin teclear; inválido
// (o límite/red) → formulario manual con el código precargado y
// el error suave correspondiente, sin desbloquear; sin code →
// formulario manual como siempre. La validación sigue siendo
// solo del servidor: el cliente nunca decide si un código vale.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ApiError, api } from "../lib/api";
import { DIPLOMADO_SQUARE_URL, type DiplomadoLeccion } from "../lib/diplomado";
import { useLanguage } from "../lib/i18n";
import { moduloMuestra, temarioMuestra } from "../lib/muestraDiplomado";

function LeccionMuestra({ leccion }: { leccion: DiplomadoLeccion }) {
  const { t, lang } = useLanguage();
  const d = t.diplomado;
  const [abierta, setAbierta] = useState(false);
  const texto = lang === "en" ? leccion.en : leccion.es;
  return (
    <li className="rounded-xl border border-zinc-800 bg-slate-900/60 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 text-sm font-semibold text-slate-100">{texto.titulo}</span>
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
          {d.minutos.replace("{n}", String(leccion.minutos))}
        </span>
        <button
          type="button"
          onClick={() => setAbierta((v) => !v)}
          aria-expanded={abierta}
          className="inline-flex min-h-[44px] items-center rounded-lg border border-amber-400/40 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          {abierta ? d.ocultarLeccion : d.verLeccion}
        </button>
      </div>
      {abierta && (
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
          <p>
            <strong className="text-slate-100">{d.objetivo}: </strong>
            {texto.objetivo}
          </p>
          <div>
            <p className="font-semibold text-slate-100">{d.conceptos}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {texto.conceptos.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <p>
            <strong className="text-slate-100">{d.estrategia}: </strong>
            {texto.estrategia}
          </p>
          <p>
            <strong className="text-slate-100">{d.reto}: </strong>
            {texto.reto}
          </p>
          {leccion.videos.length > 0 && (
            <div>
              <p className="font-semibold text-slate-100">{d.videos}</p>
              <ul className="mt-1 space-y-1">
                {leccion.videos.map((v) => (
                  <li key={v.url}>
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center font-semibold text-amber-300 hover:text-amber-200"
                    >
                      {d.verVideo} {v.titulo}
                    </a>
                    <span className="block text-xs text-zinc-500">
                      {d.fuenteVideo.replace("{fuente}", v.fuente)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export function MuestraDiplomadoPanel() {
  const { t, lang } = useLanguage();
  const d = t.diplomado;
  const modulo = moduloMuestra();
  const textoModulo = lang === "en" ? modulo.en : modulo.es;
  const [codigo, setCodigo] = useState("");
  const [desbloqueado, setDesbloqueado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Arranca en true: el primer pintado (SSR + hidratación) muestra
  // «Verificando código…» en vez del formulario, para que un enlace
  // con ?code= válido no parpadee el formulario antes de desbloquear.
  // Sin code, el efecto lo apaga al montar y aparece el formulario.
  const [verificandoAuto, setVerificandoAuto] = useState(true);
  const intentoAutoRef = useRef(false);

  const intentarDesbloqueo = async (limpio: string) => {
    setEnviando(true);
    setError(null);
    try {
      const r = await api.desbloquearMuestraDiplomado(limpio);
      if (r.desbloqueado) {
        setDesbloqueado(true);
        // Higiene (Nukitch 2026-12-23): el código ya cumplió; se
        // retira de la URL para que no quede en historial ni se
        // comparta por accidente al copiar el enlace.
        if (window.location.search.includes("code=")) {
          window.history.replaceState(null, "", window.location.pathname);
        }
      }
      else setError(d.muestraErrorCodigo);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) setError(d.muestraErrorLimite);
      else if (e instanceof ApiError && e.status === 403) setError(d.muestraErrorCodigo);
      else setError(d.muestraErrorRed);
    } finally {
      setEnviando(false);
    }
  };

  const desbloquear = async () => {
    const limpio = codigo.trim();
    if (!limpio || enviando) return;
    await intentarDesbloqueo(limpio);
  };

  useEffect(() => {
    // Una sola vez por montaje (el ref evita el doble POST de
    // StrictMode en dev, que contaría contra el límite del servidor).
    if (intentoAutoRef.current) return;
    intentoAutoRef.current = true;
    const code = new URLSearchParams(window.location.search).get("code")?.trim() ?? "";
    if (!code) {
      setVerificandoAuto(false);
      return;
    }
    // Precargado para que, si el servidor lo rechaza, el prospecto
    // vea qué código traía el enlace y pueda corregirlo en el form.
    setCodigo(code);
    void intentarDesbloqueo(code).finally(() => setVerificandoAuto(false));
    // Solo al montar: d/intentarDesbloqueo del primer render bastan
    // para el intento automático (mismo criterio que el envío manual).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <p className="mb-4">
        <Link
          href="/tienda/diplomado-inteligencia-artificial"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          ← {d.muestraVolver}
        </Link>
      </p>
      <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
        {d.muestraBadge}
      </span>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-50">{d.muestraTitulo}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{d.muestraIntro}</p>
      <p className="mt-2 text-sm leading-relaxed text-zinc-400">{d.muestraIncluye}</p>
      <p className="mt-1 text-xs leading-relaxed text-zinc-400">{d.muestraNoIncluye}</p>

      {verificandoAuto && !desbloqueado ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4 text-sm font-semibold text-slate-200"
        >
          {d.muestraDesbloqueando}
        </p>
      ) : !desbloqueado ? (
        <form
          className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void desbloquear();
          }}
        >
          <label htmlFor="muestra-codigo" className="text-sm font-semibold text-slate-100">
            {d.muestraCodigoLabel}
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="muestra-codigo"
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder={d.muestraCodigoPlaceholder}
              autoComplete="off"
              className="min-h-[44px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
            />
            <button
              type="submit"
              disabled={enviando || !codigo.trim()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              {enviando ? d.muestraDesbloqueando : d.muestraDesbloquear}
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-sm font-semibold text-amber-300">
              {error}
            </p>
          )}
        </form>
      ) : (
        <section aria-live="polite" className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4">
          <h2 className="text-base font-bold text-zinc-50">{d.muestraDesbloqueadoTitulo}</h2>
          <h3 className="mt-3 text-base font-bold text-zinc-50">{textoModulo.titulo}</h3>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">{textoModulo.descripcion}</p>
          <ul className="mt-3 space-y-2">
            {modulo.lecciones.map((l) => (
              <LeccionMuestra key={l.id} leccion={l} />
            ))}
          </ul>
        </section>
      )}

      {/* Temario con candados (2026-12-22): siempre visible, se haya
          desbloqueado la muestra o no. Solo títulos de módulo con su
          nº real de lecciones/minutos; el contenido de las lecciones
          2–6 no se expone. */}
      <section
        aria-labelledby="muestra-temario-titulo"
        className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4"
      >
        <h2 id="muestra-temario-titulo" className="text-base font-bold text-zinc-50">
          {d.muestraTemarioTitulo}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-zinc-400">{d.muestraTemarioNota}</p>
        <ul className="mt-3 space-y-2">
          {temarioMuestra().map((m) => (
            <li
              key={m.id}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-slate-900/60 p-3"
            >
              {!m.esMuestra && (
                <span aria-hidden="true" className="text-sm">
                  🔒
                </span>
              )}
              <span className="min-w-0 flex-1 text-sm font-semibold text-slate-100">
                {lang === "en" ? m.en.titulo : m.es.titulo}
              </span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                {d.muestraTemarioResumen
                  .replace("{lecciones}", String(m.lecciones))
                  .replace("{minutos}", String(m.minutos))}
              </span>
              {m.esMuestra ? (
                <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                  {d.muestraTemarioGratis}
                </span>
              ) : (
                <span className="w-full text-xs text-zinc-400 sm:w-auto">
                  {d.muestraTemarioBloqueado}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4">
        <p className="text-sm leading-relaxed text-slate-200">{d.muestraCtaNota}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={DIPLOMADO_SQUARE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            {d.muestraCtaComprar}
          </a>
          <Link
            href="/tienda/diplomado-inteligencia-artificial"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            {d.muestraVerFicha}
          </Link>
        </div>
        <p className="mt-3 text-xs font-semibold leading-relaxed text-slate-300">
          {d.muestraPagoSeguro}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">{d.muestraHonesto}</p>
      </section>
    </main>
  );
}
