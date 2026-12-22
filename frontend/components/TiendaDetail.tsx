// Detalle público /tienda/[slug] (2026-12-03): galería (imagen principal
// + miniaturas para elegir), descripción con saltos de línea, SKU, estado
// de stock, relacionados de la misma categoría (sin el propio artículo).
// CTAs honestos, sin checkout: «Comprar» → /contacto?producto=<slug>;
// servicio → /contacto?servicio=<id>; con external_url, enlace externo
// etiquetado como tal (Hotmart / Square / genérico). Sin imagen, bloque
// neutro sin imagen inventada.
"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "../lib/i18n";
import type { TiendaProduct } from "../lib/api/types";
import { formatPriceUsd } from "../lib/format";
import { tiendaExternalKind } from "../lib/tienda";
import { productCover, productCoverSrcSet } from "../lib/productImages";
import { TiendaCard, tiendaCta, tiendaStockKey } from "./TiendaCard";

export function TiendaDetail({ product, related }: { product: TiendaProduct; related: TiendaProduct[] }) {
  const { t, lang } = useLanguage();
  const r = t.tienda;
  const locale = lang === "en" ? "en-US" : "es-MX";
  // Portada (2026-12-17): sin imágenes del API, la portada de marca
  // del slug encabeza la ficha (Diplomado: arte Canva en WebP).
  const cover = productCover(product.slug);
  const images =
    product.images.length > 0
      ? product.images
      : product.main_image
        ? [product.main_image]
        : cover
          ? [cover]
          : [];
  const [mainIdx, setMainIdx] = useState(0);
  const [imgError, setImgError] = useState(false);
  const main = images[mainIdx] ?? null;
  const cta = tiendaCta(product);
  const stock = tiendaStockKey(product);
  // M1 (misma regla que en TiendaCard): available=false oculta el CTA
  // pero el producto sigue listado; stock===0 se trata como no
  // disponible (sin CTA, solo el aviso «Sin stock»).
  const sellable = product.available && stock !== "out";
  const extKind = tiendaExternalKind(product.external_url);
  const extLabel =
    extKind === "hotmart" ? r.externalHotmart : extKind === "square" ? r.externalSquare : r.externalGeneric;

  return (
    <div>
      <Link
        href="/tienda"
        className="inline-flex min-h-[44px] items-center text-sm font-semibold text-emerald-400 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
      >
        ← {r.backToStore}
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          {main && !imgError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={main}
              srcSet={mainIdx === 0 ? productCoverSrcSet(product.slug) : undefined}
              sizes="(max-width: 1024px) calc(100vw - 2rem), 640px"
              alt={r.coverAlt.replace("{name}", product.name)}
              width={1200}
              height={750}
              decoding="async"
              fetchPriority="high"
              onError={() => setImgError(true)}
              className="aspect-[16/10] w-full rounded-fintech-lg border border-slate-800 object-cover shadow-fintech-md"
            />
          ) : (
            <div className="flex aspect-[16/10] w-full items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-900/60">
              <span className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">
                {product.type === "servicio" ? r.serviceBadge : r.productBadge}
              </span>
            </div>
          )}
          {images.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={product.name}>
              {images.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => { setMainIdx(i); setImgError(false); }}
                  aria-pressed={i === mainIdx}
                  aria-label={`${product.name} — ${i + 1}`}
                  className={`overflow-hidden rounded-lg border-2 ${i === mainIdx ? "border-emerald-500" : "border-zinc-700"} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" width={96} height={64} loading="lazy" decoding="async" className="h-16 w-24 object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="max-w-full truncate rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-300">{product.category}</span>
            {product.status === "borrador" && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">{r.draftBadge}</span>
            )}
          </div>
          <h1 className="fintech-h1 mt-3">{product.name}</h1>
          <p className="fintech-price mt-3 text-3xl">
            {product.price_cents === null ? (
              <span className="text-xl font-bold text-slate-100">{r.quotePriceShort}</span>
            ) : (
              <>
                {formatPriceUsd(product.price_cents / 100)}
                <span className="ml-1.5 text-sm font-semibold text-slate-400">USD</span>
              </>
            )}
          </p>
          <p className="mt-2 break-words text-sm text-zinc-400">
            {stock === "available" ? r.stockAvailable : stock === "count" ? r.stockCount.replace("{n}", String(product.stock)) : r.stockOut}
            {product.sku && ` · ${r.skuLabel} ${product.sku}`}
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {!sellable ? (
              <p className="text-sm font-semibold text-amber-300">{!product.available ? r.unavailable : r.stockOut}</p>
            ) : (
              <>
                {cta.external ? (
                  <a
                    href={cta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="fintech-btn fintech-btn-primary px-6 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    {extLabel} ↗
                  </a>
                ) : (
                  <Link
                    href={cta.href}
                    className="fintech-btn fintech-btn-primary px-6 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    {cta.buy ? r.buyCta : r.quoteCta}
                  </Link>
                )}
                {cta.external ? (
                  <Link
                    href={`/contacto?producto=${encodeURIComponent(product.slug)}`}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                  >
                    {r.contactQuestions}
                  </Link>
                ) : (
                  product.external_url && extKind && (
                    <a
                      href={product.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                    >
                      {extLabel} ↗
                    </a>
                  )
                )}
              </>
            )}
          </div>
          {product.external_url && extKind && sellable && (
            <p className="mt-2 text-xs leading-relaxed text-zinc-500">{r.externalNote}</p>
          )}
          {product.slug === "diplomado-inteligencia-artificial" && (
            <p className="mt-3">
              <Link
                href="/estudiar/diplomado/muestra?code=MUESTRA2026"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-fuchsia-800/70 px-5 py-3 text-sm font-semibold text-fuchsia-200 transition-colors hover:bg-fuchsia-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                {t.diplomado.muestraCta}
              </Link>
            </p>
          )}
        </div>
      </div>

      {product.description && (
        <section aria-label={r.descriptionTitle} className="fintech-card mt-6 p-5 sm:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">{r.descriptionTitle}</h2>
          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-300 sm:text-base">{product.description}</p>
        </section>
      )}

      {related.length > 0 && (
        <section aria-label={r.relatedTitle} className="mt-8">
          <h2 className="text-xl font-bold tracking-tight text-slate-50">{r.relatedTitle}</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <TiendaCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
