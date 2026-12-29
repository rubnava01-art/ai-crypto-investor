"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, type ComplianceCategory, type ComplianceItem, type ComplianceStatus, type MeResponse } from "../lib/api";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";
import { Panel } from "./Panel";
import { matchesComplianceSearch } from "../lib/privacidadSearch";
import { useConfirm, Field, SearchInput } from "./ui";

const inputCls =
  "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

const CATEGORY_ORDER: ComplianceCategory[] = [
  "documentos",
  "cookies",
  "datos",
  "transparencia",
  "accesibilidad",
  "negocio",
];

function statusCls(s: ComplianceStatus) {
  if (s === "completado") return "bg-emerald-500/15 text-emerald-300";
  if (s === "en_proceso") return "bg-amber-500/15 text-amber-300";
  return "bg-zinc-500/15 text-zinc-300";
}

/** Privacidad y cumplimiento: el centro interno de tareas de privacidad,
 * protección de datos, accesibilidad y cumplimiento del sitio, con las
 * 20 tareas que Rubén definió en 6 grupos. Solo el admin edita; prueba
 * solo lee. Las tareas empiezan pendientes y solo se marcan hechas a
 * mano — aquí nada se da por hecho. Esta sección gestiona tareas: no
 * publica textos legales ni afirma que el sitio ya cumple. */
export function PrivacidadPanel() {
  const isCancelled = useCancelled();
  const { t, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const { confirm, dialog } = useConfirm(t);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [rows, setRows] = useState<ComplianceItem[] | null>(null);
  const [filter, setFilter] = useState<"todas" | ComplianceCategory>("todas");
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState<ComplianceCategory>("documentos");
  const [statusValue, setStatusValue] = useState<ComplianceStatus>("pendiente");
  const [editing, setEditing] = useState<ComplianceItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = !!me?.is_admin;

  // Etiquetas visibles (los valores enviados al backend no cambian:
  // siguen siendo los identificadores en español).
  const categoryLabel = (c: ComplianceCategory) =>
    c === "documentos" ? t.privacidad.catDocumentos
    : c === "cookies" ? t.privacidad.catCookies
    : c === "datos" ? t.privacidad.catDatos
    : c === "transparencia" ? t.privacidad.catTransparencia
    : c === "accesibilidad" ? t.privacidad.catAccesibilidad
    : t.privacidad.catNegocio;

  const statusLabel = (s: ComplianceStatus) =>
    s === "completado" ? t.privacidad.statusCompletado
    : s === "en_proceso" ? t.privacidad.statusEnProceso
    : t.privacidad.statusPendiente;

  const load = useCallback(async () => {
    try {
      const _load1 = await api.listComplianceItems();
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

  const done = useMemo(() => (rows ?? []).filter((r) => r.status === "completado").length, [rows]);
  const total = rows?.length ?? 0;

  const visible = useMemo(() => {
    if (!rows) return null;
    const list = filter === "todas" ? rows : rows.filter((r) => r.category === filter);
    // Búsqueda (2026-12-08): antes solo se podía filtrar por grupo; ahora
    // también busca por título, descripción o notas, mismo patrón que
    // Talento/Riesgos/Planillas. Solo filtra en cliente.
    const q = query.trim().toLowerCase();
    // Ampliada (2026-12-26): también por categoría y estado (valor
    // del API + etiqueta localizada) y fechas de alta/actualización
    // (ISO y formateada), texto buscable en lib/privacidadSearch.ts.
    const fmtDate = (iso: string | null) =>
      iso ? new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : null;
    const searched = q
      ? list.filter((r) => matchesComplianceSearch(r, q, {
          categoryLabel: categoryLabel(r.category),
          statusLabel: statusLabel(r.status),
          fmtDate,
        }))
      : list;
    return [...searched].sort((a, b) => {
      const ca = CATEGORY_ORDER.indexOf(a.category);
      const cb = CATEGORY_ORDER.indexOf(b.category);
      return ca - cb || a.id - b.id;
    });
  }, [rows, filter, query, t, locale]);
  const filtering = query.trim() !== "" || filter !== "todas";

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setNotes("");
    setCategory("documentos");
    setStatusValue("pendiente");
    setEditing(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      if (editing) {
        await api.updateComplianceItem(editing.id, { title: title.trim(), description, notes, category, status: statusValue });
        setMsg(t.privacidad.updated);
      } else {
        await api.createComplianceItem({ title: title.trim(), description, notes, category, status: statusValue });
        setMsg(t.privacidad.saved);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(t.privacidad.saveError);
    } finally {
      setBusy(false);
    }
  };

  const quickStatus = async (item: ComplianceItem, s: ComplianceStatus) => {
    setError(null);
    try {
      await api.updateComplianceItem(item.id, { status: s });
      await load();
    } catch (err) {
      setError(t.privacidad.statusError);
    }
  };

  const remove = async (item: ComplianceItem) => {
    if (!(await confirm(t.privacidad.deleteConfirm.replace("{nombre}", item.title)))) return;
    setError(null);
    try {
      await api.deleteComplianceItem(item.id);
      await load();
    } catch (err) {
      setError(t.privacidad.deleteError);
    }
  };

  const startEdit = (item: ComplianceItem) => {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description);
    setNotes(item.notes);
    setCategory(item.category);
    setStatusValue(item.status);
  };

  return (
    <>
      {dialog}
    <Panel
      title={t.privacidad.title}
      badge={
        <span className="flex shrink-0 items-center gap-2">
          {rows !== null && filtering && (
            <span className="whitespace-nowrap rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-300">
              {`${visible?.length ?? 0} / ${total}`}
            </span>
          )}
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
            {rows === null ? t.privacidad.loading : t.privacidad.doneCount.replace("{nombre}", String(done)).replace("{total}", String(total))}
          </span>
        </span>
      }
    >
      <p className="mb-4 text-sm leading-relaxed text-zinc-400">
        {t.privacidad.intro}
        {!isAdmin && t.privacidad.readOnly}
      </p>
      <p className="mb-4 text-sm leading-relaxed text-zinc-400">
        {/* Fase 2 mejoras-v1, tarea 1: el texto público de privacidad
            (borrador) vive en /legal/privacidad; esta sección sigue
            siendo el centro interno de tareas y no publica textos. */}
        <a href="/legal/privacidad" className="font-semibold text-emerald-400 underline underline-offset-2 hover:text-emerald-300">
          {t.privacidad.publicLink}
        </a>
      </p>

      {isAdmin && (
        <form onSubmit={save} className="space-y-3">
          <Field label={t.privacidad.titleAria}><input aria-label={t.privacidad.titleAria} className={inputCls} placeholder={t.privacidad.titlePlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} autoComplete="off" /></Field>
          <Field label={t.privacidad.descAria}><textarea aria-label={t.privacidad.descAria} className={inputCls} placeholder={t.privacidad.descPlaceholder} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></Field>
          <Field label={t.privacidad.notesAria}><textarea aria-label={t.privacidad.notesAria} className={inputCls} placeholder={t.privacidad.notesPlaceholder} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} /></Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-zinc-300">{t.privacidad.groupLabel}</span>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as ComplianceCategory)}>
                {CATEGORY_ORDER.map((c) => (
                  <option key={c} value={c}>{categoryLabel(c)}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-zinc-300">{t.privacidad.statusLabel}</span>
              <select className={inputCls} value={statusValue} onChange={(e) => setStatusValue(e.target.value as ComplianceStatus)}>
                <option value="pendiente">{t.privacidad.statusPendiente}</option>
                <option value="en_proceso">{t.privacidad.statusEnProceso}</option>
                <option value="completado">{t.privacidad.statusCompletado}</option>
              </select>
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy || !title.trim()}
              className="min-h-[44px] flex-1 rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? t.privacidad.saving : editing ? t.privacidad.updateTask : t.privacidad.saveTask}
            </button>
            {editing && (
              <button type="button" onClick={resetForm} className="min-h-[44px] rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950">
                {t.privacidad.cancel}
              </button>
            )}
          </div>
          {msg && <p className="text-sm text-emerald-400">{msg}</p>}
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        </form>
      )}

      {rows !== null && rows.length > 0 && (
        <div className="mt-4">
          <Field label={t.privacidad.searchAria}>
            <SearchInput aria-label={t.privacidad.searchAria} className={inputCls} placeholder={t.privacidad.searchPlaceholder} value={query} onChange={setQuery} />
          </Field>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-1.5">
        <button
          onClick={() => setFilter("todas")}
          className={`min-h-[44px] rounded-full px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${filter === "todas" ? "bg-emerald-700 text-white" : "border border-zinc-700 text-zinc-300 hover:bg-zinc-800"}`}
        >
          {t.privacidad.allFilter}
        </button>
        {CATEGORY_ORDER.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`min-h-[44px] rounded-full px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${filter === c ? "bg-emerald-700 text-white" : "border border-zinc-700 text-zinc-300 hover:bg-zinc-800"}`}
          >
            {categoryLabel(c)}
          </button>
        ))}
      </div>

      <div className="mt-4 border-t border-zinc-800 pt-3">
        {visible === null ? (
          <p className="py-2 text-sm text-zinc-400">{t.privacidad.loadingTasks}</p>
        ) : visible.length === 0 ? (
          <p className="py-2 text-sm text-zinc-400">{filtering ? t.privacidad.emptyFiltered : t.privacidad.emptyGroup}</p>
        ) : (
          <ul className="space-y-3">
            {visible.map((item) => (
              <li key={item.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-zinc-500/15 px-2.5 py-1 text-xs font-semibold text-zinc-200">
                    {categoryLabel(item.category)}
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusCls(item.status)}`}>
                    {statusLabel(item.status)}
                  </span>
                  <span className="text-sm font-semibold text-zinc-100">{item.title}</span>
                  {isAdmin && (
                    <span className="ml-auto flex flex-wrap gap-2">
                      <Field label={t.privacidad.changeStatusAria}><select
                        aria-label={t.privacidad.changeStatusAria}
                        className="min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                        value={item.status}
                        onChange={(e) => quickStatus(item, e.target.value as ComplianceStatus)}
                      >
                        <option value="pendiente">{t.privacidad.statusPendiente}</option>
                        <option value="en_proceso">{t.privacidad.statusEnProceso}</option>
                        <option value="completado">{t.privacidad.statusCompletado}</option>
                      </select></Field>
                      <button onClick={() => startEdit(item)} className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950">
                        {t.privacidad.edit}
                      </button>
                      <button onClick={() => remove(item)} className="min-h-[44px] rounded-lg border border-red-900/60 px-3 py-1.5 text-xs text-red-400 transition-colors hover:bg-red-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950">
                        {t.privacidad.delete}
                      </button>
                    </span>
                  )}
                </div>
                {item.description && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">{item.description}</p>}
                {item.notes && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-400">{t.privacidad.notesPrefix}{item.notes}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
    </>
  );
}
