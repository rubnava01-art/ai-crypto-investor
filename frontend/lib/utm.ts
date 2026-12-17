// Captación UTM (preparación Instagram/ManyChat, 2026-12-17).
//
// Los enlaces de Instagram/ManyChat llegan con utm_source, utm_medium,
// utm_campaign, utm_content y utm_term. La primera visita que trae
// UTM los guarda en sessionStorage (first-touch: la campaña que trajo
// a la persona, no la última página que tocó) y el registro los envía
// al backend, que los guarda en la cuenta para que el admin sepa qué
// campaña trajo cada registro. Sin UTM en la URL no se guarda nada y
// el registro viaja como siempre.
//
// Solo se aceptan las cinco claves utm_* conocidas, normalizadas
// (minúsculas, sin espacios, tope 120) igual que el validador del
// backend: un enlace con un typo no rompe nada.

export const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

export type UtmKey = (typeof UTM_KEYS)[number];
export type UtmParams = Partial<Record<UtmKey, string>>;

export const UTM_STORAGE_KEY = "gpb_utm";
const MAX_LEN = 120;

function normalize(value: string | null): string | null {
  if (value === null) return null;
  const v = value.trim().toLowerCase().slice(0, MAX_LEN);
  return v || null;
}

/** Extrae los utm_* válidos de una query string ("?utm_source=…" o
 * "utm_source=…"). Claves desconocidas y valores vacíos se ignoran. */
export function parseUtm(search: string): UtmParams {
  const out: UtmParams = {};
  if (!search) return out;
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  for (const key of UTM_KEYS) {
    const v = normalize(params.get(key));
    if (v) out[key] = v;
  }
  return out;
}

/** Serializa UTM guardados como query string (sin "?"), para
 * propagarlos en enlaces internos (p. ej. el CTA de /start). */
export function utmToQuery(utm: UtmParams): string {
  const params = new URLSearchParams();
  for (const key of UTM_KEYS) {
    const v = utm[key];
    if (v) params.set(key, v);
  }
  return params.toString();
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/** UTM ya guardados en esta sesión ({} si no hay o el JSON no vale). */
export function getStoredUtm(): UtmParams {
  const store = storage();
  if (!store) return {};
  try {
    const raw = store.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: UtmParams = {};
    for (const key of UTM_KEYS) {
      const v = normalize(
        typeof parsed[key] === "string" ? (parsed[key] as string) : null,
      );
      if (v) out[key] = v;
    }
    return out;
  } catch {
    return {};
  }
}

/** First-touch: guarda los UTM de la URL solo si aún no hay ninguno
 * guardado. Devuelve los UTM vigentes tras la captura. */
export function captureUtm(search: string): UtmParams {
  const existing = getStoredUtm();
  if (Object.keys(existing).length > 0) return existing;
  const fresh = parseUtm(search);
  if (Object.keys(fresh).length === 0) return fresh;
  const store = storage();
  if (store) {
    try {
      store.setItem(UTM_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Sin almacenamiento (modo privado estricto): el registro
      // simplemente viaja sin UTM, como antes.
    }
  }
  return fresh;
}

/** UTM para enviar al registrar: los de la URL actual si los trae,
 * si no los guardados first-touch en la sesión. */
export function utmForRegister(search?: string): UtmParams {
  const fromUrl = parseUtm(
    search ?? (typeof window === "undefined" ? "" : window.location.search),
  );
  if (Object.keys(fromUrl).length > 0) return fromUrl;
  return getStoredUtm();
}
