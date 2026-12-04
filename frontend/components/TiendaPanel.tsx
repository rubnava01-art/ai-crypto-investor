// Panel admin de la Tienda (2026-12-03): crear, editar y borrar
// productos y servicios del catálogo (GET/POST/PUT/DELETE
// /api/tienda/admin/products, require_admin). La lista empieza VACÍA
// — aquí nada se inventa; solo el administrador crea, edita y borra.
// Prueba NO usa la lista admin (require_admin → 403): carga la lista
// PÚBLICA (solo activos, sin borradores) como vista de solo lectura,
// con la nota de solo lectura y sin controles de edición. El formulario
// y los botones editar/borrar existen solo para admin (isAdmin).
// Campos: nombre, descripción (markdown simple: se guardan los saltos
// de línea y se muestran con whitespace-pre-wrap, sin librería nueva),
// precio en USD (vacío = sin precio → «Pide tu cotización»), SKU, stock
// (vacío = sin control de stock / digital), disponibilidad, categoría
// (texto + datalist de las existentes y las sembradas), imágenes por URL
// (añadir/quitar + principal, máx. 10), estado activo/borrador, tipo
// producto/servicio, slug + SEO, external_url y servicio (solo si el
// tipo es servicio). Tri-estado de carga como Inventario.
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  api,
  type MeResponse,
  type TiendaProduct,
  type TiendaProductInput,
  type TiendaProductStatus,
  type TiendaProductType,
  type TiendaServicio,
} from "../lib/api";
import { useLanguage } from "../lib/i18n";
import { formatMoney } from "../lib/format";
import { TIENDA_SEED_CATEGORIES, slugifyTienda } from "../lib/tienda";
import { useCancelled } from "../lib/useLoad";
import { Panel } from "./Panel";
import { EmptyState } from "./badges";
import { ListSkeleton } from "./Skeleton";
import { useConfirm, Field, ApiErrorBanner } from "./ui";

const inputCls =
  "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

const SERVICIOS: TiendaServicio[] = ["camisetas", "publicitario", "marketing"];

export function TiendaPanel() {
  const isCancelled = useCancelled();
  const { t, lang } = useLanguage();
  const r = t.tienda;
  const { confirm, dialog } = useConfirm(t);
  const locale = lang === "en" ? "en-US" : "es-MX";
  const nameRef = useRef<HTMLInputElement | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [items, setItems] = useState<TiendaProduct[] | null>(null);
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<TiendaProduct | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);

  // Formulario (admin).
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priceUsd, setPriceUsd] = useState("");
  const [sku, setSku] = useState("");
  const [stockQty, setStockQty] = useState("");
  const [available, setAvailable] = useState(true);
  const [category, setCategory] = useState("");
  const [type, setType] = useState<TiendaProductType>("producto");
  const [status, setStatus] = useState<TiendaProductStatus>("activo");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDesc, setSeoDesc] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [servicio, setServicio] = useState<TiendaServicio | "">("");
  const [images, setImages] = useState<string[]>([]);
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [imageMsg, setImageMsg] = useState<string | null>(null);

  const isAdmin = !!me?.is_admin;

  // A1: la lista admin es require_admin (403 para prueba), así que el
  // rol prueba carga la lista PÚBLICA (solo activos, sin borradores)
  // como vista de solo lectura; el admin carga la lista admin.
  const load = useCallback(async (admin: boolean) => {
    try {
      const rows = admin ? await api.listAdminProducts() : await api.listProducts();
      if (isCancelled()) return;
      setItems(rows);
      setLoadError(null);
    } catch (e) {
      if (isCancelled()) return;
      setLoadError(e);
    }
  }, []);

  useEffect(() => {
    api.me().then((v) => { if (!isCancelled()) { setMe(v); load(!!v?.is_admin); } }).catch(() => { if (!isCancelled()) { setMe(null); load(false); } });
  }, [load]);

  const categories = useMemo(() => {
    const seen = new Set<string>(TIENDA_SEED_CATEGORIES);
    for (const it of items ?? []) if (it.category.trim()) seen.add(it.category);
    return [...seen].sort((a, b) => a.localeCompare(b));
  }, [items]);

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const rows = items ?? [];
    if (!q) return rows;
    return rows.filter((it) => [it.name, it.sku, it.description, it.category, it.slug].join(" ").toLowerCase().includes(q));
  }, [items, filter]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setPriceUsd("");
    setSku("");
    setStockQty("");
    setAvailable(true);
    setCategory("");
    setType("producto");
    setStatus("activo");
    setSlug("");
    setSlugTouched(false);
    setSeoTitle("");
    setSeoDesc("");
    setExternalUrl("");
    setServicio("");
    setImages([]);
    setMainImage(null);
    setNewImageUrl("");
    setImageMsg(null);
    setEditing(null);
  };

  const startEdit = (it: TiendaProduct) => {
    setEditing(it);
    setName(it.name);
    setDescription(it.description);
    setPriceUsd(it.price_cents === null ? "" : String(it.price_cents / 100));
    setSku(it.sku);
    setStockQty(it.stock === null ? "" : String(it.stock));
    setAvailable(it.available);
    setCategory(it.category);
    setType(it.type);
    setStatus(it.status);
    setSlug(it.slug);
    setSlugTouched(true);
    setSeoTitle(it.seo_title);
    setSeoDesc(it.seo_description);
    setExternalUrl(it.external_url ?? "");
    setServicio(it.servicio ?? "");
    setImages(it.images);
    setMainImage(it.main_image);
    setNewImageUrl("");
    nameRef.current?.focus();
  };

  const onNameChange = (v: string) => {
    setName(v);
    if (!slugTouched) setSlug(slugifyTienda(v));
  };

  const addImage = () => {
    const url = newImageUrl.trim();
    if (!/^https?:\/\/.+/.test(url)) return;
    if (images.includes(url)) return;
    // B4: el backend admite 10 imágenes como máximo; cortar en cliente
    // con mensaje en vez de fallar al guardar con error genérico.
    if (images.length >= 10) {
      setImageMsg(r.imagesLimit);
      return;
    }
    setImageMsg(null);
    setImages((prev) => [...prev, url]);
    if (images.length === 0) setMainImage(url);
    setNewImageUrl("");
  };

  const removeImage = (url: string) => {
    setImages((prev) => prev.filter((u) => u !== url));
    if (mainImage === url) setMainImage(null);
    setImageMsg(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const finalSlug = slug.trim() || slugifyTienda(name);
      if (!finalSlug) {
        setError(r.saveError);
        setBusy(false);
        return;
      }
      // M2: validar precio/stock en cliente ANTES de enviar. Sin esto,
      // un valor negativo o no numérico se convertía en 0 y se guardaba
      // un producto a $0.00 con mensaje de éxito. Vacío = null (sin
      // precio / sin control de stock), como antes.
      const priceRaw = priceUsd.trim();
      const stockRaw = stockQty.trim();
      const priceNum = priceRaw === "" ? null : Number(priceRaw);
      if (priceNum !== null && (!Number.isFinite(priceNum) || priceNum < 0)) {
        setError(r.invalidPrice);
        setBusy(false);
        return;
      }
      const stockNum = stockRaw === "" ? null : Number(stockRaw);
      if (stockNum !== null && (!Number.isFinite(stockNum) || stockNum < 0 || !Number.isInteger(stockNum))) {
        setError(r.invalidStock);
        setBusy(false);
        return;
      }
      const price = priceNum === null ? null : Math.round(priceNum * 100);
      const stock = stockNum;
      const body: TiendaProductInput = {
        slug: finalSlug,
        name: name.trim(),
        description: description.trim(),
        type,
        price_cents: price,
        currency: "USD",
        sku: sku.trim(),
        stock,
        available,
        category: category.trim(),
        images,
        main_image: mainImage ?? images[0] ?? null,
        status,
        seo_title: seoTitle.trim() || name.trim(),
        seo_description: seoDesc.trim(),
        external_url: externalUrl.trim() || null,
        servicio: type === "servicio" && servicio ? servicio : null,
      };
      if (editing) {
        await api.updateProduct(editing.id, body);
        setMsg(r.updated);
      } else {
        await api.createProduct(body);
        setMsg(r.saved);
      }
      resetForm();
      await load(isAdmin);
    } catch (err) {
      setError(r.saveError);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (it: TiendaProduct) => {
    if (!(await confirm(r.deleteConfirm.replace("{nombre}", it.name)))) return;
    setError(null);
    try {
      await api.deleteProduct(it.id);
      await load(isAdmin);
    } catch (err) {
      setError(r.deleteError);
    }
  };

  const fmtPrice = (p: TiendaProduct) =>
    p.price_cents === null ? r.quotePrice : formatMoney(p.price_cents / 100, "USD", locale);

  return (
    <>
      {dialog}
      <Panel
        title={r.panelTitle}
        badge={
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
            {items === null ? r.loading : r.summary.replace("{n}", String(items.length))}
          </span>
        }
      >
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">
          {r.intro}
          {!isAdmin && r.readOnly}
        </p>

        {isAdmin && (
          <form onSubmit={save} className="space-y-3">
            <Field label={r.nameAria}>
              <input
                ref={nameRef}
                aria-label={r.nameAria}
                className={inputCls}
                placeholder={r.namePlaceholder}
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                required
                maxLength={200}
                autoComplete="off"
              />
            </Field>
            <Field label={r.descAria}>
              <textarea
                aria-label={r.descAria}
                className={inputCls}
                placeholder={r.descPlaceholder}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">{r.priceLabel}</span>
                  <input
                    className={inputCls}
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(e.target.value)}
                    placeholder="19.99"
                  />
                </label>
                <p className="mt-1 text-xs text-zinc-500">{r.priceHint}</p>
              </div>
              <Field label={r.skuAria}>
                <input
                  aria-label={r.skuAria}
                  className={inputCls}
                  placeholder={r.skuPlaceholder}
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  maxLength={64}
                  autoComplete="off"
                />
              </Field>
              <div>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">{r.stockLabel}</span>
                  <input
                    className={inputCls}
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    placeholder="10"
                  />
                </label>
                <p className="mt-1 text-xs text-zinc-500">{r.stockHint}</p>
              </div>
              <div>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">{r.categoryLabel}</span>
                  <input
                    className={inputCls}
                    list="tienda-categorias"
                    placeholder={r.categoryPlaceholder}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                    maxLength={100}
                    autoComplete="off"
                  />
                  <datalist id="tienda-categorias">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-300">{r.typeLabel}</span>
                <select className={inputCls} value={type} onChange={(e) => setType(e.target.value as TiendaProductType)}>
                  <option value="producto">{r.typeProduct}</option>
                  <option value="servicio">{r.typeService}</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-300">{r.statusLabel}</span>
                <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as TiendaProductStatus)}>
                  <option value="activo">{r.statusActive}</option>
                  <option value="borrador">{r.statusDraft}</option>
                </select>
              </label>
              <div>
                <Field label={r.slugAria}>
                  <input
                    aria-label={r.slugAria}
                    className={inputCls}
                    placeholder={r.slugPlaceholder}
                    value={slug}
                    onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }}
                    maxLength={100}
                    autoComplete="off"
                  />
                </Field>
                <p className="mt-1 text-xs text-zinc-500">{r.slugHint}</p>
              </div>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                {r.availableLabel}
              </label>
              <Field label={r.seoTitleAria}>
                <input
                  aria-label={r.seoTitleAria}
                  className={inputCls}
                  placeholder={r.seoTitlePlaceholder}
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  maxLength={200}
                  autoComplete="off"
                />
              </Field>
              <Field label={r.seoDescAria}>
                <input
                  aria-label={r.seoDescAria}
                  className={inputCls}
                  placeholder={r.seoDescPlaceholder}
                  value={seoDesc}
                  onChange={(e) => setSeoDesc(e.target.value)}
                  maxLength={300}
                  autoComplete="off"
                />
              </Field>
              <Field label={r.externalUrlAria}>
                <input
                  aria-label={r.externalUrlAria}
                  className={inputCls}
                  placeholder={r.externalUrlPlaceholder}
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  inputMode="url"
                  autoComplete="off"
                />
              </Field>
              {type === "servicio" && (
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">{r.servicioLabel}</span>
                  <select className={inputCls} value={servicio} onChange={(e) => setServicio(e.target.value as TiendaServicio | "")}>
                    <option value="">{r.servicioNone}</option>
                    {SERVICIOS.map((s) => (
                      <option key={s} value={s}>{t.contacto[`formService${s === "camisetas" ? "Camisetas" : s === "publicitario" ? "Publicitario" : "Marketing"}`]}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div>
              <p className="mb-1 text-xs font-medium text-zinc-300">{r.imagesTitle}</p>
              {images.length === 0 ? (
                <p className="text-sm text-zinc-500">{r.noImages}</p>
              ) : (
                <ul className="space-y-2">
                  {images.map((url) => (
                    <li key={url} className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
                      <span className="min-w-0 flex-1 break-all text-xs text-zinc-300">{url}</span>
                      {mainImage === url ? (
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">{r.mainImageBadge}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setMainImage(url)}
                          className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                        >
                          {r.setMainImage}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(url)}
                        aria-label={`${r.removeImage}: ${url}`}
                        className="min-h-[44px] rounded-lg border border-red-900/60 px-3 py-1.5 text-xs text-red-400 hover:bg-red-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                      >
                        {r.removeImage}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-2 flex gap-2">
                <input
                  aria-label={r.imagesTitle}
                  className={inputCls}
                  placeholder={r.imageUrlPlaceholder}
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addImage(); } }}
                  inputMode="url"
                  autoComplete="off"
                />
                <button
                  type="button"
                  onClick={addImage}
                  disabled={!/^https?:\/\/.+/.test(newImageUrl.trim()) || images.length >= 10}
                  className="min-h-[44px] shrink-0 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {r.addImage}
                </button>
              </div>
              {imageMsg && <p className="mt-1 text-xs text-amber-300">{imageMsg}</p>}
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy || !name.trim() || !category.trim()}
                className="min-h-[44px] flex-1 rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? r.saving : editing ? r.updateItem : r.saveItem}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="min-h-[44px] rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                >
                  {r.cancel}
                </button>
              )}
            </div>
            {msg && <p className="text-sm text-emerald-400">{msg}</p>}
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          </form>
        )}

        <div className="mt-4 border-t border-zinc-800 pt-3">
          <Field label={r.searchAria}>
            <input
              aria-label={r.searchAria}
              className={inputCls}
              placeholder={r.searchPlaceholder}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              autoComplete="off"
            />
          </Field>
          {loadError ? <ApiErrorBanner error={loadError} t={t} onRetry={() => load(isAdmin)} /> : null}
          {items === null ? (
            loadError ? null : (
              <ListSkeleton ariaLabel={t.misc.loadingAria} />
            )
          ) : visible.length === 0 ? (
            <EmptyState
              text={items.length === 0 ? r.emptyItems : r.noMatch}
              actionLabel={isAdmin && items.length === 0 ? r.addFirst : undefined}
              onAction={isAdmin && items.length === 0 ? () => nameRef.current?.focus() : undefined}
            />
          ) : (
            <ul className="mt-3 space-y-3">
              {visible.map((it) => (
                <li key={it.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 shadow-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    {it.main_image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.main_image} alt="" loading="lazy" className="h-10 w-14 rounded object-cover" />
                    )}
                    <span className="text-sm font-semibold text-zinc-100">{it.name}</span>
                    {it.sku && (
                      <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-300">{it.sku}</span>
                    )}
                    <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-300">
                      {it.type === "servicio" ? r.typeService : r.typeProduct}
                    </span>
                    {it.status === "borrador" ? (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">{r.draftBadge}</span>
                    ) : (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">{r.statusActive}</span>
                    )}
                    {!it.available && (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">{r.unavailable}</span>
                    )}
                    <span className="ml-auto flex items-center gap-2">
                      <a
                        href={`/tienda/${it.slug}`}
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                      >
                        {r.viewDetails}
                      </a>
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => startEdit(it)}
                            className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                          >
                            {r.edit}
                          </button>
                          <button
                            onClick={() => remove(it)}
                            className="min-h-[44px] rounded-lg border border-red-900/60 px-3 py-1.5 text-xs text-red-400 transition-colors hover:bg-red-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                          >
                            {r.delete}
                          </button>
                        </>
                      )}
                    </span>
                  </div>
                  {it.description && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">{it.description}</p>}
                  <p className="mt-1.5 text-sm text-zinc-400">
                    {fmtPrice(it)} · {it.category} ·{" "}
                    {it.stock === null ? r.stockAvailable : it.stock > 0 ? r.stockCount.replace("{n}", String(it.stock)) : r.stockOut}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>
    </>
  );
}
