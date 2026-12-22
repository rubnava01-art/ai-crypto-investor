// Muestra gratuita del Módulo 1 del Diplomado de IA (2026-12-21,
// orden de Rubén): el código especial se valida en servidor
// (POST /api/diplomado/muestra/desbloquear) y solo entonces la
// página muestra el Módulo 1. Este helper garantiza el alcance:
// la muestra es exactamente el primer módulo, nunca los 2–6.

import { DIPLOMADO_MODULOS, type DiplomadoModulo } from "./diplomado";

export const MUESTRA_RUTA = "/estudiar/diplomado/muestra";

/** El único módulo de la muestra: Módulo 1 · Fundamentos. */
export function moduloMuestra(): DiplomadoModulo {
  return DIPLOMADO_MODULOS[0];
}

export function esLeccionMuestra(id: string): boolean {
  return moduloMuestra().lecciones.some((l) => l.id === id);
}

/** Resumen de un módulo para el temario con candados de la muestra:
 * solo título, nº de lecciones y minutos reales. Nunca expone el
 * contenido (objetivo/conceptos/estrategia/reto/videos) de las
 * lecciones de los módulos 2–6. */
export interface MuestraTemarioModulo {
  id: string;
  es: { titulo: string };
  en: { titulo: string };
  lecciones: number;
  minutos: number;
  /** true solo para el Módulo 1 (la muestra gratuita con código). */
  esMuestra: boolean;
}

/** Temario completo (6 módulos) en modo resumen para la muestra:
 * Módulo 1 = muestra gratis; 2–6 = candado, se desbloquean con el
 * Diplomado completo. Los conteos salen de DIPLOMADO_MODULOS, sin
 * números escritos a mano. */
export function temarioMuestra(): MuestraTemarioModulo[] {
  return DIPLOMADO_MODULOS.map((m, i) => ({
    id: m.id,
    es: { titulo: m.es.titulo },
    en: { titulo: m.en.titulo },
    lecciones: m.lecciones.length,
    minutos: m.lecciones.reduce((s, l) => s + l.minutos, 0),
    esMuestra: i === 0,
  }));
}
