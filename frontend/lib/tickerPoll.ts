// Sondeo del conversor BTC/USD de Clases (2026-12-26, velocidad): el
// sondeo de 10 s creaba un objeto ticker nuevo en cada respuesta, así
// que React re-renderizaba el conversor aunque precio, fuente, hora y
// marca stale fueran idénticos a los ya mostrados. Si nada visible
// cambió se conserva la referencia anterior y se salta el re-render;
// la frescura (60 s) la sigue recalculando el intervalo de 15 s del
// panel, y cualquier cambio real actualiza al instante.
import type { MarketTickerResponse } from "./api/types";

/** ¿Dos respuestas del ticker muestran exactamente lo mismo? */
export function sameTicker(
  a: MarketTickerResponse | null,
  b: MarketTickerResponse,
): boolean {
  return (
    a !== null &&
    a.symbol === b.symbol &&
    a.last === b.last &&
    a.source === b.source &&
    a.updated_utc === b.updated_utc &&
    a.stale === b.stale
  );
}

/** Aplica la respuesta del sondeo conservando la referencia si no
 * aporta nada nuevo que mostrar. */
export function applyTickerPoll(
  prev: MarketTickerResponse | null,
  next: MarketTickerResponse,
): MarketTickerResponse {
  return sameTicker(prev, next) ? (prev as MarketTickerResponse) : next;
}
