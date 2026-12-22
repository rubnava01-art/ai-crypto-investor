"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  api, ApiError, isGuest,
  type AcademyCourse, type AcademyCourseDetail, type AcademyEnrollment, type AcademySort, type CourseKind, type CrmContact, type MeResponse,
} from "../lib/api";
import { pdfCount, savingsInfo } from "../lib/academyDetail";
import { matchesAcademySearch } from "../lib/academySearch";
import { DIPLOMADO_MODULOS, DIPLOMADO_SQUARE_URL, DIPLOMADO_TOTAL_LECCIONES, diplomadoHorasEstimadas } from "../lib/diplomado";
import { Panel } from "./Panel";
import { ShareButtons } from "./ShareButtons";
import { Field, useConfirm } from "./ui";
import { useLanguage } from "../lib/i18n";
import { isFreePrice } from "../lib/format";
import { useCancelled } from "../lib/useLoad";
import { safeHttpHref } from "../lib/urls";
import { buildCertificateHtml, certificateDateLine, qrSvgPara } from "../lib/certificado";
import { productCover, productCoverSrcSet } from "../lib/productImages";

const inputCls =
  "w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:ring-2 focus-visible:ring-emerald-500/40";

const kindBadge: Record<string, string> = {
  ebook: "bg-sky-500/15 text-sky-300",
  pack: "bg-violet-500/15 text-violet-300",
  academia: "bg-emerald-500/15 text-emerald-300",
  guia: "bg-amber-500/15 text-amber-300",
  diplomado: "bg-fuchsia-500/15 text-fuchsia-300",
};

const fmtDate = (iso: string | null, locale: string) =>
  iso ? new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : null;


/** Certificado de finalización por curso (narrativa 2026-12-16,
 * orden de Rubén: «que al final sí entregamos certificados»). Cada
 * curso de la Academia (ebook, guía, Academia, Pack) emite su
 * certificado imprimible cuando la persona confirma que completó
 * el contenido; la confirmación y el nombre viven en este
 * navegador (localStorage), como el progreso del Diplomado. El
 * Diplomado conserva su propio flujo al 100% de lecciones en
 * DiplomadoPanel, con el mismo constructor compartido. */
function CertificateSection({ course }: { course: AcademyCourse }) {
  const { t, lang } = useLanguage();
  const storageKey = `gbp-cert-${course.slug}-v1`;
  const [confirmed, setConfirmed] = useState(false);
  const [name, setName] = useState("");
  const [done, setDone] = useState(false);
  const [includes, setIncludes] = useState<string[]>([]);
  // Certificado verificable (2026-12-21): emisión registrada con QR.
  const [emitiendo, setEmitiendo] = useState(false);
  const [certEmitidoId, setCertEmitidoId] = useState<string | null>(null);
  const [certError, setCertError] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as { confirmed?: boolean; name?: string };
        setConfirmed(saved.confirmed === true);
        if (typeof saved.name === "string") setName(saved.name);
      }
    } catch {
      // Sin almacenamiento (modo privado): el estado vive en sesión.
    }
  }, [storageKey]);

  // El Pack lista en el certificado los títulos reales que incluye.
  useEffect(() => {
    if (course.kind !== "pack") return;
    let cancelled = false;
    api
      .getCourseDetail(course.id)
      .then((detail) => {
        if (!cancelled) setIncludes(detail.includes.map((i) => i.title));
      })
      .catch(() => {
        if (!cancelled) setIncludes([]);
      });
    return () => {
      cancelled = true;
    };
  }, [course.id, course.kind]);

  const persist = (nextConfirmed: boolean, nextName: string) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ confirmed: nextConfirmed, name: nextName }));
    } catch {
      // Sin almacenamiento: nada que persistir.
    }
  };

  const generate = async () => {
    const cleanName = name.trim();
    if (!confirmed || !cleanName || emitiendo) return;
    setEmitiendo(true);
    setCertError(false);
    try {
      // Atestación registrada en servidor antes de emitir
      // (2026-12-22): la bandera del cliente ya no basta.
      await api.marcarProgreso({
        course_slug: `academia:${course.slug}`,
        lesson_id: "finalizado",
        completed: true,
      });
      const emitido = await api.emitirCertificado({
        course_slug: `academia:${course.slug}`,
      });
      setCertEmitidoId(emitido.public_id);
      const origin = window.location.origin;
      const verifyUrl = `${origin}${emitido.verify_path}`;
      const qrSvg = await qrSvgPara(verifyUrl);
      const html = buildCertificateHtml({
        lang,
        name: cleanName,
        courseTitle: course.title,
        items: includes,
        dateLine: certificateDateLine(lang, t.academy.certDate),
        texts: {
          title: t.academy.certTitle,
          grants: t.academy.certGrants,
          completed: t.academy.certCompleted,
          includesLabel: t.academy.certIncludes,
          legend: t.academy.certLegend,
          founderRole: t.academy.certFounderRole,
          verifyLabel: t.academy.certVerifyLabel,
          verifyIdLabel: t.academy.certVerifyIdLabel,
          previewWatermark: t.academy.certPreviewWatermark,
          previewNote: t.academy.certPreviewNote,
        },
        verification: { publicId: emitido.public_id, verifyUrl, qrSvg },
        assetBase: origin,
      });
      const w = window.open("", "_blank");
      if (!w) return;
      w.document.write(html);
      w.document.close();
      setDone(true);
    } catch {
      setCertError(true);
    } finally {
      setEmitiendo(false);
    }
  };

  return (
    <div className="mt-3 border-t border-zinc-800 pt-3">
      <p className="text-sm font-semibold text-zinc-100">{t.academy.certSectionTitle}</p>
      <label className="mt-2 flex min-h-[44px] items-center gap-2.5 text-sm text-zinc-300">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => {
            setConfirmed(e.target.checked);
            persist(e.target.checked, name);
          }}
          className="h-5 w-5 shrink-0 accent-amber-500"
        />
        {t.academy.certConfirmLabel}
      </label>
      {confirmed ? (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="block min-w-56 flex-1 text-sm font-semibold text-zinc-100">
            {t.academy.certNameLabel}
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                persist(confirmed, e.target.value);
              }}
              maxLength={80}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-amber-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
            />
          </label>
          <button
            type="button"
            onClick={generate}
            disabled={name.trim().length === 0 || emitiendo}
            className="min-h-[44px] rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50 motion-safe:active:scale-[0.98]"
          >
            {emitiendo ? t.academy.certEmitiendo : t.academy.certGenerate}
          </button>
        </div>
      ) : (
        <p className="mt-1 text-sm leading-relaxed text-zinc-400">{t.academy.certPending}</p>
      )}
      {done && <p className="mt-2 text-xs leading-relaxed text-emerald-300">{t.academy.certDoneNote}
            {certEmitidoId && (
              <>
                {" "}
                {t.academy.certEmitido.replace("{id}", certEmitidoId)}{" "}
                <a href={`/verificar/${certEmitidoId}`} className="font-semibold underline underline-offset-2">
                  {t.academy.certVerificarLink}
                </a>
              </>
            )}</p>}
      {certError && (
        <p role="alert" className="mt-2 text-xs leading-relaxed text-rose-300">
          {t.academy.certErrorEmision}
        </p>
      )}
      <p className="mt-2 text-xs leading-relaxed text-zinc-500">{t.academy.certLegend}</p>
    </div>
  );
}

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

// Detalle comercial real (2026-12-14): qué incluye el producto, el
// ahorro real del Pack (calculado en servidor desde precios reales) y
// cursos relacionados del mismo catálogo. Se carga al abrir, con memo
// 60 s en el API; sin datos inventados: si el servidor no calculó
// ahorro, no se muestra ninguna línea de ahorro.
function DetailSection({ course, onJump }: { course: AcademyCourse; onJump: (id: number) => void }) {
  const isCancelled = useCancelled();
  const { t } = useLanguage();
  const kindLabel = (k: string) => (k === "ebook" ? t.academy.kindEbook : k === "pack" ? t.academy.kindPack : k === "academia" ? t.academy.kindAcademia : k === "guia" ? t.academy.kindGuia : k === "diplomado" ? t.academy.kindDiplomado : k);
  const [detail, setDetail] = useState<AcademyCourseDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getCourseDetail(course.id)
      .then((v) => { if (!isCancelled()) setDetail(v); })
      .catch(() => { if (!isCancelled()) setError(t.academy.detailError); });
  }, [course.id]);

  if (error) return <p role="alert" className="mt-3 border-t border-zinc-800 pt-3 text-sm text-red-400">{error}</p>;
  if (!detail) return <p className="mt-3 border-t border-zinc-800 pt-3 text-sm text-zinc-400">{t.academy.loadingDetail}</p>;

  const savings = savingsInfo(detail.separate_total_usd, detail.savings_usd);
  return (
    <div className="mt-3 border-t border-zinc-800 pt-3">
      {savings && (
        <p className="text-sm font-semibold text-emerald-300">
          {t.academy.savingsLine.replace("{total}", savings.separateTotal).replace("{ahorro}", savings.savings)}
        </p>
      )}
      {detail.includes.length > 0 && (
        <>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">{t.academy.includesTitle}</p>
          <ul className="mt-1 space-y-1 text-sm text-zinc-300">
            {detail.includes.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-2">
                <button onClick={() => onJump(i.id)} className="text-left font-medium text-sky-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
                  {i.title}
                </button>
                <span className="text-xs text-zinc-400">${i.price_usd} USD</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {detail.related.length > 0 && (
        <>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">{t.academy.relatedTitle}</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {detail.related.map((r) => (
              <button
                key={r.id}
                onClick={() => onJump(r.id)}
                className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 active:bg-zinc-800 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                {r.title} · {kindLabel(r.kind)} · ${r.price_usd} USD
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function AcademyPanel() {
  const isCancelled = useCancelled();
  const { t, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const kindLabel = (k: string) => (k === "ebook" ? t.academy.kindEbook : k === "pack" ? t.academy.kindPack : k === "academia" ? t.academy.kindAcademia : k === "guia" ? t.academy.kindGuia : k === "diplomado" ? t.academy.kindDiplomado : k);
  const [me, setMe] = useState<MeResponse | null>(null);
  const isAdmin = !!me?.is_admin;
  const [courses, setCourses] = useState<AcademyCourse[] | null>(null);
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  // Potencia Academia (2026-12-14): filtro por tipo y orden en
  // servidor (API kind/free_only/sort). "free" es un filtro propio
  // (precio 0 real: la guía gratuita), no un kind del catálogo.
  const [kindFilter, setKindFilter] = useState<"all" | "free" | CourseKind>("all");
  const [sort, setSort] = useState<AcademySort>("catalogo");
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
  // Búsqueda ampliada (2026-12-22): también etiqueta localizada del
  // tipo, precio, «Gratis»/«Free» y fecha de alta (lib/academySearch.ts).
  const visibleCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses ?? [];
    return (courses ?? []).filter((c) =>
      matchesAcademySearch(c, q, {
        kindLabel: kindLabel(c.kind),
        freeLabel: t.academy.free,
        fmtDate: (iso) => fmtDate(iso, locale),
      }),
    );
  }, [courses, search, t, locale]);
  const searching = search.trim() !== "" || kindFilter !== "all";

  useEffect(() => {
    // Invitado (Fase 1): nunca es admin y /me no tiene fila de usuario —
    // no se pide, para que un 401 no expulse la prueba.
    if (!isGuest()) api.me().then((v) => { if (!isCancelled()) setMe(v); }).catch(() => { if (!isCancelled()) setMe(null); });
    api.listContacts().then((v) => { if (!isCancelled()) setContacts(v); }).catch(() => { if (!isCancelled()) setContacts([]); });
  }, []);

  useEffect(() => {
    api.listCourses({
      kind: kindFilter === "all" || kindFilter === "free" ? undefined : kindFilter,
      freeOnly: kindFilter === "free",
      sort,
    }).then((v) => { if (!isCancelled()) setCourses(v); }).catch(() => { if (!isCancelled()) setCourses([]); });
  }, [kindFilter, sort]);

  const jumpToCourse = (id: number) => {
    setDetailId(id);
    document.getElementById(`curso-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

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
        <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/[0.07] p-4">
          <p className="text-sm font-semibold text-amber-200">{t.academy.certInfoTitle}</p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-300">{t.academy.certInfoBody}</p>
        </div>
        <div className="mt-3">
          <Field label={t.academy.searchAria}>
            <input className={inputCls} placeholder={t.academy.searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} aria-label={t.academy.searchAria} autoComplete="off" />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={t.academy.filterAria}>
          {([
            ["all", t.academy.filterAll],
            ["ebook", t.academy.kindEbook],
            ["pack", t.academy.kindPack],
            ["academia", t.academy.kindAcademia],
            ["diplomado", t.academy.kindDiplomado],
            ["guia", t.academy.kindGuia],
            ["free", t.academy.filterFree],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setKindFilter(value)}
              aria-pressed={kindFilter === value}
              className={`min-h-[44px] rounded-full px-3.5 py-2 text-xs font-semibold motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${kindFilter === value ? "bg-emerald-700 text-white" : "border border-zinc-700 text-zinc-300 hover:bg-zinc-800"}`}
            >
              {label}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-xs text-zinc-400">
            {t.academy.sortLabel}
            <select
              className={`${inputCls} w-auto`}
              value={sort}
              onChange={(e) => setSort(e.target.value as AcademySort)}
              aria-label={t.academy.sortLabel}
            >
              <option value="catalogo">{t.academy.sortCatalog}</option>
              <option value="precio_asc">{t.academy.sortPriceAsc}</option>
              <option value="precio_desc">{t.academy.sortPriceDesc}</option>
              <option value="titulo">{t.academy.sortTitle}</option>
            </select>
          </label>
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
          <div key={c.id} id={`curso-${c.id}`} className={isFlagship ? "scroll-mt-24 rounded-2xl ring-2 ring-emerald-500/50 shadow-lg shadow-emerald-950/40" : "scroll-mt-24"}>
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
                {pdfCount(c.downloads) > 1 && (
                  <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-300">
                    {t.academy.pdfsIncluded.replace("{n}", String(pdfCount(c.downloads)))}
                  </span>
                )}
                {c.kind === "diplomado" && (
                  <span className="rounded-full bg-fuchsia-500/15 px-2.5 py-1 text-xs font-semibold text-fuchsia-300">
                    {t.academy.diplomadoChip
                      .replace("{modulos}", String(DIPLOMADO_MODULOS.length))
                      .replace("{lecciones}", String(DIPLOMADO_TOTAL_LECCIONES))
                      .replace("{horas}", String(diplomadoHorasEstimadas()))}
                  </span>
                )}
              </span>
            }
          >
            {productCover(c.slug) && (
              // Portada del curso (2026-12-17): arte Canva para el
              // Diplomado, SVG de marca para el resto del catálogo.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={productCover(c.slug) as string}
                srcSet={productCoverSrcSet(c.slug)}
                sizes="(max-width: 640px) calc(100vw - 3rem), 448px"
                alt={t.academy.coverAlt.replace("{name}", c.title)}
                width={1200}
                height={750}
                loading="lazy"
                decoding="async"
                className="mb-3 aspect-[16/10] w-full rounded-xl border border-zinc-800 object-cover sm:max-w-md"
              />
            )}
            {c.description && <p className="text-sm leading-relaxed text-zinc-300">{c.description}</p>}
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">{c.delivery_note}</p>
            {c.kind === "diplomado" && (
              <p className="mt-1 text-xs leading-relaxed text-fuchsia-300/90">{t.academy.diplomadoNota}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {safeBuyUrl && (
                <a
                  href={safeBuyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 active:bg-emerald-800"
                >
                  {t.academy.buyLink}
                </a>
              )}
              {c.kind === "diplomado" && (
                <>
                  <a
                    href="#estudiar-diplomado"
                    className="rounded-lg bg-fuchsia-700 px-3 py-2 text-xs font-semibold text-white hover:bg-fuchsia-800 active:bg-fuchsia-800 motion-safe:active:scale-[0.98]"
                  >
                    {t.academy.diplomadoTemario}
                  </a>
                  <a
                    href={safeBuyUrl ?? DIPLOMADO_SQUARE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-fuchsia-800/70 px-3 py-2 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-950/40 active:bg-fuchsia-950/60 motion-safe:active:scale-[0.98]"
                  >
                    {t.academy.diplomadoComprar}
                  </a>
                </>
              )}
              <DownloadButtons course={c} />
              {shareUrl && <ShareButtons url={shareUrl} title={c.title} compact />}
              <button
                onClick={() => setOpenId(openId === c.id ? null : c.id)}
                className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 active:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                {openId === c.id ? t.academy.hideStudents : `${t.academy.students} (${c.students_count})`}
              </button>
              <button
                onClick={() => setDetailId(detailId === c.id ? null : c.id)}
                className="min-h-[44px] rounded-lg border border-emerald-800/70 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/40 active:bg-emerald-950/60 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                {detailId === c.id ? t.academy.hideIncludes : t.academy.showIncludes}
              </button>
            </div>
            {detailId === c.id && (
              <DetailSection course={c} onJump={jumpToCourse} />
            )}
            {c.kind !== "diplomado" && <CertificateSection course={c} />}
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
