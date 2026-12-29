// Aviso de carga lenta del shell de módulos (2026-12-28, velocidad):
// el intervalo de 1 s de ModuleShell guardaba los segundos en estado
// desde el primer disparo, así que todo el shell (cabecera, menú y
// el panel hijo) se re-renderizaba cada segundo aunque el aviso de
// cold start no se muestra hasta los 5 s y solo si sigue cargando.
// Ahora el estado solo cambia cuando lo visible cambia: sin aviso
// se conserva la referencia anterior y React salta el re-render;
// con aviso, el contador real sigue avanzando segundo a segundo.

export interface SlowLoadState {
  slow: boolean;
  elapsed: number;
}

export const INITIAL_SLOW_LOAD: SlowLoadState = { slow: false, elapsed: 0 };

/** Aplica un disparo del sondeo conservando la referencia si lo
 * visible (aviso sí/no y segundos mostrados) no cambió. */
export function applySlowLoadTick(
  prev: SlowLoadState,
  secs: number,
  stillLoading: boolean,
): SlowLoadState {
  const slow = secs >= 5 && stillLoading;
  if (!slow) return prev.slow ? INITIAL_SLOW_LOAD : prev;
  if (prev.slow && prev.elapsed === secs) return prev;
  return { slow: true, elapsed: secs };
}

/** Reinicia al navegar a otro módulo sin re-render si ya estaba
 * limpio (antes un aviso de la página anterior podía verse un
 * segundo en la nueva hasta el primer disparo). */
export function resetSlowLoad(prev: SlowLoadState): SlowLoadState {
  return prev.slow || prev.elapsed !== 0 ? INITIAL_SLOW_LOAD : prev;
}
