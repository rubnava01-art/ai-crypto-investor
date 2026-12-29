// Reloj del dashboard CRM (2026-12-27, velocidad): el intervalo de
// 20 s creaba un Date nuevo en cada disparo, así que React
// re-renderizaba todo el dashboard (métricas, gráficas, pasos) unas
// 3 veces por minuto aunque los relojes de Los Ángeles y UTC solo
// muestran hora y minuto. Si el minuto no cambió se conserva la
// referencia anterior y se salta el re-render; al cambiar el minuto
// el reloj se actualiza en el siguiente disparo (≤20 s), igual que
// antes en precisión visible.

/** Aplica un disparo del reloj conservando la referencia si el
 * minuto mostrado es el mismo. */
export function applyClockTick(prev: Date, next: Date): Date {
  return Math.floor(prev.getTime() / 60_000) ===
    Math.floor(next.getTime() / 60_000)
    ? prev
    : next;
}
