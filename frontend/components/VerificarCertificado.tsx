"use client";

// Verificación pública de certificados (2026-12-21, orden de Rubén):
// cualquiera comprueba un certificado por su ID o escaneando el QR.
// Muestra solo titular, curso, fecha y estado — nunca datos privados.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, type CertificadoVerificacion } from "../lib/api";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";

function fechaLegible(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
}

export function VerificarCertificado({ initialId = "" }: { initialId?: string }) {
  const { t, lang } = useLanguage();
  const v = t.verificarCert;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const isCancelled = useCancelled();
  const [id, setId] = useState(initialId.toUpperCase());
  const [resultado, setResultado] = useState<CertificadoVerificacion | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState(false);

  const verificar = useCallback(
    async (raw: string) => {
      const limpio = raw.trim().toUpperCase();
      if (!limpio) return;
      setBuscando(true);
      setError(false);
      setResultado(null);
      try {
        const r = await api.verificarCertificado(limpio);
        if (isCancelled()) return;
        setResultado(r);
      } catch {
        if (isCancelled()) return;
        setError(true);
      } finally {
        if (!isCancelled()) setBuscando(false);
      }
    },
    [isCancelled],
  );

  useEffect(() => {
    if (initialId.trim()) void verificar(initialId);
  }, [initialId, verificar]);

  const valido = resultado?.found && resultado.valid;
  const revocado = resultado?.found && !resultado.valid;
  const noEncontrado = resultado && !resultado.found;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <div className="overflow-hidden rounded-2xl border border-amber-200/70 bg-[#f8f5ee] shadow-fintech-md">
        <div className="bg-gradient-to-b from-[#16294f] to-[#0a1226] px-6 py-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#e8c55c]">
            Grow Business Platform
          </p>
          <h1 className="mt-2 text-2xl font-bold text-white">{v.titulo}</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-300">
            {v.subtitulo}
          </p>
        </div>

        <div className="px-6 py-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verificar(id);
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <label className="block min-w-56 flex-1 text-sm font-semibold text-[#0a1226]">
              {v.idLabel}
              <input
                value={id}
                onChange={(e) => setId(e.target.value.toUpperCase())}
                placeholder={v.idPlaceholder}
                maxLength={32}
                autoComplete="off"
                className="mt-1 min-h-[44px] w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 font-mono text-sm tracking-wide text-[#0a1226] placeholder-zinc-400 focus:border-[#c9a227] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a227]/40"
              />
            </label>
            <button
              type="submit"
              disabled={buscando || id.trim().length === 0}
              className="min-h-[44px] rounded-lg bg-[#0a1226] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16294f] disabled:opacity-50 motion-safe:active:scale-[0.98]"
            >
              {buscando ? v.buscando : v.buscar}
            </button>
          </form>

          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-800">
              {v.error}
            </p>
          )}

          {valido && resultado && (
            <section aria-live="polite" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4">
              <p className="flex items-center gap-2 text-base font-bold text-emerald-800">
                <span aria-hidden="true">✓</span> {v.validoTitulo}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-emerald-800">{v.validoTexto}</p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-emerald-900">{v.titular}</dt>
                  <dd className="text-emerald-900">{resultado.holder_name}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-emerald-900">{v.curso}</dt>
                  <dd className="text-emerald-900">{resultado.course_title}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-emerald-900">{v.emitido}</dt>
                  <dd className="text-emerald-900">{fechaLegible(resultado.issued_at, locale)}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-emerald-900">{v.estado}</dt>
                  <dd className="text-emerald-900">{v.estadoVigente}</dd>
                </div>
              </dl>
              <p className="mt-3 break-all font-mono text-xs tracking-wide text-emerald-800">{resultado.public_id}</p>
            </section>
          )}

          {revocado && resultado && (
            <section aria-live="polite" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-4">
              <p className="flex items-center gap-2 text-base font-bold text-rose-800">
                <span aria-hidden="true">✕</span> {v.revocadoTitulo}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-rose-800">{v.revocadoTexto}</p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-rose-900">{v.titular}</dt>
                  <dd className="text-rose-900">{resultado.holder_name}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-rose-900">{v.curso}</dt>
                  <dd className="text-rose-900">{resultado.course_title}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-rose-900">{v.estado}</dt>
                  <dd className="text-rose-900">{v.estadoRevocado}</dd>
                </div>
              </dl>
              <p className="mt-3 break-all font-mono text-xs tracking-wide text-rose-800">{resultado.public_id}</p>
            </section>
          )}

          {noEncontrado && (
            <section aria-live="polite" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4">
              <p className="text-base font-bold text-amber-900">{v.noEncontradoTitulo}</p>
              <p className="mt-1 text-sm leading-relaxed text-amber-900">{v.noEncontradoTexto}</p>
            </section>
          )}

          <p className="mt-5 border-t border-[#e8c55c]/60 pt-4 text-xs leading-relaxed text-zinc-500">
            {v.nota}
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-[#0a1226] hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a227]/50"
          >
            ← {v.volver}
          </Link>
        </div>
      </div>
    </main>
  );
}
