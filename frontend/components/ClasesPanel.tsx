"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  api, ApiError, isGuest,
  type EduClass, type EduClassKind, type EduProgress, type MeResponse,
} from "../lib/api";
import { Panel } from "./Panel";
import { Skeleton } from "./Skeleton";
import { ClasesHerramientas } from "./ClasesHerramientas";
import { ClassQuiz } from "./ClassQuiz";
import { ShareButtons } from "./ShareButtons";
import { useConfirm, Field, ApiErrorBanner, apiErrorText, SearchInput } from "./ui";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";
import { normalizeClassUrl } from "../lib/urls";
import { matchesClasesSearch } from "../lib/clasesSearch";

const inputCls =
  "w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:border-sky-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40";

const fmtDateTime = (iso: string | null, locale: string) =>
  iso
    ? new Date(iso).toLocaleDateString(locale, {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : null;

function ClassSection({ kind, isAdmin, progress, onToggleComplete }: {
  kind: EduClassKind;
  isAdmin: boolean;
  // Fase 5a, tarea 4: progreso propio (null para el invitado, que no
  // tiene fila de usuario y no marca clases).
  progress: EduProgress | null;
  onToggleComplete: (classId: number, completed: boolean) => Promise<void>;
}) {
  const isCancelled = useCancelled();
  const { t, lang } = useLanguage();
  const { confirm, dialog } = useConfirm(t);
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [rows, setRows] = useState<EduClass[] | null>(null);
  // E4: el error de carga es un estado propio: un fallo ya no se disfraza
  // de lista vacía (antes el catch hacía setRows([])).
  const [loadError, setLoadError] = useState<unknown>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [scheduled, setScheduled] = useState("");
  const [duration, setDuration] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // E6: formulario colapsable, cerrado por defecto; la lista va primero.
  const [showForm, setShowForm] = useState(false);
  // E8: borrar con estado por fila (doble clic ya no dispara dos borrados).
  const [deletingId, setDeletingId] = useState<number | null>(null);
  // Fase 5a, tarea 4: marcado de clase completada, con estado por fila.
  const [progressBusyId, setProgressBusyId] = useState<number | null>(null);
  const [progressErrorId, setProgressErrorId] = useState<number | null>(null);

  const toggleComplete = async (c: EduClass) => {
    if (progress === null) return;
    const done = progress.completed_class_ids.includes(c.id);
    setProgressBusyId(c.id);
    setProgressErrorId(null);
    try {
      await onToggleComplete(c.id, !done);
    } catch {
      setProgressErrorId(c.id);
    } finally {
      setProgressBusyId((prev) => (prev === c.id ? null : prev));
    }
  };
  // Búsqueda por título/descripción (2026-11-22): mismo patrón que
  // VideosPanel — solo filtra en cliente, sin cambios de endpoints ni
  // de datos. Clases no tenía búsqueda; con la lista creciendo, el
  // título ya no basta para encontrar una clase.
  const [search, setSearch] = useState("");
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows ?? [];
    // Búsqueda ampliada (2026-12-13): también por URL, para encontrar
    // una clase pegando parte de su enlace (YouTube, Zoom) sin
    // recordar el título exacto. Solo filtra en cliente.
    // Ampliada de nuevo (2026-12-21, Estudiar/Clases): también por
    // fecha programada (ISO y formateada, p. ej. "2026-12"), duración
    // ("60 min") y fecha de alta, con el texto buscable en
    // lib/clasesSearch.ts y tests, mismo patrón que Inventario
    // (2026-12-20).
    return (rows ?? []).filter((c) =>
      matchesClasesSearch(c, q, { fmtDateTime: (iso) => fmtDateTime(iso, locale) }),
    );
  }, [rows, search, locale]);
  // Conteo filtrado (2026-11-25): con búsqueda activa el badge muestra
  // "visibles / total", mismo patrón que Talento, Riesgos, Planillas y
  // Facturas; sin búsqueda, solo el total como antes.

  const isLive = kind === "envivo";
  // E8: aviso de fecha pasada (no bloquea el guardado, solo avisa).
  const scheduledDate = isLive && scheduled ? new Date(scheduled) : null;
  const pastDate =
    scheduledDate !== null && !Number.isNaN(scheduledDate.getTime()) && scheduledDate.getTime() < Date.now();

  const load = useCallback(async () => {
    try {
      const _load1 = await api.listClasses(kind);
      if (isCancelled()) return;
      setRows(_load1);
      setLoadError(null);
    } catch (err) {
      if (isCancelled()) return;
      // Error separado: rows queda en null y la UI muestra el banner con
      // Reintentar en vez de un "todavía no hay clases" falso.
      setLoadError(err);
    }
  }, [kind, isCancelled]);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      // E3 (frontend): normalizar / rechazar la URL antes de enviarla.
      const normalized = normalizeClassUrl(url);
      if ("error" in normalized) throw new Error(t.clases.urlInvalid);
      // E8: duración entero ≥ 1.
      let durationMin: number | null = null;
      if (duration.trim() !== "") {
        if (!/^\d+$/.test(duration.trim()) || Number(duration) < 1) {
          throw new Error(t.clases.durationInvalid);
        }
        durationMin = Number(duration);
      }
      let scheduledAt: string | null = null;
      if (isLive && scheduled) {
        const d = new Date(scheduled);
        if (Number.isNaN(d.getTime())) throw new Error(t.clases.invalidDate);
        scheduledAt = d.toISOString();
      }
      await api.createClass({
        kind,
        title: title.trim(),
        description,
        url: normalized.url,
        scheduled_at: scheduledAt,
        duration_min: durationMin,
      });
      setMsg(isLive ? t.clases.msgLive : t.clases.msgRecorded);
      setTitle("");
      setDescription("");
      setUrl("");
      setScheduled("");
      setDuration("");
      setShowForm(false);
      await load();
    } catch (err) {
      // E8: errores del API mapeados por err.key a i18n (apiErrorText); los
      // de validación del cliente llevan su propio mensaje i18n.
      setError(
        err instanceof ApiError
          ? apiErrorText(err, t)
          : t.clases.errSave
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: EduClass) => {
    if (!(await confirm(t.clases.confirmDelete.replace("{titulo}", c.title)))) return;
    setError(null);
    setDeletingId(c.id);
    try {
      await api.deleteClass(c.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? apiErrorText(err, t) : t.clases.errDelete);
    } finally {
      setDeletingId((prev) => (prev === c.id ? null : prev));
    }
  };

  return (
    <>
      {dialog}
    <Panel
      title={isLive ? t.clases.liveTitle : t.clases.recordedTitle}
      badge={
        <span aria-live="polite" className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isLive ? "bg-red-500/15 text-red-300" : "bg-sky-500/15 text-sky-300"}`}>
          {rows === null
            ? t.clases.badgeLoading
            : search.trim() !== ""
              ? `${visible.length} / ${rows.length} ${t.clases.classMany}`
              : `${rows.length} ${rows.length === 1 ? t.clases.classOne : t.clases.classMany}`}
        </span>
      }
    >
      <p className="mb-3 text-xs leading-relaxed text-slate-400">
        {isLive ? t.clases.liveIntro : t.clases.recordedIntro}
        {!isAdmin && t.clases.readonly}
      </p>

      {isAdmin && (
        <button
          type="button"
          data-no-swipe
          onClick={() => setShowForm((v) => !v)}
          aria-expanded={showForm}
          className="mb-3 min-h-[44px] rounded-lg border border-zinc-700 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60"
        >
          {showForm ? t.clases.hideForm : t.clases.addClass}
        </button>
      )}

      {rows !== null && rows.length > 0 && (
        <div data-no-swipe className="mb-3">
          <SearchInput
            aria-label={t.clases.searchAria}
            className={inputCls}
            placeholder={t.clases.searchPlaceholder}
            value={search}
            onChange={setSearch}
            maxLength={200}
          />
        </div>
      )}

      <div className="border-t border-zinc-800 pt-3">
        {loadError ? (
          <ApiErrorBanner error={loadError} t={t} onRetry={load} />
        ) : rows === null ? (
          <div className="space-y-3 py-2" aria-label={t.clases.loadingClasses}>
            <Skeleton className="h-20 w-full" ariaLabel={t.clases.loadingClasses} />
            <Skeleton className="h-20 w-full" ariaLabel={t.clases.loadingClasses} />
          </div>
        ) : rows.length === 0 ? (
          <p className="fintech-empty">
            {isLive
              ? t.clases.emptyLive
              : t.clases.emptyRecorded}
          </p>
        ) : visible.length === 0 ? (
          <p className="fintech-empty">{t.clases.noResults}</p>
        ) : (
          <ul className="divide-y divide-zinc-800/70">
            {visible.map((c) => (
              <li key={c.id} className="py-3">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-semibold text-zinc-100">{c.title}</span>
                  {c.scheduled_at && <span className="text-xs text-zinc-400">{fmtDateTime(c.scheduled_at, locale)}</span>}
                  {c.duration_min && <span className="text-xs text-zinc-400">{c.duration_min} min</span>}
                  <span className="ml-auto flex flex-wrap items-center gap-2">
                    {c.url && (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-xs font-semibold text-white ${isLive ? "bg-red-600 hover:bg-red-700 active:bg-red-700" : "bg-sky-700 hover:bg-sky-800 active:bg-sky-800"}`}
                      >
                        {isLive ? t.clases.joinLive : t.clases.watchRecorded}
                      </a>
                    )}
                    {/* Compartir la clase con su URL real (2026-12-09). */}
                    {c.url && <ShareButtons url={c.url} title={c.title} compact />}
                    {isAdmin && (
                      <button
                        data-no-swipe
                        onClick={() => remove(c)}
                        disabled={deletingId === c.id}
                        aria-label={t.clases.deleteAria.replace("{titulo}", c.title)}
                        className="min-h-[44px] rounded-lg border border-red-900/60 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-950/50 active:bg-red-950/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
                      >
                        {deletingId === c.id ? t.clases.deleteBusy : t.clases.deleteBtn}
                      </button>
                    )}
                  </span>
                </div>
                {c.description && <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{c.description}</p>}
                {progress !== null && (
                  <div className="mt-2">
                    <button
                      data-no-swipe
                      type="button"
                      onClick={() => toggleComplete(c)}
                      disabled={progressBusyId === c.id}
                      aria-pressed={progress.completed_class_ids.includes(c.id)}
                      className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 disabled:opacity-50 ${
                        progress.completed_class_ids.includes(c.id)
                          ? "border-emerald-700 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                          : "border-zinc-700 text-slate-200 hover:bg-zinc-800"
                      }`}
                    >
                      {progressBusyId === c.id
                        ? t.clases.progressMarkBusy
                        : progress.completed_class_ids.includes(c.id)
                          ? t.clases.progressUnmark
                          : t.clases.progressMark}
                    </button>
                    {progressErrorId === c.id && (
                      <p role="alert" className="mt-1 text-xs text-red-400">{t.clases.progressErr}</p>
                    )}
                  </div>
                )}
                {progress !== null && <ClassQuiz classId={c.id} isAdmin={isAdmin} />}
              </li>
            ))}
          </ul>
        )}
      </div>

      {isAdmin && showForm && (
        <form onSubmit={add} data-no-swipe className="mt-4 space-y-3 border-t border-zinc-800 pt-4">
          <Field label={t.clases.titleAria}><input aria-label={t.clases.titleAria} className={inputCls} placeholder={t.clases.titlePlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} autoComplete="off" /></Field>
          <Field label={t.clases.descAria}><textarea aria-label={t.clases.descAria} className={inputCls} placeholder={t.clases.descPlaceholder} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></Field>
          <Field label={t.clases.urlAria}><input aria-label={t.clases.urlAria} type="url" className={inputCls} placeholder={isLive ? t.clases.urlPlaceholderLive : t.clases.urlPlaceholderRecorded} value={url} onChange={(e) => setUrl(e.target.value)} maxLength={500} autoComplete="off" /></Field>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {isLive && (
              <label className="text-xs text-slate-400">{t.clases.dateLabel}
                <input className={`${inputCls} mt-1`} type="datetime-local" value={scheduled} onChange={(e) => setScheduled(e.target.value)} />
                {pastDate && <span className="mt-1 block text-xs text-amber-400">{t.clases.pastDateWarn}</span>}
              </label>
            )}
            <label className="text-xs text-slate-400">{t.clases.durationLabel}
              <input className={`${inputCls} mt-1`} type="number" min="1" step="1" value={duration} onChange={(e) => setDuration(e.target.value)} />
            </label>
          </div>
          <button
            type="submit"
            disabled={busy || !title.trim()}
            className="w-full rounded-lg bg-sky-700 min-h-[44px] px-3 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 active:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
          >
            {busy ? t.clases.saveBusy : isLive ? t.clases.saveLive : t.clases.saveRecorded}
          </button>
          {msg && <p className="text-sm text-emerald-400">{msg}</p>}
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        </form>
      )}
    </Panel>
    </>
  );
}

export function ClasesPanel() {
  const isCancelled = useCancelled();
  const { t } = useLanguage();
  const [me, setMe] = useState<MeResponse | null>(null);
  // E4: el fallo de api.me() también se muestra (antes se tragaba en silencio).
  const [meError, setMeError] = useState<unknown>(null);
  const isAdmin = !!me?.is_admin;
  // Fase 5a, tarea 4: progreso propio (null para el invitado).
  const [progress, setProgress] = useState<EduProgress | null>(null);
  const [progressError, setProgressError] = useState<unknown>(null);

  const loadProgress = useCallback(async () => {
    // Invitado: sin fila de usuario no hay progreso que cargar (el
    // endpoint responde 401); no se pide para no disparar el redirect.
    if (isGuest()) {
      setProgress(null);
      setProgressError(null);
      return;
    }
    try {
      const p = await api.getProgress();
      if (isCancelled()) return;
      setProgress(p);
      setProgressError(null);
    } catch (err) {
      if (isCancelled()) return;
      setProgress(null);
      setProgressError(err);
    }
  }, [isCancelled]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const handleToggleComplete = useCallback(async (classId: number, completed: boolean) => {
    const next = completed
      ? await api.completeClass(classId)
      : await api.uncompleteClass(classId);
    setProgress(next);
  }, []);

  const loadMe = useCallback(async () => {
    // Invitado (Fase 1): nunca es admin y /me no tiene fila de usuario —
    // no se pide, para que un 401 no expulse la prueba.
    if (isGuest()) {
      setMe(null);
      setMeError(null);
      return;
    }
    try {
      const v = await api.me();
      if (isCancelled()) return;
      setMe(v);
      setMeError(null);
    } catch (err) {
      if (isCancelled()) return;
      setMe(null);
      setMeError(err);
    }
  }, [isCancelled]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  return (
    <div className="space-y-4">
      {meError !== null ? <ApiErrorBanner error={meError} t={t} onRetry={loadMe} /> : null}
      {progressError !== null ? <ApiErrorBanner error={progressError} t={t} onRetry={loadProgress} /> : null}
      {progress !== null && (
        <Panel title={t.clases.progressTitle}>
          {progress.total === 0 ? (
            <p className="text-sm text-slate-400">{t.clases.progressEmpty}</p>
          ) : (
            <>
              <p className="text-sm font-semibold text-slate-100">
                {t.clases.progressOverall
                  .replace("{completed}", String(progress.completed))
                  .replace("{total}", String(progress.total))
                  .replace("{pct}", String(progress.pct))}
              </p>
              <div
                className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800"
                role="progressbar"
                aria-valuenow={progress.pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={t.clases.progressTitle}
              >
                <div className="h-full rounded-full bg-indigo-500" style={{ width: `${progress.pct}%` }} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {t.clases.progressRecorded
                  .replace("{completed}", String(progress.by_kind.grabada.completed))
                  .replace("{total}", String(progress.by_kind.grabada.total))
                  .replace("{pct}", String(progress.by_kind.grabada.pct))}
                {progress.by_kind.grabada.total > 0 && progress.by_kind.grabada.pct === 100 && (
                  <>
                    {" · "}
                    <Link href="/estudiar/certificado/grabada" className="font-semibold text-indigo-300 underline underline-offset-2 hover:text-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60">
                      {t.clases.certView}
                    </Link>
                  </>
                )}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {t.clases.progressLive
                  .replace("{completed}", String(progress.by_kind.envivo.completed))
                  .replace("{total}", String(progress.by_kind.envivo.total))
                  .replace("{pct}", String(progress.by_kind.envivo.pct))}
                {progress.by_kind.envivo.total > 0 && progress.by_kind.envivo.pct === 100 && (
                  <>
                    {" · "}
                    <Link href="/estudiar/certificado/envivo" className="font-semibold text-indigo-300 underline underline-offset-2 hover:text-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60">
                      {t.clases.certView}
                    </Link>
                  </>
                )}
              </p>
            </>
          )}
        </Panel>
      )}
      <ClassSection kind="grabada" isAdmin={isAdmin} progress={progress} onToggleComplete={handleToggleComplete} />
      <ClassSection kind="envivo" isAdmin={isAdmin} progress={progress} onToggleComplete={handleToggleComplete} />
      {/* Herramientas montadas UNA vez (no dentro de ClassSection, que se duplica). */}
      <ClasesHerramientas />
    </div>
  );
}
