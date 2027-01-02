"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError, type MeResponse, type Recommendation, type RecommendationCategory } from "../lib/api";
import { Panel } from "./Panel";
import { ShareButtons } from "./ShareButtons";
import { useConfirm, Field, SearchInput } from "./ui";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";
import { safeHttpHref } from "../lib/urls";
import { matchesRecomendacionesSearch } from "../lib/recomendacionesSearch";

const inputCls =
  "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-amber-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40";

/** Recomendaciones: el admin recomienda cursos de Estudiar y herramientas
 * de Crear. La lista empieza VACÍA — aquí nada se inventa. Prueba solo
 * lee. */
export function RecomendacionesPanel() {
  const isCancelled = useCancelled();
  const { t, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const { confirm, dialog } = useConfirm(t);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [rows, setRows] = useState<Recommendation[] | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState<RecommendationCategory>("curso");
  const [editing, setEditing] = useState<Recommendation | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Búsqueda + filtro por categoría (2026-12-05): la lista solo se
  // podía recorrer entera; con varias recomendaciones no se encontraba
  // una en concreto. Mismo patrón que la búsqueda de Espacio
  // (2026-12-04): filtra en cliente dentro de un useMemo, por título
  // o descripción, más categoría (curso / herramienta); sin cambios
  // de endpoints ni de datos.
  // Ampliada (2026-12-15, Estudiar): también por enlace y por
  // categoría (valor del API y su etiqueta localizada), para pegar
  // la URL recomendada o teclear "herramienta" / "tool" y ver ese
  // grupo sin tocar el select, mismo patrón que Videos (2026-12-06)
  // y Talento (2026-12-14). Solo filtra en cliente.
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | RecommendationCategory>("all");
  const visible = useMemo(() => {
    if (rows === null) return null;
    const q = search.trim().toLowerCase();
    // Ampliada (2026-12-31, Estudiar): también por fecha de alta y
    // actualización (ISO y formateada), texto en
    // lib/recomendacionesSearch.ts. Solo filtra en cliente.
    const fmtDate = (iso: string | null) => {
      if (!iso) return "";
      const d = new Date(iso);
      return Number.isNaN(d.getTime())
        ? ""
        : d.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
    };
    return rows.filter(
      (r) =>
        (categoryFilter === "all" || r.category === categoryFilter) &&
        matchesRecomendacionesSearch(
          r,
          q,
          r.category === "curso" ? t.recomendaciones.catCourse : t.recomendaciones.catTool,
          fmtDate,
        ),
    );
  }, [rows, search, categoryFilter, t, locale]);
  // Con búsqueda o filtro activo el badge muestra "visibles / total",
  // mismo patrón que Talento, Planillas, Clases, Facturas, Control de
  // usuarios y Espacio; sin filtro, solo el total como antes.
  const filtering = search.trim() !== "" || categoryFilter !== "all";

  const isAdmin = !!me?.is_admin;

  const load = useCallback(async () => {
    try {
      const _load1 = await api.listRecommendations();
      if (isCancelled()) return;
      setRows(_load1);
    } catch {
      setRows([]);
    }
  }, []);

  useEffect(() => {
    api.me().then((v) => { if (!isCancelled()) setMe(v); }).catch(() => { if (!isCancelled()) setMe(null); });
    load();
  }, [load]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setUrl("");
    setCategory("curso");
    setEditing(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      if (editing) {
        await api.updateRecommendation(editing.id, { title: title.trim(), description, url, category });
        setMsg(t.recomendaciones.msgUpdated);
      } else {
        await api.createRecommendation({ title: title.trim(), description, url, category });
        setMsg(t.recomendaciones.msgSaved);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(t.recomendaciones.errSave);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (r: Recommendation) => {
    if (!(await confirm(t.recomendaciones.confirmDelete.replace("{titulo}", r.title)))) return;
    setError(null);
    try {
      await api.deleteRecommendation(r.id);
      await load();
    } catch (err) {
      setError(t.recomendaciones.errDelete);
    }
  };

  const startEdit = (r: Recommendation) => {
    setEditing(r);
    setTitle(r.title);
    setDescription(r.description);
    setUrl(r.url);
    setCategory(r.category);
  };

  return (
    <>
      {dialog}
    <Panel
      title={t.recomendaciones.panelTitle}
      badge={
        <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
          {rows === null
            ? t.recomendaciones.badgeLoading
            : filtering
              ? t.recomendaciones.recsCountFiltered.replace("{v}", String(visible?.length ?? 0)).replace("{n}", String(rows.length))
              : `${rows.length} ${t.recomendaciones.recsWord}`}
        </span>
      }
    >
      <p className="mb-3 text-xs leading-relaxed text-zinc-400">
        {t.recomendaciones.intro}
        {!isAdmin && t.recomendaciones.readonly}
      </p>

      {isAdmin && (
        <form onSubmit={save} className="space-y-3">
          <Field label={t.recomendaciones.titleAria}><input aria-label={t.recomendaciones.titleAria} className={inputCls} placeholder={t.recomendaciones.titlePlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} autoComplete="off" /></Field>
          <Field label={t.recomendaciones.descAria}><textarea aria-label={t.recomendaciones.descAria} className={inputCls} placeholder={t.recomendaciones.descPlaceholder} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></Field>
          <Field label={t.recomendaciones.urlAria}><input aria-label={t.recomendaciones.urlAria} className={inputCls} placeholder={t.recomendaciones.urlPlaceholder} value={url} onChange={(e) => setUrl(e.target.value)} autoComplete="off" /></Field>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-zinc-400">{t.recomendaciones.categoryLabel}</span>
            <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as RecommendationCategory)}>
              <option value="curso">{t.recomendaciones.catCourse}</option>
              <option value="herramienta">{t.recomendaciones.catTool}</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy || !title.trim()}
              className="flex-1 rounded-lg bg-amber-700 min-h-[44px] px-3 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
            >
              {busy ? t.recomendaciones.saveBusy : editing ? t.recomendaciones.update : t.recomendaciones.publish}
            </button>
            {editing && (
              <button type="button" onClick={resetForm} className="min-h-[44px] rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
                {t.recomendaciones.cancelBtn}
              </button>
            )}
          </div>
          {msg && <p className="text-sm text-emerald-400">{msg}</p>}
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        </form>
      )}

      <div className="mt-4 border-t border-zinc-800 pt-3">
        {rows !== null && rows.length > 0 && (
          <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
            <Field label={t.recomendaciones.searchAria}>
              <SearchInput
                className={inputCls}
                value={search}
                onChange={setSearch}
                placeholder={t.recomendaciones.searchPlaceholder}
                aria-label={t.recomendaciones.searchAria}
              />
            </Field>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-zinc-400">{t.recomendaciones.filterCategoryAria}</span>
              <select
                className={inputCls}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as "all" | RecommendationCategory)}
                aria-label={t.recomendaciones.filterCategoryAria}
              >
                <option value="all">{t.recomendaciones.filterAllCategories}</option>
                <option value="curso">{t.recomendaciones.catCourse}</option>
                <option value="herramienta">{t.recomendaciones.catTool}</option>
              </select>
            </label>
          </div>
        )}
        {visible === null ? (
          <p className="py-2 text-sm text-zinc-400">{t.recomendaciones.loadingRecs}</p>
        ) : visible.length === 0 ? (
          <p className="py-2 text-sm text-zinc-400">
            {filtering ? t.recomendaciones.emptyFilteredSearch : t.recomendaciones.emptyRecs}
          </p>
        ) : (
          <ul className="space-y-3">
            {visible.map((r) => {
              // F4 (2026-11-23, B3): solo http/https llega a href; un
              // esquema no admitido (p. ej. javascript:) guardado por
              // otra vía no se enlaza. El texto visible sigue siendo la
              // URL guardada.
              const safeUrl = safeHttpHref(r.url);
              return (
              <li key={r.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${r.category === "curso" ? "bg-emerald-500/15 text-emerald-300" : "bg-violet-500/15 text-violet-300"}`}>
                    {r.category === "curso" ? t.recomendaciones.catCourse : t.recomendaciones.catTool}
                  </span>
                  <span className="text-sm font-semibold text-zinc-100">{r.title}</span>
                  {isAdmin && (
                    <span className="ml-auto flex gap-2">
                      <button onClick={() => startEdit(r)} className="min-h-[44px] rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
                        {t.recomendaciones.editBtn}
                      </button>
                      <button onClick={() => remove(r)} className="min-h-[44px] rounded-lg border border-red-900/60 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
                        {t.recomendaciones.deleteBtn}
                      </button>
                    </span>
                  )}
                </div>
                {r.description && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">{r.description}</p>}
                {safeUrl && (
                  <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="mt-1.5 block truncate text-sm font-medium text-emerald-400 hover:underline">
                    {r.url} ↗
                  </a>
                )}
                {/* Compartir la recomendación con su URL real (2026-12-09). */}
                {safeUrl && (
                  <div className="mt-2">
                    <ShareButtons url={safeUrl} title={r.title} compact />
                  </div>
                )}
              </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
    </>
  );
}
