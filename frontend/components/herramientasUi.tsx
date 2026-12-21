"use client";

// Piezas compartidas de las herramientas nuevas 2026-12-11
// (precio-venta, whatsapp, contador-redes, punto-equilibrio,
// descuento): mismo estilo de inputs que CompoundCalculator
// (borde slate, fondo #0B0F19, foco esmeralda, 44px táctil) para que
// las páginas públicas /herramientas/<slug> se vean de la casa.

export const inputClass =
  "mt-1 w-full min-h-[44px] rounded-lg border border-slate-700 bg-fintech-header px-3.5 py-2.5 text-sm text-slate-100 tabular-nums placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40";

export const fmtUsd = (n: number, _locale?: string) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const fmtNum = (n: number, locale: string) =>
  n.toLocaleString(locale, { maximumFractionDigits: 0 });

/** Campo numérico etiquetado. El valor vive como texto: vacío es
 * vacío (sin valores inventados por defecto), el panel decide. */
export function CampoNumero({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-200">
        {label}
      </label>
      <input
        id={id}
        data-no-swipe
        className={`${inputClass} mt-1`}
        type="number"
        min="0"
        step="any"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

/** Fila etiqueta/valor del desglose de resultados. */
export function FilaResultado({
  label,
  valor,
  fuerte = false,
}: {
  label: string;
  valor: string;
  fuerte?: boolean;
}) {
  return (
    <div
      className={
        fuerte
          ? "mt-1.5 flex items-baseline justify-between gap-3 rounded-lg bg-emerald-500/10 px-3 py-2.5"
          : "flex items-baseline justify-between gap-3 border-b border-slate-800/70 py-2"
      }
    >
      <span className={fuerte ? "text-sm font-semibold text-slate-100" : "text-sm text-slate-400"}>{label}</span>
      <span
        className={
          fuerte
            ? "text-lg font-bold tabular-nums text-emerald-400"
            : "text-sm font-semibold tabular-nums text-slate-100"
        }
      >
        {valor}
      </span>
    </div>
  );
}

/** Caja de resultado con título; el contenido lo pone cada panel. */
export function CajaResultado({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={titulo}
      className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-5"
    >
      <h2 className="mb-2 text-base font-bold text-slate-50">{titulo}</h2>
      {children}
    </section>
  );
}

/** Aviso de error honesto (ámbar), como los límites de las tarjetas. */
export function AvisoError({ texto }: { texto: string }) {
  return (
    <p role="alert" className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-300">
      {texto}
    </p>
  );
}
