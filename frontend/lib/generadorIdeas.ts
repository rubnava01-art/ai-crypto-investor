// Generador de ideas de app (2026-12-28, orden de Rubén tras revisar
// MagicMRR): cuestionario corto (tiempo, interés, habilidad, código,
// presupuesto) -> 3 ideas realizables puntuadas por reglas + 1
// recomendada + una misión al día (plan de 7 días). 100 % navegador,
// sin IA externa ni promesas de ingresos: puntúa encaje, no éxito.
// Textos en t.generadorIdeas (ES/EN); aquí solo ids y matemática.

export const INTERESES = [
  "deporte", "comida", "belleza", "negocios",
  "educacion", "mascotas", "hogar", "salud",
] as const;
export type Interes = (typeof INTERESES)[number];

export const HABILIDADES = [
  "ventas", "contenido", "organizacion", "tecnico", "servicio",
] as const;
export type Habilidad = (typeof HABILIDADES)[number];

export interface PerfilIdea {
  horasSemana: number;
  interes: Interes;
  habilidad: Habilidad;
  sabeCodigo: boolean;
  presupuesto: number;
}

export interface IdeaDef {
  id: string;
  interes: Interes;
  habilidad: Habilidad;
  /** 1 = sin código con constructor visual, 3 = requiere desarrollo. */
  dificultad: 1 | 2 | 3;
  horasMin: number;
  costoMin: number;
}

export const IDEAS: IdeaDef[] = [
  { id: "entrenadores", interes: "deporte", habilidad: "organizacion", dificultad: 2, horasMin: 5, costoMin: 0 },
  { id: "comidaLocal", interes: "comida", habilidad: "ventas", dificultad: 1, horasMin: 4, costoMin: 0 },
  { id: "bellezaCitas", interes: "belleza", habilidad: "servicio", dificultad: 1, horasMin: 4, costoMin: 0 },
  { id: "inventarioPyme", interes: "negocios", habilidad: "organizacion", dificultad: 2, horasMin: 6, costoMin: 20 },
  { id: "clasesCortas", interes: "educacion", habilidad: "contenido", dificultad: 1, horasMin: 5, costoMin: 0 },
  { id: "mascotas", interes: "mascotas", habilidad: "servicio", dificultad: 1, horasMin: 4, costoMin: 0 },
  { id: "hogarServicios", interes: "hogar", habilidad: "ventas", dificultad: 2, horasMin: 6, costoMin: 20 },
  { id: "saludHabitos", interes: "salud", habilidad: "contenido", dificultad: 2, horasMin: 5, costoMin: 0 },
  { id: "ventasWhatsapp", interes: "negocios", habilidad: "ventas", dificultad: 1, horasMin: 4, costoMin: 0 },
  { id: "contenidoLocal", interes: "negocios", habilidad: "contenido", dificultad: 1, horasMin: 5, costoMin: 0 },
  { id: "finanzasHogar", interes: "negocios", habilidad: "tecnico", dificultad: 3, horasMin: 8, costoMin: 20 },
  { id: "eventosLocales", interes: "comida", habilidad: "contenido", dificultad: 2, horasMin: 5, costoMin: 0 },
];

export interface IdeaPuntuada extends IdeaDef {
  score: number;
}

/** Puntúa encaje 0-100: interés 40, habilidad 25, tiempo 20,
 * código/dificultad 10, presupuesto 5. Determinista. */
export function puntuarIdea(idea: IdeaDef, p: PerfilIdea): number {
  let s = 0;
  if (idea.interes === p.interes) s += 40;
  if (idea.habilidad === p.habilidad) s += 25;
  if (p.horasSemana >= idea.horasMin) s += 20;
  else if (p.horasSemana >= idea.horasMin - 2) s += 10;
  if (p.sabeCodigo || idea.dificultad === 1) s += 10;
  else if (idea.dificultad === 2) s += 5;
  if (p.presupuesto >= idea.costoMin) s += 5;
  return s;
}

/** Las 3 mejores ideas; la primera es la recomendada. Desempate
 * estable por orden del catálogo. */
export function generarIdeas(p: PerfilIdea): IdeaPuntuada[] {
  return IDEAS.map((idea, i) => ({ ...idea, score: puntuarIdea(idea, p), i }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, 3)
    .map(({ i: _i, ...rest }) => rest);
}

/** Una misión al día, 7 días: de la idea a la primera conversación
 * de venta. Claves i18n mision1..mision7 + minutos. */
export const MISIONES: { clave: string; minutos: number }[] = [
  { clave: "mision1", minutos: 20 },
  { clave: "mision2", minutos: 30 },
  { clave: "mision3", minutos: 45 },
  { clave: "mision4", minutos: 60 },
  { clave: "mision5", minutos: 30 },
  { clave: "mision6", minutos: 20 },
  { clave: "mision7", minutos: 45 },
];
