// Ticks en vivo de Mercado (2026-12-25, velocidad): el WebSocket de
// Kraken manda ticks de ticker muy seguidos y antes cada uno creaba un
// objeto nuevo, así que React re-renderizaba todo el panel aunque el
// precio no hubiera cambiado. Si el precio es el mismo y la marca de
// tiempo es reciente (<15 s), se conserva la misma referencia y se
// salta el re-render; la frescura del panel (60 s) queda intacta
// porque la marca se refresca al menos cada 15 s mientras lleguen
// ticks, y un precio distinto siempre actualiza al instante.
export interface LiveTick {
  price: number;
  at: number;
}

export const TICK_REFRESH_MS = 15_000;

/** Aplica un tick al mapa de precios en vivo, conservando la
 * referencia anterior cuando no aporta nada nuevo que mostrar. */
export function applyLiveTick(
  prev: Record<string, LiveTick>,
  symbol: string,
  price: number,
  now: number,
  refreshMs: number = TICK_REFRESH_MS,
): Record<string, LiveTick> {
  const current = prev[symbol];
  if (current && current.price === price && now - current.at < refreshMs) {
    return prev;
  }
  return { ...prev, [symbol]: { price, at: now } };
}
