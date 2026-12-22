// Tarjeta de producto/servicio de la Tienda (2026-12-03). La usan el
// escaparate (/tienda) y los relacionados del detalle. Sin checkout:
// - Producto con precio → «Comprar» → /contacto?producto=<slug> (el
//   formulario pre-rellena la solicitud de pedido).
// - Servicio con servicio vinculado → «Pide tu cotización» →
//   /contacto?servicio=<id> (patrón existente de la banda de Servicios).
// - Sin precio (producto o servicio sin vincular) → «Pide tu
//   cotización» → /contacto?producto=<slug>.
// Un artículo no disponible no muestra CTA, solo el aviso; el
// producto sigue listado (available=false solo esconde el botón).
// stock===0 se trata como no disponible: sin CTA activo, solo el
// aviso «Sin stock». Las imágenes vienen del API por URL; sin imagen,
// bloque neutro sin imagen inventada.
"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "../lib/i18n";
import type { TiendaProduct } from "../lib/api/types";
import { SERVICIO_CONTACTO_HREF } from "../lib/contacto";
import { formatPriceUsd } from "../lib/format";
import { TIENDA_DIPLOMADO_SLUG, tiendaProductoContactoHref } from "../lib/tienda";
import { productCover, productCoverSrcSet } from "../lib/productImages";

/** CTA de compra/cotización de un artículo (misma regla en tarjeta y
 * detalle): la etiqueta y el destino dependen del tipo y del precio.
 * El Diplomado paga en su checkout de Square (external_url): su CTA
 * principal es externo; el resto sigue por solicitud en /contacto. */
export function tiendaCta(p: TiendaProduct): { href: string; buy: boolean; external: boolean } {
  if (p.slug === TIENDA_DIPLOMADO_SLUG && p.external_url) {
    return { href: p.external_url, buy: true, external: true };
  }
  if (p.type === "servicio" && p.servicio) {
    return { href: SERVICIO_CONTACTO_HREF[p.servicio], buy: false, external: false };
  }
  return { href: tiendaProductoContactoHref(p.slug), buy: p.price_cents !== null, external: false };
}

export function tiendaStockKey(p: TiendaProduct): "available" | "count" | "out" {
  if (p.stock === null) return "available";
  if (p.stock > 0) return "count";
  return "out";
}

export function TiendaCard({ p, priority = false }: { p: TiendaProduct; priority?: boolean }) {
  const { t, lang } = useLanguage();
  const r = t.tienda;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [imgError, setImgError] = useState(false);
  // Portada (2026-12-17): imagen del API si existe; si no, la
  // portada de marca del slug (Canva para el Diplomado, SVG propio
  // para el resto), nunca un bloque vacío para productos conocidos.
  const main = p.main_image ?? p.images[0] ?? productCover(p.slug);
  const cta = tiendaCta(p);
  const stock = tiendaStockKey(p);
  // M1: available=false oculta el CTA pero el producto sigue listado;
  // stock===0 se trata como no disponible (sin CTA, solo el aviso).
  const sellable = p.available && stock !== "out";
  return (
    <article className="premium-card premium-card-hover flex flex-col overflow-hidden">
      {main && !imgError ? (
        <Link href={`/tienda/${p.slug}`} aria-label={`${r.viewDetails}: ${p.name}`} className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={main}
            srcSet={productCoverSrcSet(p.slug)}
            sizes="(max-width: 640px) calc(100vw - 2rem), (max-width: 1024px) 50vw, 384px"
            alt={r.coverAlt.replace("{name}", p.name)}
            width={1200}
            height={750}
            // LCP (2026-12-17): la primera tarjeta visible carga eager
            // con prioridad alta; el resto sigue lazy.
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={priority ? "high" : undefined}
            onError={() => setImgError(true)}
            className="aspect-[16/10] w-full object-cover"
          />
        </Link>
      ) : (
        <div className="flex aspect-[16/10] w-full items-center justify-center border-b border-slate-800 bg-slate-900/60">
          <span className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">
            {p.type === "servicio" ? r.serviceBadge : r.productBadge}
          </span>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="fintech-chip fintech-chip-neutral truncate">{p.category}</span>
          {p.status === "borrador" && (
            <span className="fintech-chip fintech-chip-gold">{r.draftBadge}</span>
          )}
        </div>
        <h3 className="mt-2 text-base font-bold leading-snug text-zinc-50">
          <Link href={`/tienda/${p.slug}`} className="flex min-h-[44px] items-center hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
            {p.name}
          </Link>
        </h3>
        {p.description && (
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-zinc-400">{p.description}</p>
        )}
        <p className="mt-2 break-words text-sm text-zinc-400">
          {stock === "available" ? r.stockAvailable : stock === "count" ? r.stockCount.replace("{n}", String(p.stock)) : r.stockOut}
          {p.sku && ` · ${r.skuLabel} ${p.sku}`}
        </p>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="fintech-price text-2xl">
            {p.price_cents === null ? (
              <span className="text-base font-bold text-slate-200">{r.quotePriceShort}</span>
            ) : (
              <>
                {formatPriceUsd(p.price_cents / 100)}
                <span className="ml-1 text-xs font-semibold text-slate-400">USD</span>
              </>
            )}
          </p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {!sellable ? (
            <p className="text-sm font-semibold text-amber-300">{!p.available ? r.unavailable : r.stockOut}</p>
          ) : (
            <>
              {cta.external ? (
                <a
                  href={cta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fintech-btn fintech-btn-primary flex-1 px-4 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  {r.buyCta}
                </a>
              ) : (
                <Link
                  href={cta.href}
                  className="fintech-btn fintech-btn-primary flex-1 px-4 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  {cta.buy ? r.buyCta : r.quoteCta}
                </Link>
              )}
              <Link
                href={`/tienda/${p.slug}`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                {r.viewDetails}
              </Link>
            </>
          )}
        </div>
        {sellable && cta.external && <p className="mt-2 text-xs text-slate-400">{r.squareNote}</p>}
      </div>
    </article>
  );
}
