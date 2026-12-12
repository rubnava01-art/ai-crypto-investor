"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  api, ApiError, isGuest,
  type AcademyCourse, type AcademyEnrollment, type CrmContact, type MeResponse,
} from "../lib/api";
import { Panel } from "./Panel";
import { ShareButtons } from "./ShareButtons";
import { Field, useConfirm } from "./ui";
import { useLanguage } from "../lib/i18n";
import { isFreePrice } from "../lib/format";
import { useCancelled } from "../lib/useLoad";
import { safeHttpHref } from "../lib/urls";

const inputCls =
  "w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:ring-2 focus-visible:ring-emerald-500/40";

const kindBadge: Record<string, string> = {
  ebook: "bg-sky-500/15 text-sky-300",
  pack: "bg-violet-500/15 text-violet-300",
  academia: "bg-emerald-500/15 text-emerald-300",
  guia: "bg-amber-500/15 text-amber-300",
};

const fmtDate = (iso: string | null, locale: string) =>
  iso ? new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : null;

function StudentsSection({ course, isAdmin, contacts }: { course: AcademyCourse; isAdmin: boolean; contacts: CrmContact[] }) {
  const isCancelled = useCancelled();
  const { t, lang } = useLanguage();
  const { confirm, dialog } = useConfirm(t);
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [students, setStudents] = useState<AcademyEnrollment[] | null>(null);
  const [contactId, setContactId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const _load1 = await api.listStudents(course.id);
      if (isCancelled()) return;
      setStudents(_load1);
    } catch {
      setStudents([]);
      setLoadError(t.academy.loadError);
    }
  }, [course.id]);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactId) return;
    setBusy(true);
    setError(null);
    try {
      await api.createEnrollment({
        contact_id: Number(contactId),
        course_id: course.id,
        purchased: true,
        delivered: false,
      });
      setContactId("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.academy.errRegister);
    } finally {
      setBusy(false);
    }
  };

  const toggleDelivered = async (enr: AcademyEnrollment) => {
    setError(null);
    try {
      await api.updateEnrollment(enr.id, { delivered: !enr.delivered });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.academy.errUpdateDelivery);
    }
  };

  const remove = async (enr: AcademyEnrollment) => {
    if (!(await confirm(t.academy.confirmRemove.replace("{nombre}", enr.contact_name).replace("{curso}", course.title)))) return;
    setError(null);
    try {
      await api.deleteEnrollment(enr.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.academy.errRemove);
    }
  };

  return (
    <>
      {dialog}
    <div className="mt-3 border-t border-zinc-800 pt-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
        {t.academy.students} ({students === null ? "…" : students.length})
      </p>
      {loadError && (
        <p role="alert" className="py-2 text-sm text-red-400">
          {loadError}
        </p>
      )}
      {students === null ? (
        <p className="py-2 text-sm text-zinc-400">{t.academy.loadingStudents}</p>
      ) : students.length === 0 && !loadError ? (
        <p className="py-2 text-sm text-zinc-400">{t.academy.emptyStudents}</p>
      ) : (
        <ul className="divide-y divide-zinc-800/70">
          {students.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <span className="font-semibold text-zinc-100">{s.contact_name}</span>
              {s.contact_email && <span className="text-xs text-zinc-400">{s.contact_email}</span>}
              <span className={`rounded-full px-2 py-1 text-xs font-semibold ${s.purchased ? "bg-sky-500/15 text-sky-300" : "bg-zinc-500/15 text-zinc-400"}`}>
                {s.purchased ? `${t.academy.purchased}${fmtDate(s.purchased_at, locale) ? ` · ${fmtDate(s.purchased_at, locale)}` : ""}` : t.academy.noPurchase}
              </span>
              <span className={`rounded-full px-2 py-1 text-xs font-semibold ${s.delivered ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
                {s.delivered ? `${t.academy.delivered}${fmtDate(s.delivered_at, locale) ? ` · ${fmtDate(s.delivered_at, locale)}` : ""}` : t.academy.pendingDelivery}
              </span>
              {isAdmin && (
                <span className="ml-auto flex gap-1.5">
                  <button
                    onClick={() => toggleDelivered(s)}
                    className="min-h-[44px] rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 active:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  >
                    {s.delivered ? t.academy.markUndelivered : t.academy.markDelivered}
                  </button>
                  <button
                    onClick={() => remove(s)}
                    className="min-h-[44px] rounded-lg border border-red-900/60 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-950/50 active:bg-red-950/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  >
                    {t.academy.remove}
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {isAdmin && (
        <form onSubmit={add} className="mt-2 flex flex-wrap gap-2">
          <select
            className={`${inputCls} max-w-xs flex-1`}
            value={contactId}
            onChange={(e) => setContactId(e.target.value)}
            aria-label={t.academy.contactAria}
            required
          >
            <option value="">{t.academy.selectContact}</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}{c.email ? ` (${c.email})` : ""}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy || !contactId}
            className="rounded-lg bg-emerald-700 min-h-[44px] px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 active:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
          >
            {busy ? t.academy.registerBusy : t.academy.register}
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
    </>
  );
}

function DownloadButtons({ course }: { course: AcademyCourse }) {
  const isCancelled = useCancelled();
  const { t } = useLanguage();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!course.downloads || course.downloads.length === 0) return null;

  const download = async (d: AcademyCourse["downloads"][number]) => {
    setBusyId(d.course_id);
    setError(null);
    try {
      await api.downloadCoursePdf(d.course_id, d.filename);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.academy.errDownload);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      {course.downloads.map((d) => (
        <button
          key={`${d.course_id}-${d.filename}`}
          onClick={() => download(d)}
          disabled={busyId === d.course_id}
          className="min-h-[44px] rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-800 active:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
        >
          {busyId === d.course_id
            ? t.academy.downloadBusy
            : course.downloads.length > 1
              ? t.academy.pdfTitle.replace("{titulo}", d.title)
              : t.academy.downloadPdf}
        </button>
      ))}
      {error && <span role="alert" className="text-xs text-red-400">{error}</span>}
    </>
  );
}

export function AcademyPanel() {
  const isCancelled = useCancelled();
  const { t } = useLanguage();
  const kindLabel = (k: string) => (k === "ebook" ? t.academy.kindEbook : k === "pack" ? t.academy.kindPack : k === "academia" ? t.academy.kindAcademia : k === "guia" ? t.academy.kindGuia : k);
  const [me, setMe] = useState<MeResponse | null>(null);
  const isAdmin = !!me?.is_admin;
  const [courses, setCourses] = useState<AcademyCourse[] | null>(null);
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  // Búsqueda en el catálogo (2026-12-02): Clases y Videos ya tenían
  // búsqueda; la Academia era el único catálogo de Estudiar sin ella.
  // Solo presentación sobre la lista ya cargada (useMemo + badge
  // "visibles / total" + vacío filtrado diferenciado).
  // Búsqueda ampliada (2026-12-12): antes solo coincidía con título y
  // descripción; ahora también busca en el slug, el tipo de producto
  // (ebook/pack/academia), la nota de entrega y el título y nombre de
  // archivo de cada descarga — buscar "pack" o el nombre de un PDF
  // encuentra su curso. Solo filtra en cliente, mismo patrón que
  // Talento (2026-12-07) y Planillas (2026-12-06).
  const [search, setSearch] = useState("");
  const visibleCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses ?? [];
    return (courses ?? []).filter((c) =>
      [
        c.title,
        c.description ?? "",
        c.slug,
        c.kind,
        c.delivery_note ?? "",
        ...(c.downloads ?? []).flatMap((d) => [d.title, d.filename]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [courses, search]);
  const searching = search.trim() !== "";

  useEffect(() => {
    // Invitado (Fase 1): nunca es admin y /me no tiene fila de usuario —
    // no se pide, para que un 401 no expulse la prueba.
    if (!isGuest()) api.me().then((v) => { if (!isCancelled()) setMe(v); }).catch(() => { if (!isCancelled()) setMe(null); });
    api.listCourses().then((v) => { if (!isCancelled()) setCourses(v); }).catch(() => { if (!isCancelled()) setCourses([]); });
    api.listContacts().then((v) => { if (!isCancelled()) setContacts(v); }).catch(() => { if (!isCancelled()) setContacts([]); });
  }, []);

  return (
    <div className="space-y-4">
      <Panel
        title={t.academy.panelTitle}
        badge={
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
            {courses === null ? t.academy.badgeLoading : searching ? `${visibleCourses.length} / ${courses.length} ${t.academy.productsWord}` : `${courses.length} ${t.academy.productsWord}`}
          </span>
        }
      >
        <p className="text-sm leading-relaxed text-zinc-400">
          {t.academy.intro}
          {!isAdmin && t.academy.readonly}
        </p>
        <div className="mt-3">
          <Field label={t.academy.searchAria}>
            <input className={inputCls} placeholder={t.academy.searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} aria-label={t.academy.searchAria} autoComplete="off" />
          </Field>
        </div>
      </Panel>

      {courses === null ? (
        <Panel title={t.academy.loadingCatalogTitle}>
          <p className="py-2 text-sm text-zinc-400">{t.academy.loading}</p>
        </Panel>
      ) : courses.length === 0 ? (
        <Panel title={t.academy.emptyTitle}>
          <p className="py-2 text-sm text-zinc-400">{t.academy.emptyText}</p>
        </Panel>
      ) : visibleCourses.length === 0 ? (
        <Panel title={t.academy.emptyTitle}>
          <p className="py-2 text-sm text-zinc-400">{t.academy.emptyFiltered}</p>
        </Panel>
      ) : (
        visibleCourses.map((c) => {
          // F4 (2026-11-23, B3): solo http/https llega a href; un esquema
          // no admitido (p. ej. javascript:) guardado por otra vía no se
          // enlaza. El `rel` ya llevaba noopener noreferrer.
          const safeBuyUrl = safeHttpHref(c.buy_url);
          // Compartir (2026-12-09): el enlace de compra real; sin él, la
          // URL de esta página (real y existente).
          const pageUrl = typeof window !== "undefined" ? window.location.href : "";
          const shareUrl = safeBuyUrl ?? pageUrl;
          // La Academia ($400) es el producto insignia: anillo emerald
          // más fuerte para que destaque en el catálogo (2026-12-09).
          const isFlagship = c.kind === "academia";
          return (
          <div key={c.id} className={isFlagship ? "rounded-2xl ring-2 ring-emerald-500/50 shadow-lg shadow-emerald-950/40" : undefined}>
          <Panel
            title={c.title}
            badge={
              <span className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${kindBadge[c.kind] ?? kindBadge.ebook}`}>
                  {kindLabel(c.kind)}
                </span>
                {isFreePrice(c.price_usd) ? (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                    {t.academy.free}
                  </span>
                ) : (
                  <span className="rounded-full bg-zinc-500/15 px-2.5 py-1 text-xs font-semibold text-zinc-300">
                    ${c.price_usd} USD
                  </span>
                )}
              </span>
            }
          >
            {c.description && <p className="text-sm leading-relaxed text-zinc-300">{c.description}</p>}
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">{c.delivery_note}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {safeBuyUrl && (
                <a
                  href={safeBuyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 active:bg-emerald-800"
                >
                  {t.academy.buyLink}
                </a>
              )}
              <DownloadButtons course={c} />
              {shareUrl && <ShareButtons url={shareUrl} title={c.title} compact />}
              <button
                onClick={() => setOpenId(openId === c.id ? null : c.id)}
                className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 active:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                {openId === c.id ? t.academy.hideStudents : `${t.academy.students} (${c.students_count})`}
              </button>
            </div>
            {openId === c.id && (
              <StudentsSection course={c} isAdmin={isAdmin} contacts={contacts} />
            )}
          </Panel>
          </div>
          );
        })
      )}
    </div>
  );
}
