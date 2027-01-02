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

// Reloj de frescura de Mercado (2026-12-31, velocidad): el intervalo
// de 15 s solo sirve para detectar cuándo el último tick cruza el
// umbral de frescura (60 s); `now` no se muestra en pantalla. Antes
// cada tictac creaba un valor nuevo y re-renderizaba todo el panel
// aunque el estado fresco/obsoleto no hubiera cambiado (p. ej. sin
// ticks todavía o con el WS ya obsoleto). Si el estado visible es el
// mismo con la hora anterior y con la nueva, se conserva la anterior
// y React salta el re-render; al cruzar el umbral actualiza al
// instante, igual que antes.
export function applyFreshnessTick(
  prevNow: number,
  nextNow: number,
  lastTickAt: number,
  freshMs: number,
): number {
  const wasFresh = lastTickAt > 0 && prevNow - lastTickAt <= freshMs;
  const isFresh = lastTickAt > 0 && nextNow - lastTickAt <= freshMs;
  return wasFresh === isFresh ? prevNow : nextNow;
}
