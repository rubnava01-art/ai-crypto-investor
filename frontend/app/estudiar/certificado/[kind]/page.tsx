"use client";

// Certificado de finalización por recorrido (Fase 5a, tarea 6;
// rediseño profesional + verificación 2026-12-21): solo existe al
// completar el 100 % de las clases del recorrido (grabada / envivo).
// Al completarse, la plataforma emite el certificado verificable
// (registro con ID público y QR a /verificar) y el documento
// imprimible usa el mismo constructor profesional del Diplomado.
// Sin credenciales inventadas: es un certificado de finalización de
// la plataforma, no un título oficial.
import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, type CertificateOut, type CertificadoEmitido, type EduClassKind } from "../../../../lib/api";
import { ApiErrorBanner } from "../../../../components/ui";
import { useLanguage } from "../../../../lib/i18n";
import { useCancelled } from "../../../../lib/useLoad";
import { formatDateTz } from "../../../../lib/dates";
import { buildCertificateHtml, certificateDateLine, qrSvgPara } from "../../../../lib/certificado";

export default function CertificadoPage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = use(params);
  const { t, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const isCancelled = useCancelled();
  const [cert, setCert] = useState<CertificateOut | null>(null);
  const [emitido, setEmitido] = useState<CertificadoEmitido | null>(null);
  const [qrSvg, setQrSvg] = useState<string>("");
  const [error, setError] = useState<unknown>(null);
  const emisionIntentada = useRef(false);

  const validKind = kind === "grabada" || kind === "envivo";
  const courseName = validKind
    ? kind === "grabada"
      ? t.clases.recordedTitle
      : t.clases.liveTitle
    : kind;

  const load = useCallback(async () => {
    if (!validKind) return;
    try {
      const c = await api.getCertificate(kind as EduClassKind);
      if (isCancelled()) return;
      setCert(c);
      setError(null);
    } catch (err) {
      if (isCancelled()) return;
      setError(err);
    }
  }, [kind, validKind, isCancelled]);

  useEffect(() => {
    load();
  }, [load]);

  // Emisión verificable al completar: idempotente en el servidor.
  useEffect(() => {
    if (!cert?.completed || emisionIntentada.current) return;
    emisionIntentada.current = true;
    (async () => {
      try {
        const r = await api.emitirCertificado({
          course_slug: `clases-${kind}`,
          holder_name: cert.user_name,
        });
        if (isCancelled()) return;
        setEmitido(r);
        const svg = await qrSvgPara(`${window.location.origin}${r.verify_path}`);
        if (!isCancelled()) setQrSvg(svg);
      } catch {
        // Sin registro no se finge verificación: la página muestra el
        // certificado sin QR y el botón de imprimir sigue disponible.
      }
    })();
  }, [cert, kind, isCancelled]);

  const imprimir = async () => {
    if (!cert?.completed) return;
    const origin = window.location.origin;
    const verification = emitido
      ? {
          publicId: emitido.public_id,
          verifyUrl: `${origin}${emitido.verify_path}`,
          qrSvg: qrSvg || (await qrSvgPara(`${origin}${emitido.verify_path}`)),
        }
      : undefined;
    const html = buildCertificateHtml({
      lang,
      name: cert.user_name,
      courseTitle: courseName,
      detailLine: t.clases.certCompletedOn.replace(
        "{date}",
        formatDateTz(cert.completed_at, locale) ?? "—",
      ),
      dateLine: certificateDateLine(lang, t.academy.certDate),
      texts: {
        title: t.clases.certTitle,
        grants: t.academy.certGrants,
        completed: t.academy.certCompleted,
        includesLabel: t.academy.certIncludes,
        legend: t.clases.certDisclaimer,
        founderRole: t.academy.certFounderRole,
        verifyLabel: t.academy.certVerifyLabel,
        verifyIdLabel: t.academy.certVerifyIdLabel,
        previewWatermark: t.academy.certPreviewWatermark,
        previewNote: t.academy.certPreviewNote,
      },
      verification,
      assetBase: origin,
    });
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(html);
    w.document.close();
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <div className="print:hidden mb-4 flex flex-wrap gap-2">
        <Link
          href="/estudiar"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60"
        >
          ← {t.clases.certBack}
        </Link>
        {cert?.completed && (
          <button
            type="button"
            onClick={imprimir}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            {t.clases.certPrint}
          </button>
        )}
      </div>
      {error ? (
        <ApiErrorBanner error={error} t={t} onRetry={load} />
      ) : cert === null ? (
        <p className="text-sm text-zinc-400">{t.clases.certLoading}</p>
      ) : !cert.completed ? (
        <p role="status" className="rounded-lg border border-amber-800 bg-amber-950/40 px-4 py-3 text-sm leading-relaxed text-amber-300">
          {t.clases.certNotReady}
        </p>
      ) : (
        <article
          aria-label={t.clases.certTitle}
          className="overflow-hidden rounded-2xl border-2 border-[#c9a227] bg-[#f8f5ee] text-center shadow-fintech-md"
        >
          <div className="flex items-center justify-between gap-3 bg-gradient-to-b from-[#16294f] to-[#0a1226] px-5 py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/nest-logo.svg" alt="NEST" className="h-9 w-auto" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#e8c55c]">
                {t.clases.certPlatform}
              </p>
              <p className="mt-1 truncate text-sm italic text-white">{courseName}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/riv-goods-logo.webp"
              alt="RIV Goods"
              className="h-11 w-11 flex-none rounded-full border-2 border-[#e8c55c] object-cover"
            />
          </div>
          <div className="px-6 py-8 sm:px-12">
            <h1 className="text-2xl font-bold text-[#0a1226] sm:text-3xl">{t.clases.certTitle}</h1>
            <p className="mt-6 text-sm text-[#33405c]">{t.clases.certAwardedTo}</p>
            <p className="mt-1 text-2xl font-bold text-[#0a1226] sm:text-3xl">{cert.user_name}</p>
            <div className="mx-auto mt-3 w-56 border-t-2 border-[#c9a227]" />
            <p className="mt-5 text-base font-semibold text-[#0a1226]">{courseName}</p>
            <p className="mt-1 text-sm text-[#33405c]">
              {t.clases.certCompletedOn.replace(
                "{date}",
                formatDateTz(cert.completed_at, locale) ?? "—",
              )}
            </p>
            {emitido && (
              <div className="mt-6 flex flex-col items-center gap-2">
                {qrSvg && (
                  <div
                    className="h-24 w-24 border border-[#c9a227] bg-white p-1 [&>svg]:h-full [&>svg]:w-full"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                )}
                <p className="text-xs font-semibold text-[#0a1226]">{t.academy.certVerifyLabel}</p>
                <p className="font-mono text-xs tracking-wide text-[#33405c]">{emitido.public_id}</p>
                <Link
                  href={emitido.verify_path}
                  className="text-sm font-semibold text-[#0a1226] underline underline-offset-2 hover:text-[#16294f]"
                >
                  {t.academy.certVerificarLink}
                </Link>
              </div>
            )}
            <p className="mx-auto mt-8 max-w-md border-t border-[#e8c55c]/70 pt-4 text-xs leading-relaxed text-[#5b6a87]">
              {t.clases.certDisclaimer}
            </p>
          </div>
        </article>
      )}
    </main>
  );
}
