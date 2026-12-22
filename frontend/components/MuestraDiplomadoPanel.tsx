"use client";

// Muestra gratuita del Módulo 1 del Diplomado de IA (2026-12-21,
// orden de Rubén): el prospecto ingresa el código especial, el
// servidor lo valida (nunca el cliente) y solo entonces se muestra
// el Módulo 1 completo. Sin certificado y sin acceso a los
// módulos 2–6; al final, CTA honesto al Diplomado completo.

import Link from "next/link";
import { useState } from "react";
import { ApiError, api } from "../lib/api";
import { DIPLOMADO_SQUARE_URL, type DiplomadoLeccion } from "../lib/diplomado";
import { useLanguage } from "../lib/i18n";
import { moduloMuestra } from "../lib/muestraDiplomado";

function LeccionMuestra({ leccion }: { leccion: DiplomadoLeccion }) {
  const { t, lang } = useLanguage();
  const d = t.diplomado;
  const [abierta, setAbierta] = useState(false);
  const texto = lang === "en" ? leccion.en : leccion.es;
  return (
    <li className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 text-sm font-semibold text-zinc-100">{texto.titulo}</span>
        <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">
          {d.minutos.replace("{n}", String(leccion.minutos))}
        </span>
        <button
          type="button"
          onClick={() => setAbierta((v) => !v)}
          aria-expanded={abierta}
          className="inline-flex min-h-[44px] items-center rounded-lg border border-fuchsia-800/70 px-3.5 py-2 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          {abierta ? d.ocultarLeccion : d.verLeccion}
        </button>
      </div>
      {abierta && (
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-zinc-300">
          <p>
            <strong className="text-zinc-100">{d.objetivo}: </strong>
            {texto.objetivo}
          </p>
          <div>
            <p className="font-semibold text-zinc-100">{d.conceptos}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {texto.conceptos.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <p>
            <strong className="text-zinc-100">{d.estrategia}: </strong>
            {texto.estrategia}
          </p>
          <p>
            <strong className="text-zinc-100">{d.reto}: </strong>
            {texto.reto}
          </p>
          {leccion.videos.length > 0 && (
            <div>
              <p className="font-semibold text-zinc-100">{d.videos}</p>
              <ul className="mt-1 space-y-1">
                {leccion.videos.map((v) => (
                  <li key={v.url}>
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center font-semibold text-fuchsia-300 hover:text-fuchsia-200"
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

  const desbloquear = async () => {
    const limpio = codigo.trim();
    if (!limpio || enviando) return;
    setEnviando(true);
    setError(null);
    try {
      const r = await api.desbloquearMuestraDiplomado(limpio);
      if (r.desbloqueado) setDesbloqueado(true);
      else setError(d.muestraErrorCodigo);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) setError(d.muestraErrorLimite);
      else if (e instanceof ApiError && e.status === 403) setError(d.muestraErrorCodigo);
      else setError(d.muestraErrorRed);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <p className="mb-4">
        <Link
          href="/estudiar/diplomado"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          ← {d.muestraVolver}
        </Link>
      </p>
      <span className="rounded-full bg-fuchsia-500/15 px-2.5 py-1 text-xs font-semibold text-fuchsia-300">
        {d.muestraBadge}
      </span>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-50">{d.muestraTitulo}</h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-300">{d.muestraIntro}</p>
      <p className="mt-2 text-sm leading-relaxed text-zinc-400">{d.muestraIncluye}</p>
      <p className="mt-1 text-xs leading-relaxed text-zinc-400">{d.muestraNoIncluye}</p>

      {!desbloqueado ? (
        <form
          className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void desbloquear();
          }}
        >
          <label htmlFor="muestra-codigo" className="text-sm font-semibold text-zinc-100">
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
              className="min-h-[44px] flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-500/60"
            />
            <button
              type="submit"
              disabled={enviando || !codigo.trim()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-fuchsia-700 px-4 py-2 text-sm font-semibold text-white hover:bg-fuchsia-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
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
        <section className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4">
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

      <section className="mt-6 rounded-2xl border border-fuchsia-900/40 bg-fuchsia-950/20 p-4">
        <p className="text-sm leading-relaxed text-zinc-200">{d.muestraCtaNota}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={DIPLOMADO_SQUARE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-fuchsia-700 px-4 py-2 text-sm font-semibold text-white hover:bg-fuchsia-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            {d.muestraCtaComprar}
          </a>
          <Link
            href="/tienda/diplomado-inteligencia-artificial"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            {d.muestraVerFicha}
          </Link>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-zinc-400">{d.muestraHonesto}</p>
      </section>
    </main>
  );
}
