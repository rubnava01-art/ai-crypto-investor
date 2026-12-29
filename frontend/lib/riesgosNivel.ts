// Nivel de riesgo derivado (2026-12-29, Gestión de Riesgos): la
// tarjeta mostraba probabilidad e impacto por separado y había que
// cruzarlos de cabeza para saber qué atender primero. El nivel
// cruza ambas escalas de 3 (suma 2-6): 5-6 alto, 3-4 medio, 2 bajo.
// Solo presentación sobre los datos ya cargados; no cambia datos.
import type { RiesgoImpacto, RiesgoProbabilidad } from "./api/empresa";

export type RiesgoNivel = "alto" | "medio" | "bajo";

const PROB: Record<RiesgoProbabilidad, number> = { baja: 1, media: 2, alta: 3 };
const IMP: Record<RiesgoImpacto, number> = { bajo: 1, medio: 2, alto: 3 };

export function riesgoNivel(
  probabilidad: RiesgoProbabilidad,
  impacto: RiesgoImpacto,
): RiesgoNivel {
  const suma = PROB[probabilidad] + IMP[impacto];
  return suma >= 5 ? "alto" : suma >= 3 ? "medio" : "bajo";
}
