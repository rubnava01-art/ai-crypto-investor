"use client";

import { useEffect, useState } from "react";
import { api, ApiError, type AcademyCourse } from "../lib/api";
import { ajustadorApi, youtubeVideoId, type VideoEducativo } from "../lib/api/ajustador";
import { useLanguage } from "../lib/i18n";
import { formatPriceUsd, isFreePrice } from "../lib/format";
import { useCancelled } from "../lib/useLoad";
import { safeHttpHref } from "../lib/urls";
import { ShareButtons } from "./ShareButtons";
import { productCover } from "../lib/productImages";

/** Portafolio de Estudiar (2026-12-09): escaparate del trabajo
 * publicado de Rubén — sus guías, la Academia y su video más
 * reciente. TODO viene de la API real (catálogo sembrado de la
 * Academia + videos de YouTube del administrador): si no hay
 * contenido, la sección no se muestra; nunca se inventan títulos,
 * fotos, métricas ni archivos. Las "portadas" son tipográficas
 * (inicial + color del tipo de producto), no fotos inventadas: el
 * catálogo no guarda imágenes. Los videos sí tienen miniatura real
 * de YouTube. */
const kindCover: Record<string, string> = {
  ebook: "bg-sky-700",
  pack: "bg-violet-700",
  academia: "bg-emerald-700",
  guia: "bg-amber-600",
};

const kindBadge: Record<string, string> = {
  ebook: "bg-sky-500/15 text-sky-300",
  pack: "bg-violet-500/15 text-violet-300",
  academia: "bg-emerald-500/15 text-emerald-300",
  guia: "bg-amber-500/15 text-amber-300",
};

function byNewest(a: VideoEducativo, b: VideoEducativo): number {
  const ta = a.added_at ? Date.parse(a.added_at) : 0;
  const tb = b.added_at ? Date.parse(b.added_at) : 0;
  if (tb !== ta) return tb - ta;
  return b.id - a.id;
}

function priceLabel(course: AcademyCourse, freeLabel: string): string {
  return isFreePrice(course.price_usd) ? freeLabel : formatPriceUsd(course.price_usd);
}

export function PortafolioPanel() {
  const isCancelled = useCancelled();
  const { t } = useLanguage();
  const [courses, setCourses] = useState<AcademyCourse[] | null>(null);
  const [videos, setVideos] = useState<VideoEducativo[] | null>(null);
  const [busyPdfId, setBusyPdfId] = useState<number | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    api.listCourses().then((v) => { if (!isCancelled()) setCourses(v); }).catch(() => { if (!isCancelled()) setCourses([]); });
    ajustadorApi.listVideos().then((v) => { if (!isCancelled()) setVideos(v); }).catch(() => { if (!isCancelled()) setVideos([]); });
  }, [isCancelled]);

  if (courses === null || videos === null) {
    return (
      <section aria-label={t.portafolio.sectionTitle} className="rounded-2xl border border-zinc-800 bg-zinc-900/40 px-4 py-4 sm:px-5">
        <p className="text-sm text-zinc-400">{t.portafolio.loading}</p>
      </section>
    );
  }

  const flagship = courses.find((c) => c.kind === "academia") ?? null;
  const rest = courses.filter((c) => c !== flagship);
  const latestVideo = videos.length > 0 ? [...videos].sort(byNewest)[0] : null;
  const latestVideoId = latestVideo ? youtubeVideoId(latestVideo.url) : null;

  // Sin contenido real no hay portafolio: no se muestra nada.
  if (courses.length === 0 && videos.length === 0) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const pageUrl = origin ? `${origin}/estudiar` : "/estudiar";

  const downloadPdf = async (course: AcademyCourse) => {
    const d = course.downloads?.[0];
    if (!d) return;
    setBusyPdfId(course.id);
    setPdfError(null);
    try {
      await api.downloadCoursePdf(d.course_id, d.filename);
    } catch (err) {
      setPdfError(err instanceof ApiError ? err.message : t.academy.errDownload);
    } finally {
      setBusyPdfId(null);
    }
  };

  const kindLabel = (k: string) =>
    k === "ebook" ? t.academy.kindEbook : k === "pack" ? t.academy.kindPack : k === "academia" ? t.academy.kindAcademia : k === "guia" ? t.academy.kindGuia : k;

  return (
    <section
      id="estudiar-portafolio"
      aria-label={t.portafolio.sectionTitle}
      className="scroll-mt-20 rounded-2xl border-2 border-emerald-500/50 bg-gradient-to-b from-emerald-500/10 via-zinc-950 to-zinc-950 px-4 py-5 shadow-lg shadow-emerald-950/40 sm:px-6"
    >
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
        {t.portafolio.sectionTitle}
      </p>
      <h2 className="mt-1 text-xl font-extrabold leading-tight tracking-tight text-zinc-50 sm:text-2xl">
        {t.portafolio.sectionTitle}
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-300">{t.portafolio.sectionIntro}</p>

      {flagship && (
        <article className="mt-5 overflow-hidden rounded-xl border border-emerald-500/40 bg-zinc-900/70">
          <div className="grid gap-0 sm:grid-cols-[16rem_1fr]">
            {/* Portada tipográfica: inicial + color del tipo; el
              catálogo no guarda imágenes, así que no se finge una foto. */}
            {productCover(flagship.slug) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={productCover(flagship.slug) ?? undefined}
                alt=""
                aria-hidden="true"
                width={600}
                height={375}
                loading="lazy"
                decoding="async"
                className="h-full min-h-32 w-full bg-slate-950 object-contain"
              />
            ) : (
              <div
                aria-hidden="true"
                className={`flex min-h-32 items-center justify-center ${kindCover[flagship.kind] ?? kindCover.ebook}`}
              >
                <span className="text-6xl font-black text-white/90">
                  {flagship.title.trim().charAt(0)}
                </span>
              </div>
            )}
            <div className="p-4 sm:p-5">
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                {t.portafolio.flagship}
              </span>
              <h3 className="mt-2 text-lg font-bold leading-snug text-zinc-50">{flagship.title}</h3>
              {flagship.description && (
                <p className="mt-1 text-sm leading-relaxed text-zinc-300">{flagship.description}</p>
              )}
              <p className="mt-2 text-sm font-semibold text-zinc-100">{priceLabel(flagship, t.academy.free)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {safeHttpHref(flagship.buy_url) && (
                  <a
                    href={safeHttpHref(flagship.buy_url) as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 active:bg-emerald-800 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  >
                    {t.academy.buyLink}
                  </a>
                )}
                {flagship.downloads?.length === 1 && (
                  <button
                    type="button"
                    onClick={() => downloadPdf(flagship)}
                    disabled={busyPdfId === flagship.id}
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-sky-700 px-3 py-2.5 text-xs font-semibold text-white hover:bg-sky-800 active:bg-sky-800 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
                  >
                    {busyPdfId === flagship.id ? t.academy.downloadBusy : t.academy.downloadPdf}
                  </button>
                )}
                <a
                  href="#estudiar-academia"
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  {t.portafolio.viewInAcademy}
                </a>
                <ShareButtons
                  url={safeHttpHref(flagship.buy_url) ?? pageUrl}
                  title={flagship.title}
                />
              </div>
            </div>
          </div>
        </article>
      )}

      {rest.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {rest.map((c) => {
            const safeBuyUrl = safeHttpHref(c.buy_url);
            return (
              <li
                key={c.id}
                className="flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/70 transition-colors hover:border-emerald-500/60"
              >
                {productCover(c.slug) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={productCover(c.slug) ?? undefined}
                    alt=""
                    aria-hidden="true"
                    width={600}
                    height={375}
                    loading="lazy"
                    decoding="async"
                    className="h-24 w-full bg-slate-950 object-contain"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className={`flex h-24 items-center justify-center ${kindCover[c.kind] ?? kindCover.ebook}`}
                  >
                    <span className="text-4xl font-black text-white/90">{c.title.trim().charAt(0)}</span>
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-1.5 p-3">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${kindBadge[c.kind] ?? kindBadge.ebook}`}>
                      {kindLabel(c.kind)}
                    </span>
                    <span className="text-xs font-semibold text-zinc-300">{priceLabel(c, t.academy.free)}</span>
                  </span>
                  <span className="text-sm font-bold leading-snug text-zinc-100">{c.title}</span>
                  <span className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                    {safeBuyUrl && (
                      <a
                        href={safeBuyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 active:bg-emerald-800 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                      >
                        {t.academy.buyLink}
                      </a>
                    )}
                    {c.downloads?.length === 1 && (
                      <button
                        type="button"
                        onClick={() => downloadPdf(c)}
                        disabled={busyPdfId === c.id}
                        className="inline-flex min-h-[44px] items-center rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 active:bg-sky-800 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
                      >
                        {busyPdfId === c.id ? t.academy.downloadBusy : t.academy.downloadPdf}
                      </button>
                    )}
                  </span>
                  <ShareButtons url={safeBuyUrl ?? pageUrl} title={c.title} compact />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {pdfError && (
        <p role="alert" className="mt-2 text-sm text-red-400">{pdfError}</p>
      )}

      {latestVideo && latestVideoId && (
        <article className="mt-4 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/70">
          <div className="grid gap-0 sm:grid-cols-[16rem_1fr]">
            <a
              href={latestVideo.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.videos.playAria.replace("{titulo}", latestVideo.titulo)}
              className="block"
            >
              <img
                src={`https://i.ytimg.com/vi/${latestVideoId}/hqdefault.jpg`}
                alt={t.videos.thumbnailAlt.replace("{titulo}", latestVideo.titulo)}
                loading="lazy"
                className="aspect-video h-full w-full object-cover"
              />
            </a>
            <div className="p-4 sm:p-5">
              <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-400">
                {t.portafolio.latestVideo}
              </span>
              <h3 className="mt-2 text-base font-bold leading-snug text-zinc-50">{latestVideo.titulo}</h3>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a
                  href={latestVideo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 active:bg-sky-800 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  {t.portafolio.watchVideo}
                </a>
                <ShareButtons url={latestVideo.url} title={latestVideo.titulo} />
              </div>
            </div>
          </div>
        </article>
      )}
    </section>
  );
}
