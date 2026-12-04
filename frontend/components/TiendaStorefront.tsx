// Escaparate público /tienda (2026-12-03): lista pública de productos y
// servicios desde GET /api/tienda/products (sin auth, solo activos).
// Filtro por categoría + búsqueda en cliente sobre la lista ya cargada
// (mismo patrón que Inventario/Correos). Skeleton real mientras carga;
// tri-estado: error de carga ≠ lista vacía (banner con reintento). Sin
// productos inventados: vacío = estado vacío honesto. El enlace
// «Gestionar tienda» solo aparece si /me confirma admin.
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, type MeResponse, type TiendaProduct } from "../lib/api";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";
import { Skeleton } from "./Skeleton";
import { EmptyState } from "./badges";
import { ApiErrorBanner } from "./ui";
import { TiendaCard } from "./TiendaCard";

export function TiendaStorefront() {
  const isCancelled = useCancelled();
  const { t } = useLanguage();
  const r = t.tienda;
  const [me, setMe] = useState<MeResponse | null>(null);
  const [items, setItems] = useState<TiendaProduct[] | null>(null);
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("");
  const [loadError, setLoadError] = useState<unknown>(null);

  const load = useCallback(async () => {
    try {
      const rows = await api.listProducts();
      if (isCancelled()) return;
      setItems(rows);
      setLoadError(null);
    } catch (e) {
      if (isCancelled()) return;
      setLoadError(e);
    }
  }, []);

  useEffect(() => {
    api.me().then((v) => { if (!isCancelled()) setMe(v); }).catch(() => { if (!isCancelled()) setMe(null); });
    load();
  }, [load]);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    for (const it of items ?? []) if (it.category.trim()) seen.add(it.category);
    return [...seen].sort((a, b) => a.localeCompare(b));
  }, [items]);

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return (items ?? []).filter((it) => {
      if (category && it.category !== category) return false;
      if (!q) return true;
      return [it.name, it.sku, it.description, it.category].join(" ").toLowerCase().includes(q);
    });
  }, [items, filter, category]);

  const isAdmin = !!me?.is_admin;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-50 sm:text-4xl">{r.title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">{r.subtitle}</p>
        </div>
        {isAdmin && (
          <Link
            href="/tienda/admin"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            {r.manageStore}
          </Link>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
        <label className="block">
          <span className="sr-only">{r.searchAria}</span>
          <input
            aria-label={r.searchAria}
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={r.searchPlaceholder}
            autoComplete="off"
            className="fintech-input"
          />
        </label>
        <label className="block">
          <span className="sr-only">{r.categoryAria}</span>
          <select
            aria-label={r.categoryAria}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="fintech-input"
          >
            <option value="">{r.allCategories}</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>

      {loadError ? (
        <div className="mt-6">
          <ApiErrorBanner error={loadError} t={t} onRetry={load} />
        </div>
      ) : null}

      {items === null ? (
        loadError ? null : (
          <div role="status" aria-label={r.loadingProducts} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} aria-hidden="true" className="fintech-card overflow-hidden">
                <Skeleton decorative className="aspect-[16/10] w-full rounded-none" />
                <div className="space-y-2 p-4">
                  <Skeleton decorative className="h-4 w-2/5" />
                  <Skeleton decorative className="h-5 w-4/5" />
                  <Skeleton decorative className="h-3 w-full" />
                  <Skeleton decorative className="h-10 w-full" />
                </div>
              </div>
            ))}
          </div>
        )
      ) : items.length === 0 ? (
        <div className="mt-6">
          <h2 className="mb-3 text-lg font-bold text-zinc-50">{r.emptyTitle}</h2>
          <EmptyState text={r.empty} />
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-6">
          <EmptyState text={r.noMatch} />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => (
            <TiendaCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}
