"use client";

// Sección pública «Recursos» (2026-12-06). Adaptación (NO copia) de la
// página de recursos de referencia: copy original en voz de Rubén.
// Contenido 100 % estático: no lee el token ni dispara llamadas
// autenticadas. Componente COMPARTIDO en estructura con
// <HerramientasSection /> (filtro + buscador, patrón ModuleNav) pero
// con su propio catálogo (lib/recursos.ts): 43 herramientas, la
// calculadora de publicidad, 4 rutas (una en preparación), 8 productos
// de pago de la Tienda y ayuda (Asistente + /contacto).
// - Picker de 4 problemas: al elegir uno se arma «Tu ruta» (problema
//   → herramienta/calculadora real → Asistente gratis → /contacto),
//   persistido en localStorage (clave gbp-recursos-camino-v1, patrón
//   roadmaps: solo el id del problema, sin backend ni cuentas).
// - Tarjetas de herramientas: título y descripción REALES de i18n (las
//   mismas fuentes que HerramientasSection: t.nav, t.clases, t.crear,
//   t.logo, t.mockup, t.estudiarGestos, t.landing, t.envios) y
//   herramientas.<id>Desc — no se escribe copy nuevo para ellas.
//   CTA «Probar sin cuenta» a su ancla directa si es libre;
//   «Abrir» a /login?next=<ruta> si necesita cuenta (mismo patrón que
//   HerramientasSection). Sin badge de plan: el plan se ve en
//   /herramientas; aquí el corte es por problema y por tipo.
// - Productos de pago: precio real de los seeds y badge «De pago»
//   siempre — nunca se ofrecen gratis.
// - Calculadora de publicidad: 100 % navegador, sin registro. Inputs
//   precio de venta, costo por unidad, presupuesto y costo por
//   mensaje; outputs margen por venta, mensajes estimados, ventas para
//   cubrir el presupuesto y ganancia neta estimada (techo optimista:
//   supone que cada mensaje termina en venta; la UI lo dice así).
// - Sin testimonios, clientes, métricas ni badges de popularidad.
//   Ninguna tarjeta promete ganancias.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "../lib/i18n";
import {
  HERRAMIENTAS,
  OPEN_ASISTENTE_EVENT,
  type HerramientaId,
} from "../lib/herramientas";
import { ROADMAPS } from "../lib/roadmaps";
import {
  PROBLEMAS,
  RECURSOS_CAMINO_KEY,
  RECURSOS_CATALOGO,
  TIENDA_PRODUCTOS,
  calcularPublicidad,
  problemaById,
  type ProblemaId,
  type RecursoCatalogo,
  type RecursoKind,
} from "../lib/recursos";
import { SearchInput } from "./ui";

/** Normaliza para el buscador (patrón ModuleNav): minúsculas, sin acentos. */
function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const fmtUsd = (n: number, locale: string) =>
  n.toLocaleString(locale, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function RecursosSection({ headingLevel = "h2" }: { headingLevel?: "h1" | "h2" } = {}) {
  const { t, lang } = useLanguage();
  const r = t.recursos;
  const h = t.herramientas;
  const l = t.landing;
  const locale = lang === "en" ? "en-US" : "es-MX";

  // --- Picker + «Tu ruta» (persistido en localStorage). ---
  const [problema, setProblema] = useState<ProblemaId | null>(null);
  const [caminoLoaded, setCaminoLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECURSOS_CAMINO_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed === "string" && problemaById(parsed)) {
          setProblema(parsed as ProblemaId);
        }
      }
    } catch {
      // localStorage bloqueado: el camino solo vive en la sesión.
    }
    setCaminoLoaded(true);
  }, []);
  const pickProblema = (id: ProblemaId) => {
    setProblema(id);
    try {
      window.localStorage.setItem(RECURSOS_CAMINO_KEY, JSON.stringify(id));
    } catch {
      // Sin persistencia: el camino sigue usable en la sesión.
    }
  };
  const clearProblema = () => {
    setProblema(null);
    try {
      window.localStorage.removeItem(RECURSOS_CAMINO_KEY);
    } catch {
      // Nada que borrar.
    }
  };
  const problemaSel = problema ? problemaById(problema) : undefined;

  // --- Títulos y descripciones reales por herramienta (mismas fuentes
  // que HerramientasSection; memoizados para no reconstruirlos en cada
  // tecla del buscador). ---
  const titles: Record<HerramientaId, string> = useMemo(
    () => ({
      invertir: t.nav.invertir.label,
      precios: l.ai6Title,
      academia: t.estudiarGestos.tabAcademia,
      manuales: t.estudiarGestos.tabManuales,
      juego: t.estudiarGestos.tabJuego,
      videos: t.estudiarGestos.tabVideos,
      calculadora: t.clases.calcTitle,
      conversor: t.clases.convTitle,
      grafica: t.clases.chartTitle,
      indicadores: t.clases.indTitle,
      bitcoin: t.clases.btcTitle,
      rentabilidad: t.clases.rentTitle,
      copies: t.crear.copyTitle,
      logo: t.logo.title,
      mockup: t.mockup.title,
      tendencias: t.crear.trendsTitle,
      crm: t.nav.crm.label,
      facturas: t.nav.facturas.label,
      inventario: t.nav.inventario.label,
      correos: t.nav.correos.label,
      referidos: t.nav.referidos.label,
      talento: t.nav.talento.label,
      riesgos: t.nav.riesgos.label,
      planillas: t.nav.planillas.label,
      analisis: t.nav.analisis.label,
      espacio: t.nav.espacio.label,
      envios: t.envios.cardTitle,
      // Públicas 2026-12-11: título desde t.herramientas.<id>Title.
      precioVenta: h.precioVentaTitle,
      whatsapp: h.whatsappTitle,
      contadorRedes: h.contadorRedesTitle,
      puntoEquilibrio: h.puntoEquilibrioTitle,
      descuento: h.descuentoTitle,
      asesorPodcast: h.podcastTitle,
      mapaCalor: h.mapaCalorTitle,
      empresaUsa: h.empresaUsaTitle,
      calculadoraLlc: h.calculadoraLlcTitle,
      grantsUsa: h.grantsUsaTitle,
      verificadorGrants: h.verificadorGrantsTitle,
      asesoriaDeudas: h.asesoriaDeudasTitle,
      generadorIdeas: h.generadorIdeasTitle,
      estrategiaCamisetas: h.estrategiaCamisetasTitle,
      llamadasResenas: h.llamadasResenasTitle,
      dropshippingIa: h.dropshippingIaTitle,
    }),
    [t, l],
  );
  const texts: Record<HerramientaId, string> = useMemo(
    () => ({
      invertir: h.invertirDesc,
      precios: h.preciosDesc,
      academia: h.academiaDesc,
      manuales: h.manualesDesc,
      juego: h.juegoDesc,
      videos: h.videosDesc,
      calculadora: h.calculadoraDesc,
      conversor: h.conversorDesc,
      grafica: h.graficaDesc,
      indicadores: h.indicadoresDesc,
      bitcoin: h.bitcoinDesc,
      rentabilidad: h.rentabilidadDesc,
      copies: h.copiesDesc,
      logo: h.logoDesc,
      mockup: h.mockupDesc,
      tendencias: h.tendenciasDesc,
      crm: h.crmDesc,
      facturas: h.facturasDesc,
      inventario: h.inventarioDesc,
      correos: h.correosDesc,
      referidos: h.referidosDesc,
      talento: h.talentoDesc,
      riesgos: h.riesgosDesc,
      planillas: h.planillasDesc,
      analisis: h.analisisDesc,
      espacio: h.espacioDesc,
      envios: h.enviosDesc,
      precioVenta: h.precioVentaDesc,
      whatsapp: h.whatsappDesc,
      contadorRedes: h.contadorRedesDesc,
      puntoEquilibrio: h.puntoEquilibrioDesc,
      descuento: h.descuentoDesc,
      asesorPodcast: h.asesorPodcastDesc,
      mapaCalor: h.mapaCalorDesc,
      empresaUsa: h.empresaUsaDesc,
      calculadoraLlc: h.calculadoraLlcDesc,
      grantsUsa: h.grantsUsaDesc,
      verificadorGrants: h.verificadorGrantsDesc,
      asesoriaDeudas: h.asesoriaDeudasDesc,
      generadorIdeas: h.generadorIdeasDesc,
      estrategiaCamisetas: h.estrategiaCamisetasDesc,
      llamadasResenas: h.llamadasResenasDesc,
      dropshippingIa: h.dropshippingIaDesc,
    }),
    [h],
  );
  const kindLabel: Record<RecursoKind, string> = useMemo(
    () => ({
      herramienta: r.filterTools,
      calculadora: r.calcCardTitle,
      ruta: r.filterRoutes,
      producto: r.filterStore,
      ayuda: r.filterHelp,
    }),
    [r],
  );
  const productoBySlug = useMemo(
    () => new Map(TIENDA_PRODUCTOS.map((p) => [p.slug, p])),
    [],
  );
  const roadmapBySlug = useMemo(
    () => new Map(ROADMAPS.map((roadmap) => [roadmap.slug, roadmap])),
    [],
  );

  // Título + descripción de cada tarjeta del catálogo (para el grid y
  // para el buscador). Las herramientas reusan su copy real; rutas y
  // productos usan sus claves i18n; la calculadora y la ayuda usan
  // recursos.*.
  const cardText = (card: RecursoCatalogo): { title: string; desc: string } => {
    switch (card.kind) {
      case "herramienta":
        return { title: titles[card.id as HerramientaId], desc: texts[card.id as HerramientaId] };
      case "calculadora":
        return { title: r.calcCardTitle, desc: r.calcCardDesc };
      case "ruta": {
        const roadmap = roadmapBySlug.get(card.id);
        return roadmap
          ? { title: t.roadmaps[roadmap.titleKey], desc: t.roadmaps[roadmap.subtitleKey] }
          : { title: card.id, desc: "" };
      }
      case "producto": {
        const producto = productoBySlug.get(card.id);
        return producto
          ? { title: producto.name, desc: r[producto.descKey] }
          : { title: card.id, desc: "" };
      }
      case "ayuda":
        return card.id === "asistente"
          ? { title: r.helpAsistenteTitle, desc: r.helpAsistenteDesc }
          : { title: r.helpContactoTitle, desc: r.helpContactoDesc };
    }
  };

  // --- Filtro por tipo + buscador (patrón HerramientasSection). ---
  // Lote C (2026-12-16): el catálogo de Recursos ya NO repite las 33
  // herramientas (viven en /herramientas, enlazadas arriba del
  // catálogo); aquí quedan rutas, productos, calculadora y ayuda.
  // El picker «Tu ruta» sigue usando las herramientas reales.
  const catalogoSinHerramientas = useMemo(
    () => RECURSOS_CATALOGO.filter((c) => c.kind !== "herramienta"),
    [],
  );
  const [filter, setFilter] = useState<RecursoKind | "todas">("todas");
  const [query, setQuery] = useState("");
  const q = norm(query.trim());
  const filtered = useMemo(() => {
    if (!q) return filter === "todas" ? catalogoSinHerramientas : catalogoSinHerramientas.filter((c) => c.kind === filter);
    return catalogoSinHerramientas.filter((card) => {
      if (filter !== "todas" && card.kind !== filter) return false;
      const { title, desc } = cardText(card);
      return norm(`${title} ${desc} ${kindLabel[card.kind]}`).includes(q);
    });
    // cardText depende de titles/texts/r/t: se reconstruye con ellos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, filter, titles, texts, kindLabel, r, t, catalogoSinHerramientas]);

  const openAsistente = () => {
    window.dispatchEvent(new CustomEvent(OPEN_ASISTENTE_EVENT));
  };

  // --- Calculadora de publicidad (100 % navegador). ---
  const [precio, setPrecio] = useState("");
  const [costo, setCosto] = useState("");
  const [presupuesto, setPresupuesto] = useState("");
  const [costoMensaje, setCostoMensaje] = useState("");
  const inputsFilled =
    precio.trim() !== "" && costo.trim() !== "" && presupuesto.trim() !== "" && costoMensaje.trim() !== "";
  const inputsFinite =
    inputsFilled &&
    [precio, costo, presupuesto, costoMensaje].every((v) => Number.isFinite(Number(v)));
  const resultado =
    inputsFinite
      ? calcularPublicidad({
          precioVenta: Number(precio),
          costoUnidad: Number(costo),
          presupuesto: Number(presupuesto),
          costoPorMensaje: Number(costoMensaje),
        })
      : null;
  const calcValid = resultado !== null && resultado.margenPorVenta !== null;
  const inputClass =
    "mt-1 w-full min-h-[44px] rounded-lg border border-slate-700 bg-fintech-header px-3.5 py-2.5 text-sm text-slate-100 tabular-nums placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40";

  const Heading = headingLevel;

  // Herramienta del paso 2 del camino (o la calculadora de publicidad).
  const caminoTool = problemaSel
    ? problemaSel.toolId === "calculadora-publicidad"
      ? { title: r.calcCardTitle, desc: r.calcCardDesc, href: "/recursos#calculadora-publicidad", free: true }
      : (() => {
          const tool = HERRAMIENTAS.find((tool) => tool.id === problemaSel.toolId);
          if (!tool) return null;
          return {
            title: titles[tool.id],
            desc: texts[tool.id],
            href: tool.href,
            free: tool.free,
          };
        })()
    : null;

  return (
    <section id="recursos" aria-label={r.sectionAria} className="scroll-mt-20 border-t border-slate-800/80 py-14 sm:py-20">
      <Heading className="fintech-h2">{r.title}</Heading>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">{r.intro}</p>

      {/* Picker: ¿qué necesitas resolver hoy? */}
      <h2 className="mt-10 text-xl font-bold tracking-tight text-slate-50">{r.pickerTitle}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{r.pickerIntro}</p>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {PROBLEMAS.map((problem) => {
          const selected = problema === problem.id;
          return (
            <button
              key={problem.id}
              type="button"
              aria-pressed={selected}
              onClick={() => pickProblema(problem.id)}
              className={`min-h-[44px] rounded-xl border p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                selected
                  ? "border-emerald-500 bg-emerald-500/10"
                  : "border-white/10 bg-white/[0.03] hover:border-emerald-500/40"
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="text-base font-bold text-slate-50">{r[problem.titleKey]}</span>
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-base font-bold ${
                    selected
                      ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                      : "border-white/15 text-slate-300"
                  }`}
                >
                  →
                </span>
              </span>
              <span className="mt-2 block text-sm leading-relaxed text-slate-400">{r[problem.descKey]}</span>
            </button>
          );
        })}
      </div>

      {/* «Tu ruta»: se arma al elegir un problema y queda guardado. */}
      <div className="fintech-card mt-6 p-5 sm:p-6" aria-live="polite">
        <h3 className="text-lg font-bold text-slate-50">{r.caminoTitle}</h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{r.caminoIntro}</p>
        {!caminoLoaded || !problemaSel || !caminoTool ? (
          <div className="fintech-empty mt-4 flex flex-col items-center gap-2 px-4 py-6">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-slate-500">
              <circle cx="5" cy="19" r="2" />
              <circle cx="19" cy="5" r="2" />
              <path d="M5 17V9a2 2 0 0 1 2-2h8" strokeDasharray="3 3" />
            </svg>
            <p>{r.caminoEmpty}</p>
          </div>
        ) : (
          <ol className="mt-4 space-y-4">
            <li className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">{r.caminoStepProblem}</p>
              <p className="mt-1.5 text-base font-bold text-slate-50">{r[problemaSel.titleKey]}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{r[problemaSel.descKey]}</p>
            </li>
            <li className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">{r.caminoStepTool}</p>
              <p className="mt-1.5 text-base font-bold text-slate-50">{caminoTool.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{caminoTool.desc}</p>
              <div className="mt-3">
                <Link
                  href={caminoTool.free ? caminoTool.href : `/login?next=${encodeURIComponent(caminoTool.href)}`}
                  className="fintech-btn fintech-btn-primary px-5 py-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                >
                  {caminoTool.free ? r.openFree : r.caminoOpenTool}
                </Link>
              </div>
            </li>
            <li className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">{r.caminoStepAsk}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{r.caminoAskDesc}</p>
              <div className="mt-3">
                <button
                  type="button"
                  onClick={openAsistente}
                  className="fintech-btn fintech-btn-primary px-5 py-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                >
                  {r.caminoAskCta}
                </button>
              </div>
            </li>
            <li className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">{r.caminoStepCall}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{r.caminoCallDesc}</p>
              <div className="mt-3">
                <Link
                  href="/contacto"
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-5 py-3 text-sm font-bold text-zinc-100 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                >
                  {r.caminoCallCta}
                </Link>
              </div>
            </li>
          </ol>
        )}
        {caminoLoaded && problemaSel && (
          <div className="mt-4">
            <button
              type="button"
              onClick={clearProblema}
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-semibold text-blue-400 transition-colors hover:text-blue-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
            >
              {r.caminoClear}
            </button>
          </div>
        )}
      </div>

      {/* Catálogo: filtro por tipo + buscador. Las herramientas ya
          no se repiten aquí (lote C): viven en /herramientas. */}
      <h2 className="mt-10 text-xl font-bold tracking-tight text-slate-50">{r.catalogTitle}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{r.catalogIntro}</p>
      <div className="fintech-card mt-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-slate-50">{r.toolsMovedTitle}</p>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-400">{r.toolsMovedDesc}</p>
        </div>
        <Link
          href="/herramientas"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
        >
          {r.toolsMovedCta}
        </Link>
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label={r.filterAria} className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={filter === "todas"}
            onClick={() => setFilter("todas")}
            className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
              filter === "todas"
                ? "border-blue-500 bg-blue-600 text-white"
                : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-blue-500/40"
            }`}
          >
            {r.filterAll}
          </button>
          {(["ruta", "producto", "ayuda"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={filter === kind}
              onClick={() => setFilter(kind)}
              className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
                filter === kind
                  ? "border-blue-500 bg-blue-600 text-white"
                  : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-blue-500/40"
              }`}
            >
              {kind === "ruta" ? r.filterRoutes : kind === "producto" ? r.filterStore : r.filterHelp}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor="recursos-buscar">
          {r.searchAria}
        </label>
        {/* Buscador compartido (2026-12-28): botón × de 44px para
            limpiar y Escape, como en el resto de paneles. */}
        <SearchInput
          id="recursos-buscar"
          value={query}
          onChange={setQuery}
          placeholder={r.searchPlaceholder}
          aria-label={r.searchAria}
          className="min-h-[44px] w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <p role="status" className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-5 text-sm leading-relaxed text-slate-400">
          {r.noResults}
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((card) => {
            const { title, desc } = cardText(card);
            const badge =
              card.comingSoon ? r.badgeSoon : card.kind === "producto" ? r.badgePaid : card.free ? r.badgeFree : "";
            const producto = card.kind === "producto" ? productoBySlug.get(card.id) : undefined;
            const price =
              producto && card.priceCents !== undefined
                ? fmtUsd(card.priceCents / 100, locale)
                : "";
            return (
              <article
                key={`${card.kind}-${card.id}`}
                aria-label={`${title}${badge ? ` — ${badge}` : ""}`}
                className="fintech-card flex flex-col p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{kindLabel[card.kind]}</p>
                  {badge && (
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                        card.comingSoon
                          ? "bg-amber-500/15 text-amber-300"
                          : card.kind === "producto"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-50">{title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{desc}</p>
                {card.kind === "producto" && price && (
                  <p className="mt-3 border-t border-white/10 pt-3 text-sm font-semibold text-slate-200">
                    {r.paidNote.replace("{price}", price)}
                  </p>
                )}
                {card.comingSoon && (
                  <p className="mt-3 border-t border-white/10 pt-3 text-sm leading-relaxed text-slate-400">
                    {t.roadmaps.cardComingSoonNote}
                  </p>
                )}
                <div className="mt-4">
                  {card.kind === "ayuda" && card.action === "asistente" ? (
                    <button
                      type="button"
                      onClick={openAsistente}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                    >
                      {r.caminoAskCta}
                    </button>
                  ) : card.href ? (
                    <Link
                      href={
                        card.kind === "herramienta" && !card.free
                          ? `/login?next=${encodeURIComponent(card.href)}`
                          : card.href
                      }
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                    >
                      {card.kind === "producto"
                        ? r.viewProduct
                        : card.kind === "ruta"
                          ? r.startRoute
                          : card.kind === "ayuda"
                            ? r.caminoCallCta
                            : card.free
                              ? r.openFree
                              : r.openCta}
                    </Link>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Calculadora de publicidad (100 % navegador, sin registro). */}
      <div id="calculadora-publicidad" className="fintech-card mt-10 scroll-mt-20 p-5 sm:p-6">
        <h2 className="text-xl font-bold tracking-tight text-slate-50">{r.calcTitle}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{r.calcIntro}</p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs text-slate-400">
              {r.calcPriceLabel}
              <input
                className={inputClass}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                placeholder="100"
              />
            </label>
          </div>
          <div>
            <label className="text-xs text-slate-400">
              {r.calcCostLabel}
              <input
                className={inputClass}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={costo}
                onChange={(e) => setCosto(e.target.value)}
                placeholder="40"
              />
            </label>
          </div>
          <div>
            <label className="text-xs text-slate-400">
              {r.calcBudgetLabel}
              <input
                className={inputClass}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={presupuesto}
                onChange={(e) => setPresupuesto(e.target.value)}
                placeholder="200"
              />
            </label>
          </div>
          <div>
            <label className="text-xs text-slate-400">
              {r.calcMsgCostLabel}
              <input
                className={inputClass}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={costoMensaje}
                onChange={(e) => setCostoMensaje(e.target.value)}
                placeholder="2"
              />
            </label>
          </div>
        </div>
        {!inputsFilled ? (
          <p className="mt-3 text-sm text-slate-400">{r.calcHint}</p>
        ) : !inputsFinite || !calcValid ? (
          <p role="alert" className="mt-3 text-sm text-amber-400">{r.calcInvalid}</p>
        ) : resultado ? (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-slate-100">
              {r.calcMarginLabel}:{" "}
              <strong className="tabular-nums text-emerald-400">{fmtUsd(resultado.margenPorVenta ?? 0, locale)}</strong>
            </p>
            <p className="text-sm text-slate-100">
              {r.calcMessagesLabel}:{" "}
              <strong className="tabular-nums text-slate-50">{(resultado.mensajesEstimados ?? 0).toLocaleString(locale)}</strong>
            </p>
            <p className="text-sm text-slate-100">
              {r.calcSalesLabel}:{" "}
              {resultado.ventasNecesarias === null ? (
                <strong className="text-amber-400">{r.calcNoMargin}</strong>
              ) : (
                <strong className="tabular-nums text-slate-50">{resultado.ventasNecesarias.toLocaleString(locale)}</strong>
              )}
            </p>
            <p className="text-sm text-slate-100">
              {r.calcProfitLabel}:{" "}
              <strong className={`tabular-nums ${(resultado.gananciaNetaEstimada ?? 0) >= 0 ? "text-emerald-400" : "text-amber-400"}`}>
                {fmtUsd(resultado.gananciaNetaEstimada ?? 0, locale)}
              </strong>
            </p>
            <p className="pt-1 text-xs font-medium leading-relaxed text-amber-400">{r.calcNote}</p>
          </div>
        ) : null}
      </div>

      {/* Cierre: agendar una llamada. */}
      <div className="mt-8 rounded-xl border border-blue-500/30 bg-blue-500/[0.07] px-4 py-6 sm:px-6">
        <h2 className="text-xl font-bold tracking-tight text-slate-50">{r.ctaTitle}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{r.ctaDesc}</p>
        <div className="mt-4">
          <Link
            href="/contacto"
            className="fintech-btn fintech-btn-primary px-5 py-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
          >
            {r.ctaButton}
          </Link>
        </div>
      </div>
    </section>
  );
}
