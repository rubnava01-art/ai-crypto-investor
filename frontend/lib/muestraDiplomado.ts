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
