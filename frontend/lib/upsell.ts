// Upsell contextual tras herramienta libre (preparación
// Instagram/ManyChat, 2026-12-17).
//
// Regla honesta: la invitación a crear cuenta aparece SOLO después de
// que la persona ya obtuvo un resultado con una herramienta libre sin
// cuenta (o como invitada), nunca antes ni bloqueando la herramienta.
// Es cerrable y al cerrarla no vuelve en esa sesión para esa
// herramienta. Quien ya tiene cuenta registrada nunca la ve.

export function shouldShowUpsell(input: {
  /** La herramienta ya produjo un resultado válido. */
  ready: boolean;
  /** Hay sesión de cuenta registrada (el invitado no cuenta). */
  hasAccount: boolean;
  /** La persona ya cerró la invitación en esta sesión. */
  dismissed: boolean;
}): boolean {
  return input.ready && !input.hasAccount && !input.dismissed;
}

const DISMISS_PREFIX = "gpb_upsell_";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function isUpsellDismissed(toolId: string): boolean {
  const store = storage();
  if (!store) return false;
  try {
    return store.getItem(`${DISMISS_PREFIX}${toolId}`) === "1";
  } catch {
    return false;
  }
}

export function dismissUpsell(toolId: string): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(`${DISMISS_PREFIX}${toolId}`, "1");
  } catch {
    // Sin almacenamiento: la invitación simplemente se oculta en
    // memoria durante esta visita (estado del componente).
  }
}
