// Rutas de aprendizaje (2026-11-30): caminos ordenados dentro de Estudiar.
// Cada ruta enlaza SOLO contenido que ya existe en la plataforma: manuales,
// secciones de Estudiar, juego y módulos reales. Ningún paso inventa
// lecciones, conteos ni destinos: los conteos se derivan de los pasos
// enlazados (ver roadmapCounts) y el test lib/roadmaps.test.ts verifica
// que cada href exista en el árbol y que los conteos coincidan.
//
// Los textos viven en i18n (sección `roadmaps`, claves planas con prefijo
// de ruta); aquí solo va estructura: slug, hrefs, tipo de paso y orden.
// La 4ª ruta está marcada `comingSoon`: sus pasos son un esquema planeado
// sin href, sin conteos y sin botón de empezar.

export type RoadmapStepKind = "lectura" | "practica" | "planeado";

export type RoadmapStep = {
  /** Id estable del paso (progreso en localStorage). */
  id: string;
  /** Clave i18n del título (bajo t.roadmaps). */
  titleKey: string;
  /** Clave i18n de la descripción (bajo t.roadmaps). */
  descKey: string;
  /** Destino real en la plataforma, o null en pasos planeados. */
  href: string | null;
  kind: RoadmapStepKind;
};

export type RoadmapProject = {
  titleKey: string;
  descKey: string;
  /** Claves i18n de los ítems de la checklist, en orden. */
  checklistKeys: string[];
};

export type RoadmapFaq = { qKey: string; aKey: string };

export type Roadmap = {
  slug: string;
  titleKey: string;
  subtitleKey: string;
  /** Clave i18n de la lista de herramientas/manuales que usa la ruta. */
  stackKey: string;
  /** Claves i18n de los resultados concretos ("Lo que vas a construir"). */
  outcomeKeys: string[];
  steps: RoadmapStep[];
  /** Proyecto final (1 por ruta); null en rutas en preparación. */
  project: RoadmapProject | null;
  faq: RoadmapFaq[];
  /** En preparación: sin conteos, sin proyecto, sin botón de empezar. */
  comingSoon: boolean;
};

export const ROADMAPS: Roadmap[] = [
  {
    slug: "emprendedor-digital",
    titleKey: "rutaA_title",
    subtitleKey: "rutaA_subtitle",
    stackKey: "rutaA_stack",
    outcomeKeys: ["rutaA_out1", "rutaA_out2", "rutaA_out3"],
    steps: [
      { id: "a-manual-negocio", titleKey: "rutaA_p1_title", descKey: "rutaA_p1_desc", href: "/estudiar/manual-negocio", kind: "lectura" },
      { id: "a-manual-plataforma", titleKey: "rutaA_p2_title", descKey: "rutaA_p2_desc", href: "/estudiar/manual-plataforma", kind: "lectura" },
      { id: "a-clases", titleKey: "rutaA_p3_title", descKey: "rutaA_p3_desc", href: "/estudiar#estudiar-clases", kind: "practica" },
      { id: "a-desarrollo", titleKey: "rutaA_p4_title", descKey: "rutaA_p4_desc", href: "/desarrollo", kind: "practica" },
      { id: "a-analisis", titleKey: "rutaA_p5_title", descKey: "rutaA_p5_desc", href: "/analisis", kind: "practica" },
      { id: "a-facturas", titleKey: "rutaA_p6_title", descKey: "rutaA_p6_desc", href: "/facturas", kind: "practica" },
    ],
    project: {
      titleKey: "rutaA_proj_title",
      descKey: "rutaA_proj_desc",
      checklistKeys: ["rutaA_chk1", "rutaA_chk2", "rutaA_chk3", "rutaA_chk4"],
    },
    faq: [
      { qKey: "rutaA_faq1_q", aKey: "rutaA_faq1_a" },
      { qKey: "rutaA_faq2_q", aKey: "rutaA_faq2_a" },
    ],
    comingSoon: false,
  },
  {
    slug: "inversor-cripto",
    titleKey: "rutaB_title",
    subtitleKey: "rutaB_subtitle",
    stackKey: "rutaB_stack",
    outcomeKeys: ["rutaB_out1", "rutaB_out2", "rutaB_out3"],
    steps: [
      { id: "b-manual-invertir", titleKey: "rutaB_p1_title", descKey: "rutaB_p1_desc", href: "/estudiar/manual-invertir", kind: "lectura" },
      { id: "b-juego", titleKey: "rutaB_p2_title", descKey: "rutaB_p2_desc", href: "/estudiar/juego", kind: "practica" },
      { id: "b-clases", titleKey: "rutaB_p3_title", descKey: "rutaB_p3_desc", href: "/estudiar#estudiar-clases", kind: "practica" },
      { id: "b-invertir", titleKey: "rutaB_p4_title", descKey: "rutaB_p4_desc", href: "/", kind: "practica" },
      { id: "b-analisis", titleKey: "rutaB_p5_title", descKey: "rutaB_p5_desc", href: "/analisis", kind: "practica" },
    ],
    project: {
      titleKey: "rutaB_proj_title",
      descKey: "rutaB_proj_desc",
      checklistKeys: ["rutaB_chk1", "rutaB_chk2", "rutaB_chk3", "rutaB_chk4"],
    },
    faq: [
      { qKey: "rutaB_faq1_q", aKey: "rutaB_faq1_a" },
      { qKey: "rutaB_faq2_q", aKey: "rutaB_faq2_a" },
    ],
    comingSoon: false,
  },
  {
    slug: "creador-contenido-ia",
    titleKey: "rutaC_title",
    subtitleKey: "rutaC_subtitle",
    stackKey: "rutaC_stack",
    outcomeKeys: ["rutaC_out1", "rutaC_out2", "rutaC_out3"],
    steps: [
      { id: "c-manual-influencer", titleKey: "rutaC_p1_title", descKey: "rutaC_p1_desc", href: "/estudiar/manual-influencer", kind: "lectura" },
      { id: "c-academia", titleKey: "rutaC_p2_title", descKey: "rutaC_p2_desc", href: "/estudiar#estudiar-academia", kind: "lectura" },
      { id: "c-crear", titleKey: "rutaC_p3_title", descKey: "rutaC_p3_desc", href: "/crear", kind: "practica" },
      { id: "c-analizador", titleKey: "rutaC_p4_title", descKey: "rutaC_p4_desc", href: "/analizador", kind: "practica" },
      { id: "c-tendencias", titleKey: "rutaC_p5_title", descKey: "rutaC_p5_desc", href: "/tendencias", kind: "practica" },
    ],
    project: {
      titleKey: "rutaC_proj_title",
      descKey: "rutaC_proj_desc",
      checklistKeys: ["rutaC_chk1", "rutaC_chk2", "rutaC_chk3", "rutaC_chk4", "rutaC_chk5"],
    },
    faq: [
      { qKey: "rutaC_faq1_q", aKey: "rutaC_faq1_a" },
      { qKey: "rutaC_faq2_q", aKey: "rutaC_faq2_a" },
    ],
    comingSoon: false,
  },
  {
    slug: "agentes-ia-mcp",
    titleKey: "rutaD_title",
    subtitleKey: "rutaD_subtitle",
    stackKey: "rutaD_stack",
    outcomeKeys: [],
    steps: [
      { id: "d-mcp-que-es", titleKey: "rutaD_p1_title", descKey: "rutaD_p1_desc", href: null, kind: "planeado" },
      { id: "d-mcp-servidor", titleKey: "rutaD_p2_title", descKey: "rutaD_p2_desc", href: null, kind: "planeado" },
      { id: "d-agentes", titleKey: "rutaD_p3_title", descKey: "rutaD_p3_desc", href: null, kind: "planeado" },
      { id: "d-primer-agente", titleKey: "rutaD_p4_title", descKey: "rutaD_p4_desc", href: null, kind: "planeado" },
    ],
    project: null,
    faq: [{ qKey: "rutaD_faq1_q", aKey: "rutaD_faq1_a" }],
    comingSoon: true,
  },
];

export function roadmapBySlug(slug: string): Roadmap | undefined {
  return ROADMAPS.find((r) => r.slug === slug);
}

/** "Cuánto vas a practicar", derivado de los pasos enlazados: módulos =
 * pasos de la ruta, prácticas = pasos de tipo práctica, proyectos = 1.
 * null en rutas en preparación: no se muestran conteos. */
export function roadmapCounts(roadmap: Roadmap): {
  modulos: number;
  practicas: number;
  proyectos: number;
} | null {
  if (roadmap.comingSoon) return null;
  return {
    modulos: roadmap.steps.length,
    practicas: roadmap.steps.filter((s) => s.kind === "practica").length,
    proyectos: roadmap.project ? 1 : 0,
  };
}

/** Progreso guardado en localStorage (amable con invitados: no hay
 * backend ni cuentas implicadas). */
export type RoadmapProgress = {
  /** Ids de pasos completados, en orden de marcado. */
  steps: string[];
  /** Proyecto final completado. */
  project: boolean;
  /** Fecha ISO del día en que se completó el proyecto, o null. */
  completedAt: string | null;
};

export function emptyProgress(): RoadmapProgress {
  return { steps: [], project: false, completedAt: null };
}

/** Desbloqueo secuencial: el paso i se desbloquea al completar el
 * anterior (el primero siempre está desbloqueado). */
export function isStepUnlocked(roadmap: Roadmap, index: number, progress: RoadmapProgress): boolean {
  if (index <= 0) return true;
  return progress.steps.includes(roadmap.steps[index - 1].id);
}

export function isStepDone(stepId: string, progress: RoadmapProgress): boolean {
  return progress.steps.includes(stepId);
}

/** El proyecto final se desbloquea al completar todos los pasos. */
export function isProjectUnlocked(roadmap: Roadmap, progress: RoadmapProgress): boolean {
  return roadmap.steps.every((s) => progress.steps.includes(s.id));
}

export function isRoadmapComplete(roadmap: Roadmap, progress: RoadmapProgress): boolean {
  return roadmap.project !== null && progress.project && isProjectUnlocked(roadmap, progress);
}

/** Ayudante "¿No sabés cuál elegir?": 3 preguntas, cada respuesta suma
 * un punto a una ruta; gana la de más puntos (empate: la primera en
 * orden). Solo cliente, sin backend. */
export type HelperChoice = "emprendedor-digital" | "inversor-cripto" | "creador-contenido-ia";

export function recommendRoadmap(answers: HelperChoice[]): HelperChoice {
  const points: Record<HelperChoice, number> = {
    "emprendedor-digital": 0,
    "inversor-cripto": 0,
    "creador-contenido-ia": 0,
  };
  for (const a of answers) points[a] += 1;
  const order: HelperChoice[] = ["emprendedor-digital", "inversor-cripto", "creador-contenido-ia"];
  return order.reduce((best, slug) => (points[slug] > points[best] ? slug : best), order[0]);
}
