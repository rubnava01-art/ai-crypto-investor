// Asesor de podcast (2026-12-14, orden de Rubén): transforma una
// idea, frase o tema semilla en una escaleta de podcast estructurada
// y lista para grabar — ficha rápida, escaleta con tiempos, guía de
// grabación por bloque y notas de producción.
//
// Módulo PURO (sin React ni red): lo consumen
// components/PodcastPanel.tsx y el test lib/podcast.test.ts.
// Honestidad de la casa: la plataforma no tiene un proveedor de IA
// activo, así que esto es un generador ESTRUCTURADO POR REGLAS que
// corre 100 % en el navegador: ordena la idea del usuario en la
// estructura de un episodio y le deja marcados los espacios para su
// ejemplo o historia. Nunca inventa estadísticas, citas exactas ni
// nombres de libros o personas; los ejemplos hipotéticos van
// etiquetados como ejemplo.

export type PodcastFormato = "solitario" | "entrevista" | "cohosts" | "caso";
export type PodcastDuracion = "corto" | "medio" | "largo";
export type PodcastTono = "cercano" | "analitico" | "inspirador" | "ironico" | "educativo";
export type PodcastLang = "es" | "en";

export interface PodcastInput {
  idea: string;
  formato: PodcastFormato;
  duracion: PodcastDuracion;
  tono: PodcastTono;
  audiencia?: string;
  lang: PodcastLang;
}

export interface PodcastBloque {
  id: "gancho" | "encuadre" | "pilar1" | "pilar2" | "pilar3" | "cierre";
  nombre: string;
  minutos: number;
  objetivo: string;
  /** Frase de apertura o transición sugerida para decir al micrófono. */
  apertura: string;
  puntos: string[];
  /** Espacio marcado para el ejemplo/historia del usuario. */
  ejemploSlot: string;
}

export interface PodcastEscaleta {
  idea: string;
  formato: PodcastFormato;
  duracion: PodcastDuracion;
  tono: PodcastTono;
  titulos: string[];
  angulo: string;
  audiencia: string;
  duracionMin: number;
  bloques: PodcastBloque[];
  notasProduccion: string[];
  /** 2 variantes de enfoque cuando la idea es muy amplia; si no, []. */
  variantes: string[];
  ideaAmplia: boolean;
}

export type PodcastResultado =
  | { ok: true; valor: PodcastEscaleta }
  | { ok: false; error: "ideaVacia" | "ideaLarga" };

const MAX_IDEA = 280;

// Temas semilla tan genéricos que piden variantes de enfoque.
const GENERICAS = new Set([
  "negocios", "dinero", "éxito", "exito", "marketing", "vida", "salud",
  "emprendimiento", "ventas", "liderazgo", "productividad", "motivación",
  "motivacion", "finanzas", "tecnología", "tecnologia", "redes sociales",
  "business", "money", "success", "life", "health", "sales",
  "leadership", "productivity", "motivation", "finance", "technology",
  "social media", "entrepreneurship",
]);

/** Una idea es «muy amplia» si es muy corta o un tema genérico. */
export function esIdeaAmplia(idea: string): boolean {
  const limpio = idea.trim().toLowerCase().replace(/[.!?¡¿]+$/g, "");
  if (GENERICAS.has(limpio)) return true;
  const palabras = limpio.split(/\s+/).filter(Boolean);
  return palabras.length <= 2;
}

function capitalizar(s: string): string {
  const t = s.trim().replace(/[.!?¡¿]+$/g, "");
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

/** Tiempos por bloque según la duración objetivo (minutos). */
const TIEMPOS: Record<PodcastDuracion, { total: number; gancho: number; encuadre: number; pilares: number[]; cierre: number }> = {
  corto: { total: 8, gancho: 1, encuadre: 1.5, pilares: [2, 2], cierre: 1.5 },
  medio: { total: 15, gancho: 1, encuadre: 2, pilares: [3.5, 3.5, 3], cierre: 2 },
  largo: { total: 30, gancho: 1.5, encuadre: 3, pilares: [7, 7, 6.5], cierre: 5 },
};

interface Plantillas {
  titulos: ((idea: string) => string)[];
  angulo: (idea: string, audiencia: string) => string;
  audienciaDefecto: string;
  nombres: Record<PodcastBloque["id"], string>;
  objetivos: Record<PodcastBloque["id"], string>;
  aperturas: Record<PodcastBloque["id"], (idea: string) => string>;
  puntos: Record<PodcastBloque["id"], (idea: string) => string[]>;
  ejemploSlot: string;
  notas: string[];
  variantes: ((idea: string) => string)[];
  matizTono: Record<PodcastTono, string>;
  matizFormato: Record<PodcastFormato, string>;
}

const ES: Plantillas = {
  titulos: [
    (i) => `${capitalizar(i)}: lo que nadie te explica`,
    (i) => `Hablemos de ${i.toLowerCase()}: sin vueltas`,
    (i) => `${capitalizar(i)} en la práctica: errores y aciertos`,
  ],
  angulo: (i, a) =>
    `Ángulo central: bajar «${i}» a tierra para ${a} — qué significa en la práctica, qué errores se repiten y qué se puede aplicar esta misma semana.`,
  audienciaDefecto: "personas que están empezando con este tema y quieren claridad sin humo",
  nombres: {
    gancho: "Gancho (Hook)",
    encuadre: "Definición y encuadre",
    pilar1: "Pilar 1 — El concepto en la práctica",
    pilar2: "Pilar 2 — El error más común (y su contraste)",
    pilar3: "Pilar 3 — Aplicación paso a paso",
    cierre: "Cierre con retorno",
  },
  objetivos: {
    gancho: "Ganar los primeros 60 segundos: una promesa concreta de lo que el oyente se lleva.",
    encuadre: "Definir el tema en términos prácticos y anunciar el ángulo del episodio.",
    pilar1: "Explicar la idea central con un ejemplo concreto.",
    pilar2: "Mostrar el error que más se repite y qué hacer en su lugar.",
    pilar3: "Convertir la idea en pasos aplicables esta semana.",
    cierre: "Resumir lo clave, dejar una idea memorable y una llamada a la acción sencilla.",
  },
  aperturas: {
    gancho: (i) =>
      `«Si ${i.toLowerCase()} te ha salido mal alguna vez, este episodio es para ti: en los próximos minutos te muestro qué cambiar, sin vueltas.»`,
    encuadre: (i) =>
      `«Primero, pongamos las cartas sobre la mesa: cuando digo ${i.toLowerCase()}, hablo de esto en la práctica…»`,
    pilar1: () => `«Vamos al primer punto, el que sostiene todo lo demás.»`,
    pilar2: () => `«Ahora el error que veo repetirse una y otra vez — y ojo, porque es fácil caer.»`,
    pilar3: () => `«Bien, ¿y cómo se aplica esto mañana mismo? Así, paso a paso.»`,
    cierre: () => `«Si te quedas con una sola idea de este episodio, que sea esta.»`,
  },
  puntos: {
    gancho: (i) => [
      `Abre con la promesa: qué va a poder hacer el oyente con ${i.toLowerCase()} al terminar.`,
      "Una frase de tensión: el problema concreto que este episodio resuelve.",
      "Nada de saludos largos: directo al tema en la primera frase.",
    ],
    encuadre: (i) => [
      `Define ${i.toLowerCase()} en una frase simple, como se lo explicarías a un amigo.`,
      "Aclara qué NO es (el malentendido más común) en una línea.",
      "Anuncia el recorrido: los pilares que vienen, en una frase.",
    ],
    pilar1: (i) => [
      `La idea central de ${i.toLowerCase()} explicada con un caso concreto.`,
      "Conecta concepto → ejemplo → qué significa para el oyente.",
      "Cierra el pilar con una frase resumen que se pueda recordar.",
    ],
    pilar2: () => [
      "El error más común, contado como se ve en la vida real.",
      "El contraste: qué pasa cuando se hace bien.",
      "El matiz: cuándo la regla general no aplica.",
    ],
    pilar3: () => [
      "Paso 1, 2 y 3 en orden, cada uno en una frase accionable.",
      "Qué hacer si el primer paso falla (plan B breve).",
      "Cómo saber que funcionó: una señal simple de comprobar.",
    ],
    cierre: () => [
      "Resumen en 2–3 frases: una por pilar.",
      "La idea memorable: una sola frase que resuma el episodio.",
      "Llamada a la acción sencilla: una cosa concreta para hacer hoy.",
    ],
  },
  ejemploSlot: "✍️ Tu ejemplo o historia aquí: cuenta un caso real tuyo o de un cliente (si es hipotético, dilo: «imagina que…»).",
  notas: [
    "Ritmo: frases cortas en el gancho; deja respirar los pilares con pausas de un segundo entre ideas.",
    "Graba el gancho al final, cuando ya sabes cómo quedó el episodio: sale más directo.",
    "Corta las muletillas largas en edición, pero deja las pausas naturales: suenan humanas.",
    "Si un pilar se alarga, recorta el ejemplo, no la idea central.",
    "Cierra grabando el título en voz alta: si suena bien dicho, funcionará escrito.",
  ],
  variantes: [
    (i) => `Enfoque «errores»: los 3 errores más caros al empezar con ${i.toLowerCase()} (y cómo evitarlos).`,
    (i) => `Enfoque «historia»: un caso real, paso a paso, de cómo ${i.toLowerCase()} cambió un resultado concreto.`,
  ],
  matizTono: {
    cercano: "Habla como en una conversación: frases claras, ritmo variado, sin discurso acartonado.",
    analitico: "Apóyate en contrastes y en «esto sí / esto no» para que el oyente compare.",
    inspirador: "Cierra cada pilar con lo que es posible si se aplica, sin promesas exageradas.",
    ironico: "Usa la ironía con medida: un guiño por pilar, nunca burla del oyente.",
    educativo: "Define cada término nuevo en la misma frase en que aparece.",
  },
  matizFormato: {
    solitario: "Monólogo: mira a un oyente imaginario concreto y háblale a él, no a «todos».",
    entrevista: "Entrevista: convierte cada pilar en 2 preguntas — una de historia y una de aplicación — y deja que el invitado responda sin interrumpir.",
    cohosts: "Co-hosts: reparte los pilares entre voces y deja que el segundo aporte el contraste o el ejemplo.",
    caso: "Análisis de caso: abre con el caso, desarrolla los pilares sobre ese caso y cierra con qué se haría distinto.",
  },
};

const EN: Plantillas = {
  titulos: [
    (i) => `${capitalizar(i)}: what nobody explains`,
    (i) => `Let's talk about ${i.toLowerCase()}: no fluff`,
    (i) => `${capitalizar(i)} in practice: mistakes and wins`,
  ],
  angulo: (i, a) =>
    `Central angle: bring "${i}" down to earth for ${a} — what it means in practice, which mistakes keep repeating, and what can be applied this very week.`,
  audienciaDefecto: "people getting started with this topic who want clarity without the hype",
  nombres: {
    gancho: "Hook",
    encuadre: "Definition and framing",
    pilar1: "Pillar 1 — The concept in practice",
    pilar2: "Pillar 2 — The most common mistake (and its contrast)",
    pilar3: "Pillar 3 — Step-by-step application",
    cierre: "Closing with a takeaway",
  },
  objetivos: {
    gancho: "Win the first 60 seconds: a concrete promise of what the listener takes away.",
    encuadre: "Define the topic in practical terms and announce the episode's angle.",
    pilar1: "Explain the core idea with a concrete example.",
    pilar2: "Show the mistake that repeats most and what to do instead.",
    pilar3: "Turn the idea into steps that can be applied this week.",
    cierre: "Sum up the key points, leave one memorable idea and a simple call to action.",
  },
  aperturas: {
    gancho: (i) =>
      `"If ${i.toLowerCase()} has ever gone wrong for you, this episode is for you: in the next few minutes I'll show you what to change, no fluff."`,
    encuadre: (i) =>
      `"First, let's put the cards on the table: when I say ${i.toLowerCase()}, this is what I mean in practice…"`,
    pilar1: () => `"Let's start with the first point — the one everything else stands on."`,
    pilar2: () => `"Now the mistake I see over and over — and watch out, because it's easy to fall into."`,
    pilar3: () => `"So how do you apply this tomorrow? Like this, step by step."`,
    cierre: () => `"If you keep just one idea from this episode, make it this one."`,
  },
  puntos: {
    gancho: (i) => [
      `Open with the promise: what the listener will be able to do with ${i.toLowerCase()} by the end.`,
      "One line of tension: the concrete problem this episode solves.",
      "No long greetings: straight into the topic in the first sentence.",
    ],
    encuadre: (i) => [
      `Define ${i.toLowerCase()} in one simple sentence, as you'd explain it to a friend.`,
      "Say what it is NOT (the most common misunderstanding) in one line.",
      "Announce the route: the pillars ahead, in one sentence.",
    ],
    pilar1: (i) => [
      `The core idea of ${i.toLowerCase()} explained with a concrete case.`,
      "Connect concept → example → what it means for the listener.",
      "Close the pillar with one memorable summary line.",
    ],
    pilar2: () => [
      "The most common mistake, told as it looks in real life.",
      "The contrast: what happens when it's done right.",
      "The nuance: when the general rule doesn't apply.",
    ],
    pilar3: () => [
      "Steps 1, 2 and 3 in order, each in one actionable sentence.",
      "What to do if step one fails (a short plan B).",
      "How to know it worked: one simple signal to check.",
    ],
    cierre: () => [
      "Summary in 2–3 lines: one per pillar.",
      "The memorable idea: a single sentence that sums up the episode.",
      "Simple call to action: one concrete thing to do today.",
    ],
  },
  ejemploSlot: "✍️ Your example or story here: tell a real case of yours or a client's (if it's hypothetical, say so: \"imagine that…\").",
  notas: [
    "Pacing: short sentences in the hook; let the pillars breathe with one-second pauses between ideas.",
    "Record the hook last, once you know how the episode turned out: it comes out sharper.",
    "Cut long fillers in editing, but keep natural pauses: they sound human.",
    "If a pillar runs long, trim the example, not the core idea.",
    "Finish by saying the title out loud: if it sounds good spoken, it will work written.",
  ],
  variantes: [
    (i) => `"Mistakes" angle: the 3 most costly mistakes when starting with ${i.toLowerCase()} (and how to avoid them).`,
    (i) => `"Story" angle: one real case, step by step, of how ${i.toLowerCase()} changed a concrete result.`,
  ],
  matizTono: {
    cercano: "Talk like a conversation: clear sentences, varied rhythm, no stiff speech.",
    analitico: "Lean on contrasts and \"this yes / this no\" so the listener can compare.",
    inspirador: "Close each pillar with what's possible if it's applied, without inflated promises.",
    ironico: "Use irony sparingly: one wink per pillar, never mocking the listener.",
    educativo: "Define every new term in the same sentence where it appears.",
  },
  matizFormato: {
    solitario: "Solo: picture one concrete listener and talk to them, not to \"everyone\".",
    entrevista: "Interview: turn each pillar into 2 questions — one story question and one application question — and let the guest answer without interrupting.",
    cohosts: "Co-hosts: split the pillars between voices and let the second voice bring the contrast or the example.",
    caso: "Case analysis: open with the case, develop the pillars on that case, and close with what you'd do differently.",
  },
};

const PLANTILLAS: Record<PodcastLang, Plantillas> = { es: ES, en: EN };

/** Genera la escaleta estructurada desde la idea del usuario. */
export function generarEscaleta(input: PodcastInput): PodcastResultado {
  const idea = (input.idea ?? "").trim();
  if (!idea) return { ok: false, error: "ideaVacia" };
  if (idea.length > MAX_IDEA) return { ok: false, error: "ideaLarga" };

  const p = PLANTILLAS[input.lang];
  const tiempos = TIEMPOS[input.duracion];
  const audiencia = (input.audiencia ?? "").trim() || p.audienciaDefecto;
  const amplia = esIdeaAmplia(idea);

  const ids: PodcastBloque["id"][] = ["gancho", "encuadre"];
  const minutosPilares = tiempos.pilares;
  minutosPilares.forEach((_, i) => ids.push((`pilar${i + 1}`) as PodcastBloque["id"]));
  ids.push("cierre");

  const minutosDe = (id: PodcastBloque["id"]): number => {
    if (id === "gancho") return tiempos.gancho;
    if (id === "encuadre") return tiempos.encuadre;
    if (id === "cierre") return tiempos.cierre;
    return minutosPilares[Number(id.slice(-1)) - 1];
  };

  const bloques: PodcastBloque[] = ids.map((id) => ({
    id,
    nombre: p.nombres[id],
    minutos: minutosDe(id),
    objetivo: p.objetivos[id],
    apertura: p.aperturas[id](idea),
    puntos: p.puntos[id](idea),
    ejemploSlot: p.ejemploSlot,
  }));

  return {
    ok: true,
    valor: {
      idea,
      formato: input.formato,
      duracion: input.duracion,
      tono: input.tono,
      titulos: p.titulos.map((f) => f(idea)),
      angulo: p.angulo(idea, audiencia),
      audiencia,
      duracionMin: tiempos.total,
      bloques,
      notasProduccion: [p.matizFormato[input.formato], p.matizTono[input.tono], ...p.notas],
      variantes: amplia ? p.variantes.map((f) => f(idea)) : [],
      ideaAmplia: amplia,
    },
  };
}

const TXT: Record<PodcastLang, {
  ficha: string; titulos: string; angulo: string; audiencia: string; duracion: string;
  escaleta: string; bloque: string; objetivo: string; min: string; guia: string;
  apertura: string; puntos: string; notas: string; variantes: string; total: string;
}> = {
  es: {
    ficha: "Ficha rápida del episodio", titulos: "Títulos propuestos", angulo: "Ángulo central",
    audiencia: "Audiencia", duracion: "Duración estimada", escaleta: "Escaleta con tiempos",
    bloque: "Bloque", objetivo: "Objetivo", min: "min", guia: "Guía de grabación",
    apertura: "Frase de apertura / transición sugerida", puntos: "Puntos clave",
    notas: "Notas de producción y edición", variantes: "Variantes de enfoque (la idea es amplia)",
    total: "Total",
  },
  en: {
    ficha: "Episode quick sheet", titulos: "Proposed titles", angulo: "Central angle",
    audiencia: "Audience", duracion: "Estimated length", escaleta: "Timed outline",
    bloque: "Block", objetivo: "Goal", min: "min", guia: "Recording guide",
    apertura: "Suggested opening / transition line", puntos: "Key points",
    notas: "Production and editing notes", variantes: "Alternative angles (the idea is broad)",
    total: "Total",
  },
};

const fmtMin = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Exporta la escaleta como Markdown listo para copiar o descargar. */
export function escaletaAMarkdown(e: PodcastEscaleta, lang: PodcastLang): string {
  const t = TXT[lang];
  const lineas: string[] = [];
  lineas.push(`# ${e.titulos[0]}`);
  lineas.push("");
  lineas.push(`## 1. ${t.ficha}`);
  lineas.push(`- **${t.titulos}:**`);
  e.titulos.forEach((x) => lineas.push(`  - ${x}`));
  lineas.push(`- **${t.angulo}:** ${e.angulo}`);
  lineas.push(`- **${t.audiencia}:** ${e.audiencia}`);
  lineas.push(`- **${t.duracion}:** ~${e.duracionMin} ${t.min}`);
  lineas.push("");
  lineas.push(`## 2. ${t.escaleta}`);
  lineas.push(`| ${t.bloque} | ${t.min} | ${t.objetivo} |`);
  lineas.push("|---|---|---|");
  e.bloques.forEach((b) => lineas.push(`| ${b.nombre} | ${fmtMin(b.minutos)} | ${b.objetivo} |`));
  lineas.push(`| **${t.total}** | **${fmtMin(e.duracionMin)}** | |`);
  lineas.push("");
  lineas.push(`## 3. ${t.guia}`);
  e.bloques.forEach((b) => {
    lineas.push(`### ${b.nombre} (~${fmtMin(b.minutos)} ${t.min})`);
    lineas.push(`- **${t.objetivo}:** ${b.objetivo}`);
    lineas.push(`- **${t.apertura}:** ${b.apertura}`);
    lineas.push(`- **${t.puntos}:**`);
    b.puntos.forEach((x) => lineas.push(`  - ${x}`));
    lineas.push(`- ${b.ejemploSlot}`);
    lineas.push("");
  });
  lineas.push(`## 4. ${t.notas}`);
  e.notasProduccion.forEach((n) => lineas.push(`- ${n}`));
  if (e.variantes.length > 0) {
    lineas.push("");
    lineas.push(`## ${t.variantes}`);
    e.variantes.forEach((v, i) => lineas.push(`${i + 1}. ${v}`));
  }
  return lineas.join("\n");
}
