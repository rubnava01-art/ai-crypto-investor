"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  api,
  ApiError,
  type CrmContact,
  type DigitalProject,
  type DigitalStage,
  type DigitalTask,
  type MeResponse,
} from "../lib/api";
import { Panel } from "./Panel";
import { useConfirm, Field } from "./ui";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";
import { matchesDesarrolloSearch } from "../lib/desarrolloSearch";

const inputCls =
  "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-sky-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40";


/** Desarrollo digital: seguimiento de la adaptación digital de empresas.
 * Cada proyecto se liga a un contacto del CRM (la empresa), avanza por
 * etapas y tiene tareas y notas. Empieza VACÍO. Solo el admin escribe;
 * prueba solo lee. */
function ProjectTasks({ project, isAdmin }: { project: DigitalProject; isAdmin: boolean }) {
  const isCancelled = useCancelled();
  const { t } = useLanguage();
  const { confirm, dialog } = useConfirm(t);
  const [tasks, setTasks] = useState<DigitalTask[] | null>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const _load1 = await api.listDigitalTasks(project.id);
      if (isCancelled()) return;
      setTasks(_load1);
    } catch {
      setTasks([]);
    }
  }, [project.id]);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await api.createDigitalTask(project.id, { title: title.trim() });
      setTitle("");
      await load();
    } catch (err) {
      setError(t.desarrollo.errAddTask);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (tk: DigitalTask) => {
    try {
      await api.updateDigitalTask(tk.id, { done: !tk.done });
      await load();
    } catch (err) {
      setError(t.desarrollo.errUpdateTask);
    }
  };

  const remove = async (tk: DigitalTask) => {
    if (!(await confirm(t.desarrollo.confirmDeleteTask.replace("{titulo}", tk.title)))) return;
    try {
      await api.deleteDigitalTask(tk.id);
      await load();
    } catch (err) {
      setError(t.desarrollo.errDeleteTask);
    }
  };

  return (
    <>
      {dialog}
    <div className="mt-3 border-t border-zinc-800 pt-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">{t.desarrollo.tasksHeading}</p>
      {tasks === null ? (
        <p className="text-sm text-zinc-400">{t.desarrollo.loadingTasks}</p>
      ) : tasks.length === 0 ? (
        <p className="text-sm text-zinc-400">{t.desarrollo.emptyTasks}</p>
      ) : (
        <ul className="space-y-1.5">
          {tasks.map((tk) => (
            <li key={tk.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={tk.done}
                disabled={!isAdmin}
                onChange={() => toggle(tk)}
                aria-label={t.desarrollo.markTask.replace("{titulo}", tk.title)}
                className="h-5 w-5 shrink-0 accent-emerald-600"
              />
              <span className={`flex-1 ${tk.done ? "text-zinc-400 line-through" : "text-zinc-200"}`}>{tk.title}</span>
              {isAdmin && (
                <button onClick={() => remove(tk)} className="min-h-[44px] rounded border border-red-900/60 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
                  {t.desarrollo.deleteBtn}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {isAdmin && (
        <form onSubmit={add} className="mt-2 flex gap-2">
          <Field label={t.desarrollo.newTaskAria} className="flex-1"><input aria-label={t.desarrollo.newTaskAria} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.desarrollo.newTaskPlaceholder} maxLength={256} autoComplete="off" /></Field>
          <button type="submit" disabled={busy || !title.trim()} className="shrink-0 rounded-lg bg-sky-700 min-h-[44px] px-3 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50">
            {t.desarrollo.addTask}
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
    </>
  );
}

export function DesarrolloPanel() {
  const isCancelled = useCancelled();
  const { t, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const { confirm, dialog } = useConfirm(t);
  const stages: { value: DigitalStage; label: string }[] = [
    { value: "diagnostico", label: t.desarrollo.stageDiagnostico },
    { value: "propuesta", label: t.desarrollo.stagePropuesta },
    { value: "desarrollo", label: t.desarrollo.stageDesarrollo },
    { value: "entrega", label: t.desarrollo.stageEntrega },
  ];
  const stageLabel = (s: DigitalStage) => stages.find((x) => x.value === s)?.label ?? s;
  const [me, setMe] = useState<MeResponse | null>(null);
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [projects, setProjects] = useState<DigitalProject[] | null>(null);
  const [title, setTitle] = useState("");
  const [contactId, setContactId] = useState<string>("");
  const [stage, setStage] = useState<DigitalStage>("diagnostico");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Búsqueda por texto + filtro por etapa (2026-12-09): título, empresa
  // o notas; se combina con la etapa, mismo patrón que Referidos/
  // Riesgos/Planillas (useMemo + badge "visibles / total" + vacío
  // filtrado diferenciado). La lista ya viene del memo 60 s del
  // cliente, así que filtrar no pega a la red. Desde 2026-12-23 la
  // búsqueda también mira la etapa (API + etiqueta localizada), el
  // avance «2/5» y las fechas (lib/desarrolloSearch.ts).
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<DigitalStage | "">("");
  const visibleProjects = useMemo(
    () => {
      const q = search.trim().toLowerCase();
      const fmtDate = (iso: string | null) =>
        iso ? new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : null;
      return (projects ?? []).filter((p) => {
        if (stageFilter && p.stage !== stageFilter) return false;
        return matchesDesarrolloSearch(p, q, { stageLabel: stageLabel(p.stage), fmtDate });
      });
    },
    // stageLabel depende de t (idioma); locale lo cubre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [projects, search, stageFilter, locale],
  );
  const filtering = search.trim() !== "" || stageFilter !== "";

  const isAdmin = !!me?.is_admin;

  const load = useCallback(async () => {
    try {
      const _load2 = await api.listDigitalProjects();
      if (isCancelled()) return;
      setProjects(_load2);
    } catch {
      setProjects([]);
    }
  }, []);

  useEffect(() => {
    api.me().then((v) => { if (!isCancelled()) setMe(v); }).catch(() => { if (!isCancelled()) setMe(null); });
    api.listContacts().then((v) => { if (!isCancelled()) setContacts(v); }).catch(() => { if (!isCancelled()) setContacts([]); });
    load();
  }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      await api.createDigitalProject({
        title: title.trim(),
        contact_id: contactId ? Number(contactId) : null,
        stage,
        notes,
      });
      setMsg(t.desarrollo.msgCreated);
      setTitle("");
      setContactId("");
      setStage("diagnostico");
      setNotes("");
      await load();
    } catch (err) {
      setError(t.desarrollo.errCreate);
    } finally {
      setBusy(false);
    }
  };

  const changeStage = async (p: DigitalProject, next: DigitalStage) => {
    setError(null);
    try {
      await api.updateDigitalProject(p.id, { stage: next });
      await load();
    } catch (err) {
      setError(t.desarrollo.errChangeStage);
    }
  };

  const remove = async (p: DigitalProject) => {
    if (!(await confirm(t.desarrollo.confirmDeleteProject.replace("{titulo}", p.title)))) return;
    setError(null);
    try {
      await api.deleteDigitalProject(p.id);
      await load();
    } catch (err) {
      setError(t.desarrollo.errDeleteProject);
    }
  };

  return (
    <>
      {dialog}
    <Panel
      title={t.desarrollo.panelTitle}
      badge={
        <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-300">
          {projects === null
            ? t.desarrollo.badgeLoading
            : filtering
              ? t.desarrollo.projectsCountFiltered.replace("{v}", String(visibleProjects.length)).replace("{n}", String(projects.length))
              : `${projects.length} ${t.desarrollo.projectsWord}`}
        </span>
      }
    >
      <p className="mb-3 text-xs leading-relaxed text-zinc-400">
        {t.desarrollo.intro}
        {!isAdmin && t.desarrollo.readonly}
      </p>

      {isAdmin && (
        <form onSubmit={save} className="space-y-3">
          <Field label={t.desarrollo.projectAria}><input aria-label={t.desarrollo.projectAria} className={inputCls} placeholder={t.desarrollo.projectPlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} autoComplete="off" /></Field>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-zinc-400">{t.desarrollo.companyLabel}</span>
            <select className={inputCls} value={contactId} onChange={(e) => setContactId(e.target.value)}>
              <option value="">{t.desarrollo.noCompany}</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-zinc-400">{t.desarrollo.stageLabel}</span>
            <select className={inputCls} value={stage} onChange={(e) => setStage(e.target.value as DigitalStage)}>
              {stages.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <Field label={t.desarrollo.notesAria}><textarea aria-label={t.desarrollo.notesAria} className={inputCls} placeholder={t.desarrollo.notesPlaceholder} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} /></Field>
          <button
            type="submit"
            disabled={busy || !title.trim()}
            className="w-full rounded-lg bg-sky-700 min-h-[44px] px-3 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
          >
            {busy ? t.desarrollo.createBusy : t.desarrollo.create}
          </button>
          {msg && <p className="text-sm text-emerald-400">{msg}</p>}
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        </form>
      )}

      <div className="mt-4 space-y-3 border-t border-zinc-800 pt-3">
        {projects !== null && projects.length > 0 && (
          <div className="flex flex-wrap items-end gap-3">
            <Field label={t.desarrollo.searchAria} className="min-w-[220px] flex-1"><input aria-label={t.desarrollo.searchAria} className={inputCls} placeholder={t.desarrollo.searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} /></Field>
            <label className="flex items-center gap-2 text-sm text-zinc-400">
              {t.desarrollo.stageLabel}
              <select className={inputCls} style={{ width: "auto" }} value={stageFilter} onChange={(e) => setStageFilter(e.target.value as DigitalStage | "")} aria-label={t.desarrollo.filterStageAria}>
                <option value="">{t.desarrollo.allStages}</option>
                {stages.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>
          </div>
        )}
        {projects === null ? (
          <p className="py-2 text-sm text-zinc-400">{t.desarrollo.loadingProjects}</p>
        ) : projects.length === 0 ? (
          <p className="py-2 text-sm text-zinc-400">{t.desarrollo.emptyProjects}</p>
        ) : visibleProjects.length === 0 ? (
          <p className="py-2 text-sm text-zinc-400">{t.desarrollo.emptyProjectsFiltered}</p>
        ) : (
          visibleProjects.map((p) => (
            <article key={p.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-zinc-100">{p.title}</span>
                <span className="rounded-full bg-sky-500/15 px-2 py-1 text-xs font-semibold text-sky-300">
                  {stageLabel(p.stage)}
                </span>
                {p.contact_name && (
                  <span className="text-xs text-zinc-400">· {p.contact_name}</span>
                )}
                <span className="text-xs text-zinc-400">
                  {p.done_count}/{p.tasks_count} {t.desarrollo.tasksWord}
                </span>
                {isAdmin && (
                  <span className="ml-auto flex items-center gap-2">
                    <Field label={t.desarrollo.stageOf.replace("{titulo}", p.title)}><select
                      aria-label={t.desarrollo.stageOf.replace("{titulo}", p.title)}
                      className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 focus:border-sky-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40"
                      value={p.stage}
                      onChange={(e) => changeStage(p, e.target.value as DigitalStage)}
                    >
                      {stages.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select></Field>
                    <button onClick={() => remove(p)} className="min-h-[44px] rounded-lg border border-red-900/60 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
                      {t.desarrollo.deleteBtn}
                    </button>
                  </span>
                )}
              </div>
              {p.notes && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">{p.notes}</p>}
              <ProjectTasks project={p} isAdmin={isAdmin} />
            </article>
          ))
        )}
      </div>
    </Panel>
    </>
  );
}
