"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  api, ApiError,
  type CrmContact, type Invoice, type InvoiceItem, type InvoiceStatus, type MeResponse,
} from "../lib/api";
import { Panel } from "./Panel";
import { EmptyState } from "./badges";
import { ListSkeleton } from "./Skeleton";
import { useLanguage } from "../lib/i18n";
import { useAsyncLoad, useCancelled } from "../lib/useLoad";
import { ApiErrorBanner, isAdminOnlyForbidden, useConfirm, Field } from "./ui";
import { formatDate, formatMoney } from "../lib/format";
import { formatDateOnly } from "../lib/dates";
import { buildInvoiceHtml, invoiceTotals } from "../lib/invoiceHtml";

const inputCls =
  "w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 transition-colors focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60";

// Formato compartido (Fase 4, FE6): antes money/fmtDate locales duplicados.
const money = (n: number) => formatMoney(n, "USD", "en-US");
const fmtDate = (iso: string | null, locale: string) => formatDate(iso, locale);

const emptyItem = (): InvoiceItem => ({ description: "", qty: 1, unit_price: 0 });

// Totales compartidos con el HTML de impresión (lib/invoiceHtml.ts).
const totals = invoiceTotals;

/** Impresión de factura (C1): el HTML se construye en lib/invoiceHtml.ts,
 * donde TODOS los campos se escapan (escapeHtml). Aquí solo se abre la
 * ventana y se escribe el documento ya escapado. */
function printInvoiceHtml(opts: {
  number: string;
  date: string;
  sellerName: string;
  sellerPhone: string;
  sellerEmail: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  items: InvoiceItem[];
  taxRate: number;
  notes: string;
  txt: {
    title: string; heading: string; concept: string; qty: string; price: string;
    amount: string; subtotal: string; tax: string; total: string; client: string;
    notes: string; thanks: string;
  };
}) {
  const html = buildInvoiceHtml(opts);
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(html);
  w.document.close();
  w.focus();
  w.print();
}

/* ------------------------------------------------------------------ */
/* Calculadora de materiales: costo -> precio sugerido con margen.     */
/* ------------------------------------------------------------------ */

type MatRow = { material: string; qty: number; unitCost: number };

function MaterialsCalculator({ onUsePrice }: { onUsePrice: (desc: string, amount: number, qty: number) => void }) {
  const { t } = useLanguage();
  const [rows, setRows] = useState<MatRow[]>([{ material: "", qty: 1, unitCost: 0 }]);
  const [labor, setLabor] = useState(0);
  const [other, setOther] = useState(0);
  const [units, setUnits] = useState(1);
  const [margin, setMargin] = useState(40);

  const matCost = rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitCost) || 0), 0);
  const totalCost = matCost + (Number(labor) || 0) + (Number(other) || 0);
  const suggested = totalCost * (1 + (Number(margin) || 0) / 100);
  const perUnit = suggested / Math.max(1, Number(units) || 1);

  const setRow = (i: number, patch: Partial<MatRow>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <Panel
      title={t.facturas.calcTitle}
      badge={
        <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
          {t.facturas.costsBadge}
        </span>
      }
    >
      <p className="mb-4 text-sm leading-relaxed text-zinc-400">
        {t.facturas.calcIntro}
      </p>

      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-6 gap-3 sm:grid-cols-12">
            <input aria-label={t.facturas.materialAria} className={`${inputCls} col-span-6`} placeholder={t.facturas.materialPlaceholder} value={r.material} onChange={(e) => setRow(i, { material: e.target.value })} autoComplete="off" />
            <input className={`${inputCls} col-span-2`} type="number" min="0" step="1" placeholder={t.facturas.qtyPlaceholder} value={r.qty} onChange={(e) => setRow(i, { qty: Number(e.target.value) })} aria-label={t.facturas.qtyAria} />
            <input className={`${inputCls} col-span-3`} type="number" min="0" step="0.01" placeholder={t.facturas.unitCostPlaceholder} value={r.unitCost} onChange={(e) => setRow(i, { unitCost: Number(e.target.value) })} aria-label={t.facturas.unitCostAria} />
            <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} disabled={rows.length === 1} className="col-span-1 min-h-[44px] rounded-lg border border-zinc-700 text-lg text-zinc-400 hover:bg-zinc-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60" aria-label={t.facturas.removeMaterialAria}>×</button>
          </div>
        ))}
        <button type="button" onClick={() => setRows((rs) => [...rs, { material: "", qty: 1, unitCost: 0 }])} className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
          {t.facturas.addMaterial}
        </button>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="text-sm text-zinc-400">{t.facturas.laborLabel}
            <input className={`${inputCls} mt-1`} type="number" min="0" step="0.01" value={labor} onChange={(e) => setLabor(Number(e.target.value))} />
          </label>
          <label className="text-sm text-zinc-400">{t.facturas.otherLabel}
            <input className={`${inputCls} mt-1`} type="number" min="0" step="0.01" value={other} onChange={(e) => setOther(Number(e.target.value))} />
          </label>
          <label className="text-sm text-zinc-400">{t.facturas.unitsLabel}
            <input className={`${inputCls} mt-1`} type="number" min="1" step="1" value={units} onChange={(e) => setUnits(Number(e.target.value))} />
          </label>
        </div>
        <label className="block text-sm text-zinc-400">{t.facturas.marginLabel}
          <input className={`${inputCls} mt-1`} type="number" min="0" step="1" value={margin} onChange={(e) => setMargin(Number(e.target.value))} />
        </label>
      </div>

      <div className="mt-4 space-y-1 rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-sm leading-relaxed text-zinc-200">
        <p>{t.facturas.matCost}<b>{money(matCost)}</b></p>
        <p>{t.facturas.totalCost}<b>{money(totalCost)}</b></p>
        <p>{t.facturas.suggestedPrice.replace("{margen}", String(margin))}<b className="text-emerald-400">{money(suggested)}</b>
          {units > 1 && <>{t.facturas.perUnit.replace("{precio}", money(perUnit))}</>}
        </p>
        <button
          type="button"
          onClick={() => onUsePrice(t.facturas.calcLineDesc, Math.round(suggested * 100) / 100, 1)}
          disabled={suggested <= 0}
          className="mt-3 min-h-[44px] w-full rounded-lg bg-amber-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
        >
          {t.facturas.usePrice}
        </button>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Generador de facturas + lista guardada.                             */
/* ------------------------------------------------------------------ */

function InvoiceGenerator({ isAdmin }: { isAdmin: boolean }) {
  const { t: tt, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const STATUS_LABEL: Record<InvoiceStatus, string> = {
    borrador: tt.facturas.statusDraft,
    enviada: tt.facturas.statusSent,
    pagada: tt.facturas.statusPaid,
  };
  // Color semántico del estado (2026-11-25): antes todas las facturas
  // llevaban el mismo chip gris; ahora borrador/enviada/pagada se
  // distinguen de un vistazo, mismo patrón que los estados del CRM.
  const STATUS_BADGE: Record<InvoiceStatus, string> = {
    borrador: "bg-zinc-500/15 text-zinc-300",
    enviada: "bg-sky-500/15 text-sky-300",
    pagada: "bg-emerald-500/15 text-emerald-300",
  };
  // Estado de cobro DERIVADO (Fase 5b, tarea 2): lo calcula el backend
  // con la fecha de vencimiento; aquí solo se muestra con color.
  const COBRO_LABEL: Record<string, string> = {
    pendiente: tt.facturas.cobroPendiente,
    pagada: tt.facturas.cobroPagada,
    vencida: tt.facturas.cobroVencida,
  };
  const COBRO_BADGE: Record<string, string> = {
    pendiente: "bg-zinc-500/15 text-zinc-300",
    pagada: "bg-emerald-500/15 text-emerald-300",
    vencida: "bg-red-500/15 text-red-300",
  };
  const printTxt = {
    title: tt.facturas.printTitle, heading: tt.facturas.printHeading,
    concept: tt.facturas.printConcept, qty: tt.facturas.printQty, price: tt.facturas.printPrice,
    amount: tt.facturas.printAmount, subtotal: tt.facturas.printSubtotal, tax: tt.facturas.printTax,
    total: tt.facturas.printTotal, client: tt.facturas.printClient, notes: tt.facturas.printNotes,
    thanks: tt.facturas.printThanks,
  };
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  // Tri-estado (Fase 4, FE3/FE2): facturas con useAsyncLoad; un error ya no
  // se mapea a [] (antes parecía "sin facturas").
  const savedLoad = useAsyncLoad<Invoice[]>((signal) => api.listInvoices({ signal }), []);
  const saved = savedLoad.data;
  const savedError = savedLoad.error;
  // H1 (2026-11-17): cliente vinculado → 403 (S1): estado amable en vez
  // del banner rojo, sin reintento.
  const savedForbidden = isAdminOnlyForbidden(savedError, isAdmin);
  const isCancelled = useCancelled();
  const { confirm, dialog } = useConfirm(tt);
  const [sellerName, setSellerName] = useState("Rubén Navarrete");
  const [sellerPhone, setSellerPhone] = useState("(562) 317-9226");
  const [sellerEmail, setSellerEmail] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [items, setItems] = useState<InvoiceItem[]>([emptyItem()]);
  const [taxRate, setTaxRate] = useState(0);
  const [notes, setNotes] = useState("");
  // Fecha de vencimiento opcional (Fase 4 mejoras-v1, tarea 7): sin
  // ella la factura enviada es "por cobrar"; con ella, "vencida" o
  // "por vencer" en el panel "Hoy".
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Filtro por estado (2026-11-18): la lista guardada no tenía forma de
  // ver solo borradores, enviadas o pagadas; mismo patrón que el filtro
  // de estado del CRM. Solo filtra en cliente: sin cambios de endpoints
  // ni de datos.
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "">("");
  // Búsqueda en guardadas (2026-12-03): por cliente o número de
  // factura; la lista guardada solo se podía filtrar por estado y con
  // muchas facturas no se encontraba una en concreto. Mismo patrón que
  // la búsqueda de la Academia (2026-12-02): filtra en cliente dentro
  // del useMemo de visibleSaved, sin cambios de endpoints ni de datos.
  const [search, setSearch] = useState("");
  const visibleSaved = useMemo(
    () => {
      if (saved === null) return null;
      const q = search.trim().toLowerCase();
      return saved.filter((inv) => {
        if (statusFilter && inv.status !== statusFilter) return false;
        if (!q) return true;
        // Búsqueda ampliada (2026-12-11): también email, teléfono,
        // notas y conceptos, no solo cliente/número.
        // Ampliada de nuevo (2026-12-18, Facturas): también por
        // estado (valor del API + etiqueta localizada), por el total
        // de la factura (crudo y formateado, el mismo que muestra la
        // fila, calculado una sola vez) y por la fecha de creación
        // (ISO y formateada, p. ej. "2026-12" para ver las de un
        // mes), mismo patrón que Planillas (2026-12-16) y Usuarios
        // (2026-12-16). Solo filtra en cliente.
        const total = totals(inv.items, inv.tax_rate).total;
        return [inv.client_name, inv.number, inv.client_email, inv.client_phone, inv.notes,
          inv.status, STATUS_LABEL[inv.status],
          String(total), money(total),
          inv.created_at ?? "", fmtDate(inv.created_at, locale) ?? "",
          ...inv.items.map((it) => it.description)].join(" ").toLowerCase().includes(q);
      });
    },
    [saved, statusFilter, search, tt, locale],
  );
  // Con filtro por estado o búsqueda activos el badge muestra
  // "visibles / total", mismo patrón que Talento, Planillas, Clases y
  // Control de usuarios; sin filtro, solo el total como antes.
  const filteringSaved = statusFilter !== "" || search.trim() !== "";
  // Conteo filtrado (2026-11-28, ampliado 2026-12-03 con la búsqueda):
  // con el filtro por estado o la búsqueda activos el badge muestra "visibles / total", mismo patrón que Talento,
  // Planillas, Clases y Control de usuarios; sin filtro, solo el total
  // como antes. La lista de abajo ya renderiza visibleSaved.

  const load = savedLoad.reload;

  useEffect(() => {
    api.listContacts().then((c) => { if (!isCancelled()) setContacts(c); }).catch(() => { if (!isCancelled()) setContacts([]); });
  }, [isCancelled]);

  const pickContact = (id: string) => {
    const c = contacts.find((x) => String(x.id) === id);
    if (!c) return;
    setClientName(c.name);
    setClientEmail(c.email || "");
    setClientPhone(c.phone || "");
  };

  const addFromCalculator = (desc: string, amount: number, qty: number) => {
    setItems((its) => {
      const clean = its.filter((it) => it.description.trim() !== "");
      return [...clean, { description: desc, qty, unit_price: amount }];
    });
    setMsg(tt.facturas.calcAdded);
    document.getElementById("factura-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const t = totals(items, taxRate);
  const validItems = items.filter((it) => it.description.trim() !== "" && it.qty > 0);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const inv = await api.createInvoice({
        client_name: clientName.trim(),
        client_email: clientEmail.trim(),
        client_phone: clientPhone.trim(),
        items: validItems,
        tax_rate: taxRate,
        due_date: dueDate || null,
        notes,
      });
      setMsg(tt.facturas.msgInvoiceSaved.replace("{numero}", inv.number));
      setDueDate("");
      await load();
    } catch (err) {
      setError(tt.facturas.errSaveInvoice);
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (inv: Invoice, st: InvoiceStatus) => {
    try {
      await api.updateInvoiceStatus(inv.id, st);
      await load();
    } catch (err) {
      setError(tt.facturas.errChangeStatus);
    }
  };

  // Fecha de vencimiento de una factura existente (Fase 5b, tarea 2;
  // cierra el pendiente de Fase 4): fijar con el input date o borrar
  // con el botón "Quitar fecha" (due_date=null). El estado de cobro
  // (vencida/pendiente/pagada) se recalcula en el backend al guardar.
  const changeDueDate = async (inv: Invoice, dueDate: string | null) => {
    try {
      await api.updateInvoiceDueDate(inv.id, dueDate);
      await load();
    } catch (err) {
      setError(tt.facturas.errChangeStatus);
    }
  };

  const remove = async (inv: Invoice) => {
    if (!(await confirm(tt.facturas.confirmDeleteInvoice.replace("{numero}", inv.number)))) return;
    try {
      await api.deleteInvoice(inv.id);
      await load();
    } catch (err) {
      setError(tt.facturas.errDeleteInvoice);
    }
  };

  const printCurrent = () =>
    printInvoiceHtml({
      number: tt.facturas.draftLabel,
      date: new Date().toLocaleDateString(locale),
      sellerName, sellerPhone, sellerEmail,
      clientName, clientEmail, clientPhone,
      items: validItems, taxRate, notes, txt: printTxt,
    });

  const printSaved = (inv: Invoice) =>
    printInvoiceHtml({
      number: inv.number,
      date: fmtDate(inv.created_at, locale) ?? "",
      sellerName, sellerPhone, sellerEmail,
      clientName: inv.client_name, clientEmail: inv.client_email, clientPhone: inv.client_phone,
      items: inv.items, taxRate: inv.tax_rate, notes: inv.notes, txt: printTxt,
    });

  return (
    <>
      {dialog}
    <div className="space-y-4">
      <MaterialsCalculator onUsePrice={addFromCalculator} />

      <div id="factura-form">
      <Panel
        title={tt.facturas.genTitle}
        badge={
          <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
            {saved === null ? (savedError ? "—" : tt.facturas.badgeLoading) : filteringSaved && visibleSaved !== null ? tt.facturas.savedCountFiltered.replace("{v}", String(visibleSaved.length)).replace("{n}", String(saved.length)) : tt.facturas.savedCount.replace("{n}", String(saved.length))}
          </span>
        }
      >
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">
          {tt.facturas.genIntro}
          {!isAdmin && tt.facturas.genIntroViewer}
        </p>

        {isAdmin && (
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field label={tt.facturas.sellerNameAria}><input aria-label={tt.facturas.sellerNameAria} className={inputCls} placeholder={tt.facturas.sellerNamePlaceholder} value={sellerName} onChange={(e) => setSellerName(e.target.value)} maxLength={200} /></Field>
              <Field label={tt.facturas.sellerPhoneAria}><input aria-label={tt.facturas.sellerPhoneAria} className={inputCls} placeholder={tt.facturas.sellerPhonePlaceholder} value={sellerPhone} onChange={(e) => setSellerPhone(e.target.value)} maxLength={64} /></Field>
              <Field label={tt.facturas.sellerEmailAria}><input aria-label={tt.facturas.sellerEmailAria} className={inputCls} placeholder={tt.facturas.sellerEmailPlaceholder} value={sellerEmail} onChange={(e) => setSellerEmail(e.target.value)} maxLength={200} /></Field>
            </div>
            {contacts.length > 0 && (
              <Field label={tt.facturas.crmClientAria}><select className={inputCls} defaultValue="" onChange={(e) => pickContact(e.target.value)} aria-label={tt.facturas.crmClientAria}>
                <option value="">{tt.facturas.crmClientOption}</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select></Field>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field label={tt.facturas.clientAria}><input id="factura-cliente" aria-label={tt.facturas.clientAria} className={inputCls} placeholder={tt.facturas.clientPlaceholder} value={clientName} onChange={(e) => setClientName(e.target.value)} required maxLength={200} /></Field>
              <Field label={tt.facturas.clientEmailAria}><input aria-label={tt.facturas.clientEmailAria} className={inputCls} placeholder={tt.facturas.clientEmailPlaceholder} value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} maxLength={200} /></Field>
              <Field label={tt.facturas.clientPhoneAria}><input aria-label={tt.facturas.clientPhoneAria} className={inputCls} placeholder={tt.facturas.clientPhonePlaceholder} value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} maxLength={64} /></Field>
            </div>

            <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">{tt.facturas.conceptsHeading}</p>
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-6 gap-3 sm:grid-cols-12">
                <input aria-label={tt.facturas.descAria} className={`${inputCls} col-span-6`} placeholder={tt.facturas.descPlaceholder} value={it.description} onChange={(e) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} maxLength={200} autoComplete="off" />
                <input className={`${inputCls} col-span-2`} type="number" min="0" step="1" value={it.qty} onChange={(e) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))} aria-label={tt.facturas.qtyAria} />
                <input className={`${inputCls} col-span-3`} type="number" min="0" step="0.01" value={it.unit_price} onChange={(e) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, unit_price: Number(e.target.value) } : x)))} aria-label={tt.facturas.unitPriceAria} />
                <button type="button" onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))} disabled={items.length === 1} className="col-span-1 min-h-[44px] rounded-lg border border-zinc-700 text-lg text-zinc-400 hover:bg-zinc-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60" aria-label={tt.facturas.removeConceptAria}>×</button>
              </div>
            ))}
            <button type="button" onClick={() => setItems((xs) => [...xs, emptyItem()])} className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
              {tt.facturas.addConcept}
            </button>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-sm text-zinc-400">{tt.facturas.taxLabel}
                <input className={`${inputCls} mt-1`} type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} />
              </label>
              <Field label={tt.facturas.notesAria}><input aria-label={tt.facturas.notesAria} className={inputCls} placeholder={tt.facturas.notesPlaceholder} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} /></Field>
              <Field label={tt.facturas.dueDateLabel}><input aria-label={tt.facturas.dueDateLabel} type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
            </div>

            <div className="space-y-1 rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-sm leading-relaxed text-zinc-200">
              <p>{tt.facturas.subtotal}<b>{money(t.sub)}</b></p>
              <p>{tt.facturas.taxLine.replace("{tasa}", String(taxRate))}<b>{money(t.tax)}</b></p>
              <p>{tt.facturas.total}<b className="text-emerald-400">{money(t.total)}</b></p>
            </div>

            <div className="flex gap-2">
              <button type="submit" disabled={busy || !clientName.trim() || validItems.length === 0} className="min-h-[44px] flex-1 rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
                {busy ? tt.facturas.saving : tt.facturas.saveInvoice}
              </button>
              <button type="button" onClick={printCurrent} disabled={validItems.length === 0 || !clientName.trim()} className="min-h-[44px] flex-1 rounded-lg border border-zinc-700 px-3 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
                {tt.facturas.printPdf}
              </button>
            </div>
            {msg && <p className="text-sm text-emerald-400">{msg}</p>}
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          </form>
        )}

        <div className="mt-5 border-t border-zinc-800 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            {tt.facturas.savedHeading} ({visibleSaved === null ? "…" : visibleSaved.length})
          </p>
          {saved !== null && saved.length > 0 && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Field label={tt.facturas.searchAria}>
                <input
                  className={inputCls}
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tt.facturas.searchPlaceholder}
                  aria-label={tt.facturas.searchAria}
                  autoComplete="off"
                />
              </Field>
              <Field label={tt.facturas.filterAria}>
                <select
                  className={inputCls}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as InvoiceStatus | "")}
                  aria-label={tt.facturas.filterAria}
                >
                  <option value="">{tt.facturas.allStatuses}</option>
                  {(Object.keys(STATUS_LABEL) as InvoiceStatus[]).map((s) => (
                    <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                  ))}
                </select>
              </Field>
            </div>
          )}
          {savedForbidden ? (
            <EmptyState text={tt.reliability.adminOnlySection} />
          ) : savedError ? (
            <ApiErrorBanner error={savedError} t={tt} onRetry={savedLoad.reload} />
          ) : null}
          {visibleSaved === null && !savedError ? (
            <ListSkeleton ariaLabel={tt.misc.loadingAria} />
          ) : visibleSaved === null ? null : visibleSaved.length === 0 ? (
            <EmptyState
              text={search.trim() !== "" ? tt.facturas.emptyFilteredSearch : saved !== null && saved.length > 0 ? tt.facturas.emptyFiltered : tt.facturas.emptyInvoices}
              actionLabel={isAdmin ? tt.facturas.createFirstInvoice : undefined}
              onAction={
                isAdmin
                  ? () => {
                      document.getElementById("factura-form")?.scrollIntoView({ behavior: "smooth" });
                      document.getElementById("factura-cliente")?.focus();
                    }
                  : undefined
              }
            />
          ) : (
            <ul className="divide-y divide-zinc-800/70">
              {visibleSaved.map((inv) => {
                const it = totals(inv.items, inv.tax_rate);
                return (
                  <li key={inv.id} className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-100">{inv.number}</span>
                      <span className="text-sm text-zinc-400">{inv.client_name}</span>
                      <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[inv.status]}`}>{STATUS_LABEL[inv.status]}</span>
                      <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${COBRO_BADGE[inv.estado_cobro] ?? COBRO_BADGE.pendiente}`}>{COBRO_LABEL[inv.estado_cobro] ?? inv.estado_cobro}</span>
                      <span className="text-sm font-semibold text-emerald-400">{money(it.total)}</span>
                      {inv.due_date && (
                        <span className="text-xs text-zinc-400">{tt.hoy.duePrefix.replace("{fecha}", formatDateOnly(inv.due_date, locale))}</span>
                      )}
                      <span className="ml-auto flex items-center gap-2">
                        <span className="text-xs text-zinc-400">{fmtDate(inv.created_at, locale)}</span>
                        <button onClick={() => printSaved(inv)} className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
                          {tt.facturas.print}
                        </button>
                        {isAdmin && (
                          <>
                            <Field label={tt.facturas.dueDateEditAria}><input
                              type="date"
                              className="min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                              value={inv.due_date ?? ""}
                              onChange={(e) => void changeDueDate(inv, e.target.value || null)}
                              aria-label={tt.facturas.dueDateEditAria}
                            /></Field>
                            {inv.due_date && (
                              <button onClick={() => void changeDueDate(inv, null)} className="min-h-[44px] rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
                                {tt.facturas.dueDateClear}
                              </button>
                            )}
                            <Field label={tt.facturas.invoiceStatusAria}><select
                              className="min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                              value={inv.status}
                              onChange={(e) => changeStatus(inv, e.target.value as InvoiceStatus)}
                              aria-label={tt.facturas.invoiceStatusAria}
                            >
                              {(Object.keys(STATUS_LABEL) as InvoiceStatus[]).map((s) => (
                                <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                              ))}
                            </select></Field>
                            <button onClick={() => remove(inv)} className="min-h-[44px] rounded-lg border border-red-900/60 px-3 py-1.5 text-xs text-red-400 hover:bg-red-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60">
                              {tt.facturas.delete}
                            </button>
                          </>
                        )}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Panel>
      </div>
    </div>
    </>
  );
}

export function FacturasPanel() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const isAdmin = !!me?.is_admin;

  useEffect(() => {
    api.me().then(setMe).catch(() => setMe(null));
  }, []);

  return <InvoiceGenerator isAdmin={isAdmin} />;
}
