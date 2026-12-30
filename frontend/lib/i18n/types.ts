// Tipos del diccionario (extraídos de lib/i18n.tsx en Fase 4, sin cambios
// en las cadenas existentes). Las secciones son Record<string,string> salvo
// header/nav/common, como antes; `reliability` agrupa las cadenas nuevas
// de fiabilidad (Fase 4: errores mapeados, cargar más, confirmaciones).

export type Lang = "es" | "en";

export type NavKey =
  | "inicio"
  | "invertir"
  | "estudiar"
  | "crear"
  | "analizador"
  | "crm"
  | "referidos"
  | "business"
  | "espacio"
  | "facturas"
  | "correos"
  | "chat"
  | "recomendaciones"
  | "desarrollo"
  | "talento"
  | "riesgos"
  | "planillas"
  | "analisis"
  | "tendencias"
  | "auditor"
  | "privacidad"
  | "inventario"
  | "tienda"
  | "perfil"
  | "usuarios"
  | "ajustador"
  | "terminal"
  | "flujos"
  | "planes"
  | "portal"
  | "asistente"
  | "asesoriaImagen"
  | "herramientas";

export type Dictionary = {
  header: {
    brand: string;
    tagline: string;
    navAria: string;
    language: string;
  };
  /** Entradas del menú + cadena neutra mientras /me resuelve (corrección
   * QA 2026-11-10 nº 1): `checkingRole` no es una entrada de módulo, por
   * eso va como campo aparte del Record de NavKey. */
  nav: Record<NavKey, { label: string; hint: string }> & { checkingRole: string; menu: string };
  /** Etiquetas de las familias de navegación agrupada (Fase 5, F1). */
  navGroups: Record<string, string>;
  common: {
    loading: string;
    save: string;
    cancel: string;
    close: string;
    edit: string;
    delete: string;
    create: string;
    back: string;
    logout: string;
    refresh: string;
    refreshing: string;
    clearSearch: string;
  };
  // Slots de traducción total (2026-10-30): cada grupo de trabajo rellena
  // SOLO su marcador con `nombre: Record<string, string>;` por namespace.
  login: Record<string, string>;
  perfil: Record<string, string>;
  shell: Record<string, string>;
  footer: Record<string, string>;
  misc: Record<string, string>;
  dashboard: Record<string, string>;
  invertir: Record<string, string>;
  market: Record<string, string>;
  ai: Record<string, string>;
  asistente: Record<string, string>;
  crm: Record<string, string>;
  referidos: Record<string, string>;
  business: Record<string, string>;
  facturas: Record<string, string>;
  correos: Record<string, string>;
  usuarios: Record<string, string>;
  crear: Record<string, string>;
  logo: Record<string, string>;
  mockup: Record<string, string>;
  academy: Record<string, string>;
  // Diplomado de IA (2026-12-14): módulo dentro de Estudiar con
  // certificado de finalización (no acreditado). Mismo patrón Record.
  diplomado: Record<string, string>;
  clases: Record<string, string>;
  // Verificación pública de certificados (2026-12-21). Mismo patrón Record.
  verificarCert: Record<string, string>;
  analizador: Record<string, string>;
  social: Record<string, string>;
  tendencias: Record<string, string>;
  auditor: Record<string, string>;
  desarrollo: Record<string, string>;
  recomendaciones: Record<string, string>;
  chat: Record<string, string>;
  espacio: Record<string, string>;
  ambient: Record<string, string>;
  inicio: Record<string, string>;
  inventario: Record<string, string>;
  // Tienda (2026-12-03): escaparate público + panel admin. Mismo patrón Record.
  tienda: Record<string, string>;
  privacidad: Record<string, string>;
  // Secciones nuevas (frontend empresa/análisis): mismo patrón Record.
  talento: Record<string, string>;
  riesgos: Record<string, string>;
  planillas: Record<string, string>;
  analisis: Record<string, string>;
  // Manuales de Estudiar: mismo patrón Record.
  manuales: Record<string, string>;
  juego: Record<string, string>;
  // Rutas de aprendizaje en Estudiar (2026-11-30): mismo patrón Record.
  roadmaps: Record<string, string>;
  // Ajustador (tablero de mejora) y videos educativos: mismo patrón.
  ajustador: Record<string, string>;
  videos: Record<string, string>;
  // Compartir contenido real de Estudiar (2026-12-09) y Portafolio.
  compartir: Record<string, string>;
  portafolio: Record<string, string>;
  // Asesoría de Imagen (colorimetría personal, 2026-12-10): guía por
  // reglas con las 12 estaciones, sin análisis por IA ni try-on.
  asesoriaImagen: Record<string, string>;
  // Flujos (constructor visual de automatizaciones, solo localStorage).
  flujos: Record<string, string>;
  // Planes (precios de suscripción, aprobados por Rubén 2026-11-06).
  planes: Record<string, string>;
  // Onboarding de 3 pasos + panel "Hoy" (Fase 4 mejoras-v1, tareas 3 y 7).
  onboarding: Record<string, string>;
  hoy: Record<string, string>;
  // Buscador global Ctrl+K (Fase 4 mejoras-v1, tarea 4).
  buscador: Record<string, string>;
  // Textos legales públicos (Fase 2 mejoras-v1, tarea 1): cromo de las
  // páginas /legal/* (títulos, sello de borrador, fecha y contacto).
  legal: Record<string, string>;
  // Aviso de simulación (Fase 2 mejoras-v1, tarea 2): banner visible en
  // todas las pantallas de señales y precios.
  simulacion: Record<string, string>;
  // Landing pública, menú público y página de contacto (2026-11-12).
  landing: Record<string, string>;
  // Landing /start y upsell tras herramienta libre (2026-12-17).
  start: Record<string, string>;
  upsell: Record<string, string>;
  guest: Record<string, string>;
  publicNav: Record<string, string>;
  // Aprende gratis (lote D, 2026-12-16): conocimiento básico
  // gratuito en 3 rutas cortas, página pública /aprende.
  aprende: Record<string, string>;
  // Sobre el fundador (narrativa 2026-12-16): bio, formación,
  // publicaciones y experiencia reales de Rubén Navarrete.
  fundador: Record<string, string>;
  contacto: Record<string, string>;
  // Página pública /verificar-correo (Fase 1 mejoras-v1, corrección F1).
  verifyEmail: Record<string, string>;
  // Gestos de Estudiar (swipe entre secciones y manuales): mismo patrón.
  estudiarGestos: Record<string, string>;
  // Herramientas vendibles (TBT-Herramientas, FASE 2, 2026-11-24): sección
  // pública #herramientas y página /herramientas. Mismo patrón Record.
  herramientas: Record<string, string>;
  // Pack Empresa USA (2026-12-20): ruta de 7 pasos, calculadora LLC
  // y herramientas externas verificadas. Mismo patrón Record.
  empresaUsa: Record<string, string>;
  // Grants USA (2026-12-20): buscador, verificador y calculadora.
  grantsUsa: Record<string, string>;
  // Asesoría de Deudas (2026-12-21): calculadora + guía honesta.
  asesoriaDeudas: Record<string, string>;
  // Generador de ideas de app (2026-12-28).
  generadorIdeas: Record<string, string>;
  // Estrategia de camisetas (2026-12-30): pagina publica /camisetas.
  camisetas: Record<string, string>;
  // Estrategia de camisetas (2026-12-30).
  estrategiaCamisetas: Record<string, string>;
  // Llamadas y reseñas + Dropshipping (2026-12-30), kit manual y plantillas.
  llamadasResenas: Record<string, string>;
  dropshippingIa: Record<string, string>;
  // Recursos (2026-12-06): página pública /recursos — problemas, camino
  // guiado, catálogo y calculadora de publicidad. Mismo patrón Record.
  recursos: Record<string, string>;
  // Envíos internacionales (prototipo 2026-11-25, Fase 2 Nivel 1):
  // calculadora comparativa + guía USDC→Bitso→SPEI + seguimiento
  // simulado. Todo el texto en español; la simulación no mueve dinero.
  envios: Record<string, string>;
  // Bandeja "Preguntas por enseñar" del Asistente (solo admin, 2026-11-23)
  // y textos de los gráficos de datos propios estilo Semrush.
  preguntas: Record<string, string>;
  reliability: Record<string, string>;
  // Terminal (consola simulada, solo admin): mismo patrón.
  terminal: Record<string, string>;
  // NEST (2026-11-17): módulos dentro de Negocio > Marketing.
  citas: Record<string, string>;
  portal: Record<string, string>;
  contenido: Record<string, string>;
  bi: Record<string, string>;
  // NEST (2026-11-17): Test exprés para Brief de Marca.
  brief: Record<string, string>;
};
