// Franja de confianza / prueba social — rediseño fintech (2026-11-14,
// Agente 1). REGLA DE HONESTIDAD: todos los valores llegan por props
// como strings; este componente NO inventa ni hardcodea ninguna cifra.
// El llamador pasa solo números reales verificados (p. ej. 26 módulos,
// 4 pilares, 3 planes, 14 días gratis, 2 idiomas). Sin items no
// renderiza nada. El backtest −9,29 % neto NO va aquí: solo con su
// aviso de resultados pasados, en el sitio que lo muestre.
export type TrustStripItem = {
  value: string;
  label: string;
};

export function TrustStrip({
  items,
  ariaLabel,
}: {
  items: TrustStripItem[];
  /** Etiqueta accesible de la sección, traducida por el llamador
   * (p. ej. una clave t.landing.*). Sin ella no se emite aria-label:
   * nunca se hardcodea español aquí (corrección M-2, QA 2026-11-14). */
  ariaLabel?: string;
}) {
  if (!items || items.length === 0) return null;
  return (
    <section aria-label={ariaLabel} className="mt-8">
      {/* Ronda 3 (2026-12-18): franja integrada a todo el ancho con
          divisor central, en vez de tarjeta flotante — ritmo limpio
          entre el héroe y los pilares. */}
      <dl
        className="grid divide-x divide-slate-800/80 border-y border-slate-800/80 py-5"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => (
          <div key={item.label} className="flex min-w-0 flex-col items-center px-4 text-center">
            {/* Master 2026-12-18: dt antes que dd en el DOM (orden
                válido); el orden visual lo dan las clases order-*. */}
            <dt className="order-2 mt-1 block min-h-[2.25rem] break-words text-xs font-medium leading-snug text-slate-400 sm:min-h-0 sm:text-sm">
              {item.label}
            </dt>
            <dd className="fintech-nums order-1 break-words text-3xl font-extrabold tracking-tight text-amber-300 sm:text-4xl">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
