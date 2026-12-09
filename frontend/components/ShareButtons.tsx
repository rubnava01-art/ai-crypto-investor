"use client";

import { useState } from "react";
import { useLanguage } from "../lib/i18n";
import { copyTextWithFallback } from "./ui";

/** Botones para compartir contenido real de Estudiar (2026-12-09):
 * Compartir nativo (navigator.share cuando existe; si no, copia el
 * enlace), Copiar enlace y WhatsApp (wa.me con el título + la URL).
 * Solo se comparten URLs reales que existen — enlace de compra de
 * Hotmart, video de YouTube, página de un manual o enlace guardado
 * por el administrador. Nada se inventa: si no hay URL, el llamador
 * no renderiza estos botones. */
export function ShareButtons({
  url,
  title,
  compact,
}: {
  url: string;
  title: string;
  compact?: boolean;
}) {
  const { t } = useLanguage();
  const [feedback, setFeedback] = useState<string | null>(null);
  const text = `${title} — ${url}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(text)}`;

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2500);
  };

  const shareNative = async () => {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title, text: title, url });
        return;
      } catch (err) {
        // Cancelado por el usuario: no es error, no se hace nada.
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }
    const ok = await copyTextWithFallback(url);
    flash(ok ? t.compartir.copied : t.compartir.shareFailed);
  };

  const copyLink = async () => {
    const ok = await copyTextWithFallback(url);
    flash(ok ? t.compartir.copied : t.compartir.shareFailed);
  };

  const btn =
    "inline-flex min-h-[40px] items-center rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 active:bg-zinc-800 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60";
  const wrap = compact ? "flex flex-wrap items-center gap-1.5" : "flex flex-wrap items-center gap-2";

  return (
    <span className={wrap}>
      <button
        type="button"
        onClick={shareNative}
        aria-label={t.compartir.shareAria.replace("{titulo}", title)}
        className={btn}
      >
        {t.compartir.share}
      </button>
      <button
        type="button"
        onClick={copyLink}
        aria-label={t.compartir.copyAria.replace("{titulo}", title)}
        className={btn}
      >
        {t.compartir.copyLink}
      </button>
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.compartir.whatsappAria.replace("{titulo}", title)}
        className={btn}
      >
        {t.compartir.whatsapp}
      </a>
      {feedback && (
        <span role="status" className="text-xs font-semibold text-emerald-400">
          {feedback}
        </span>
      )}
    </span>
  );
}
