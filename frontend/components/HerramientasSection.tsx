"use client";

// Sección pública «Herramientas» — TBT-Herramientas, FASE 2 (2026-11-24).
// Vive en la página pública /herramientas (hasta el 2026-12-15 también
// se montaba en la home; con la home breve de Rubén el catálogo quedó
// solo en Tools y la home enlaza aquí). Contenido 100 %
// estático: no lee el token ni dispara llamadas autenticadas.
// - Cada tarjeta: título real (t.nav / t.clases / t.crear / t.logo /
//   t.mockup / t.estudiarGestos / t.landing), qué hace (t.herramientas
//   <id>Desc), límite honesto (t.herramientas <id>Limit, línea ámbar,
//   patrón LandingAi) y badge «Incluido en {plan}» DERIVADO de
//   PLAN_FEATURE_KEYS (mismo cálculo acumulativo que PlanesCompare; la
//   fuente única no se toca). Sin precio por herramienta: el modelo es
//   suscripción mensual; el «kit» es el plan, no una suma de piezas.
// - CTA «Probar» → /login?next=<ruta> (la página de login redirige sola
//   a <ruta> si ya hay sesión); las 2 de acceso libre van a su ancla
//   directa con «Pruébala sin cuenta». CTA secundario «Ver en qué plan
//   va» → /#plan-<clave> (con / delante para que funcione también desde
//   la página /herramientas, donde el ancla no existe).
// - Filtro por 4 categorías (títulos de t.landing.cat*Title, los del
//   menú) + buscador que ignora acentos y mayúsculas (patrón ModuleNav);
//   sin resultados, role="status". Grid como LandingAi.
// - Cierre «una herramienta o todo el kit» con los 3 precios de t.planes
//   (sin duplicar) + CTA a /#planes, y bloque «pregunta gratis»: abrir
//   el Asistente flotante (evento growbusiness:open-asistente, que
//   escucha AsistenteChat) + «Escríbenos» → /contacto. Texto honesto:
//   conversación con el Asistente / mensaje, NUNCA llamada de 20 min
//   con una persona (no existe ese equipo).
// - Sin testimonios, clientes, métricas ni badges de popularidad.
//   Toda mención a Invertir conserva «Simulación — sin dinero real»
//   (en el límite de su tarjeta); ninguna tarjeta promete ganancias.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { matchesCatalogQuery } from "../lib/catalogSearch";
import { SERVICIO_CONTACTO_HREF, SERVICIOS_BANDA, type ContactoServicio } from "../lib/contacto";
import {
  HERRAMIENTAS,
  HERRAMIENTA_CATEGORIES,
  OPEN_ASISTENTE_EVENT,
  type HerramientaCategoria,
  type HerramientaDef,
  type HerramientaId,
} from "../lib/herramientas";
import { PLAN_CARD_IDS, PLAN_FEATURE_KEYS, PLAN_KEYS, planNameForKey } from "../lib/planes";
import { CLIENTES_REALES, OBJETIVOS, TOOL_META, type Objetivo } from "../lib/portfolioGrid";
import { SimSeal } from "./SimSeal";
import { SearchInput } from "./ui";

/** Plan mínimo que incluye una función (mismo cálculo que PlanesCompare:
 * cada nivel acumula el anterior). Índice 0 = Esencial, 1 = Crecimiento,
 * 2 = Negocio Total; -1 si la función no está en la matriz (en v1 no
 * ocurre: el corte de lanzamiento solo lista herramientas cubiertas). */
const includedByPlan: Set<string>[] = PLAN_FEATURE_KEYS.map((_, i) =>
  new Set(PLAN_FEATURE_KEYS.slice(0, i + 1).flat()),
);
function planIndexForFeature(featureKey: string): number {
  return includedByPlan.findIndex((included) => included.has(featureKey));
}

export function HerramientasSection({ headingLevel = "h2" }: { headingLevel?: "h1" | "h2" } = {}) {
  const { t } = useLanguage();
  const h = t.herramientas;
  const l = t.landing;
  const p = t.planes;
  const [category, setCategory] = useState<HerramientaCategoria | "todas">("todas");
  const [objetivo, setObjetivo] = useState<Objetivo | "todos">("todos");
  const [query, setQuery] = useState("");
  const [soloGratis, setSoloGratis] = useState(false);
  const urlSyncReady = useRef(false);
  // Filtros en URL (2026-12-23, patrón f.inc/Gemini): enlace
  // compartible ?cat=&obj=&q=&gratis=1; se lee al montar (sin
  // useSearchParams, build estático intacto) y se refleja con
  // replaceState, sin recargar ni ensuciar el historial.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const cat = sp.get("cat"); const obj = sp.get("obj");
    if (cat && (HERRAMIENTA_CATEGORIES as readonly string[]).includes(cat)) setCategory(cat as HerramientaCategoria);
    if (obj && (OBJETIVOS as readonly string[]).includes(obj)) setObjetivo(obj as Objetivo);
    const q0 = sp.get("q"); if (q0) setQuery(q0.slice(0, 80));
    if (sp.get("gratis") === "1") setSoloGratis(true);
    urlSyncReady.current = true;
  }, []);
  useEffect(() => {
    if (!urlSyncReady.current) return;
    const sp = new URLSearchParams();
    if (category !== "todas") sp.set("cat", category);
    if (objetivo !== "todos") sp.set("obj", objetivo);
    if (query.trim()) sp.set("q", query.trim());
    if (soloGratis) sp.set("gratis", "1");
    const qs = sp.toString();
    window.history.replaceState(null, "", qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  }, [category, objetivo, query, soloGratis]);

  // Títulos reales por herramienta (explícitos, sin acceso dinámico):
  // t.nav para los módulos, t.clases para las 6 de Clases, t.crear /
  // t.logo / t.mockup para Crear, t.estudiarGestos para las secciones
  // de Estudiar y t.landing.ai6Title para los precios en vivo.
  // Memoizados (2026-11-25, servicios-calc): antes se reconstruían
  // dos objetos de 33 entradas en CADA render (cada tecla del
  // buscador); ahora solo cambian con el diccionario.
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
      // Envíos: título propio de su sección i18n (no es un módulo del menú).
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
  // Qué hace + límite honesto por herramienta (explícitos, mismo patrón
  // que LandingAi: ai{N}Title/Desc/Limit). Memoizado igual que titles.
  const texts: Record<HerramientaId, { desc: string; limit: string }> = useMemo(
    () => ({
      invertir: { desc: h.invertirDesc, limit: h.invertirLimit },
      precios: { desc: h.preciosDesc, limit: h.preciosLimit },
      academia: { desc: h.academiaDesc, limit: h.academiaLimit },
      manuales: { desc: h.manualesDesc, limit: h.manualesLimit },
      juego: { desc: h.juegoDesc, limit: h.juegoLimit },
      videos: { desc: h.videosDesc, limit: h.videosLimit },
      calculadora: { desc: h.calculadoraDesc, limit: h.calculadoraLimit },
      conversor: { desc: h.conversorDesc, limit: h.conversorLimit },
      grafica: { desc: h.graficaDesc, limit: h.graficaLimit },
      indicadores: { desc: h.indicadoresDesc, limit: h.indicadoresLimit },
      bitcoin: { desc: h.bitcoinDesc, limit: h.bitcoinLimit },
      rentabilidad: { desc: h.rentabilidadDesc, limit: h.rentabilidadLimit },
      copies: { desc: h.copiesDesc, limit: h.copiesLimit },
      logo: { desc: h.logoDesc, limit: h.logoLimit },
      mockup: { desc: h.mockupDesc, limit: h.mockupLimit },
      tendencias: { desc: h.tendenciasDesc, limit: h.tendenciasLimit },
      crm: { desc: h.crmDesc, limit: h.crmLimit },
      facturas: { desc: h.facturasDesc, limit: h.facturasLimit },
      inventario: { desc: h.inventarioDesc, limit: h.inventarioLimit },
      correos: { desc: h.correosDesc, limit: h.correosLimit },
      referidos: { desc: h.referidosDesc, limit: h.referidosLimit },
      talento: { desc: h.talentoDesc, limit: h.talentoLimit },
      riesgos: { desc: h.riesgosDesc, limit: h.riesgosLimit },
      planillas: { desc: h.planillasDesc, limit: h.planillasLimit },
      analisis: { desc: h.analisisDesc, limit: h.analisisLimit },
      espacio: { desc: h.espacioDesc, limit: h.espacioLimit },
      envios: { desc: h.enviosDesc, limit: h.enviosLimit },
      precioVenta: { desc: h.precioVentaDesc, limit: h.precioVentaLimit },
      whatsapp: { desc: h.whatsappDesc, limit: h.whatsappLimit },
      contadorRedes: { desc: h.contadorRedesDesc, limit: h.contadorRedesLimit },
      puntoEquilibrio: { desc: h.puntoEquilibrioDesc, limit: h.puntoEquilibrioLimit },
      descuento: { desc: h.descuentoDesc, limit: h.descuentoLimit },
      asesorPodcast: { desc: h.asesorPodcastDesc, limit: h.asesorPodcastLimit },
      mapaCalor: { desc: h.mapaCalorDesc, limit: h.mapaCalorLimit },
      empresaUsa: { desc: h.empresaUsaDesc, limit: h.empresaUsaLimit },
      calculadoraLlc: { desc: h.calculadoraLlcDesc, limit: h.calculadoraLlcLimit },
      grantsUsa: { desc: h.grantsUsaDesc, limit: h.grantsUsaLimit },
      verificadorGrants: { desc: h.verificadorGrantsDesc, limit: h.verificadorGrantsLimit },
      asesoriaDeudas: { desc: h.asesoriaDeudasDesc, limit: h.asesoriaDeudasLimit },
      generadorIdeas: { desc: h.generadorIdeasDesc, limit: h.generadorIdeasLimit },
      estrategiaCamisetas: { desc: h.estrategiaCamisetasDesc, limit: h.estrategiaCamisetasLimit },
      llamadasResenas: { desc: h.llamadasResenasDesc, limit: h.llamadasResenasLimit },
      dropshippingIa: { desc: h.dropshippingIaDesc, limit: h.dropshippingIaLimit },
    }),
    [h],
  );
  const categoryTitle: Record<HerramientaCategoria, string> = useMemo(
    () => ({
      invierte: l.catSimTitle,
      aprende: l.catAcademyTitle,
      crea: l.catContentTitle,
      gestiona: l.catManageTitle,
    }),
    [l],
  );

  const objetivoTitle: Record<Objetivo, string> = useMemo(
    () => ({ abrir: h.objAbrir, fondos: h.objFondos, deudas: h.objDeudas, vender: h.objVender, gestionar: h.objGestionar }),
    [h],
  );

  // 43 herramientas: el filtrado es trivial, sin memoizar.
  const q = query.trim();
  const filtered = useMemo(() => {
    return HERRAMIENTAS.filter((tool) => {
      if (category !== "todas" && tool.categoria !== category) return false;
      if (objetivo !== "todos" && TOOL_META[tool.id].objetivo !== objetivo) return false;
      if (soloGratis && !(tool.free && tool.href.startsWith("/herramientas/"))) return false;
      if (!q) return true;
      const haystack = `${titles[tool.id]} ${texts[tool.id].desc} ${texts[tool.id].limit} ${categoryTitle[tool.categoria]} ${objetivoTitle[TOOL_META[tool.id].objetivo]} ${tool.href}`;
      return matchesCatalogQuery(haystack, q);
    });
  }, [q, category, objetivo, soloGratis, titles, texts, categoryTitle, objetivoTitle]);

  const hasActiveFilters = category !== "todas" || objetivo !== "todos" || soloGratis || q.length > 0;
  const clearFilters = () => { setCategory("todas"); setObjetivo("todos"); setSoloGratis(false); setQuery(""); };

  const openAsistente = () => {
    window.dispatchEvent(new CustomEvent(OPEN_ASISTENTE_EVENT));
  };

  const Heading = headingLevel;
  const kitPlans = useMemo(
    () => [
      { name: p.nameEsencial, price: p.priceEsencial },
      { name: p.nameCrecimiento, price: p.priceCrecimiento },
      { name: p.nameTotal, price: p.priceTotal },
    ],
    [p],
  );
  // Textos de la banda de Servicios por servicio (títulos/descs de
  // t.herramientas; los href viven en lib/contacto.ts, fuente única).
  const serviciosText: Record<ContactoServicio, { title: string; desc: string }> = useMemo(
    () => ({
      camisetas: { title: h.servicioCamisetasTitle, desc: h.servicioCamisetasDesc },
      publicitario: { title: h.servicioPublicidadTitle, desc: h.servicioPublicidadDesc },
      marketing: { title: h.servicioMarketingTitle, desc: h.servicioMarketingDesc },
      otro: { title: "", desc: "" },
    }),
    [h],
  );

  return (
    <section id="herramientas" aria-label={h.sectionAria} className="scroll-mt-20 border-t border-slate-800/80 py-14 sm:py-20">
      <div className="premium-page-head" data-canva-slot="herramientas-banner">
        <div className="fintech-section-head"><Heading className="premium-h1">{h.title}</Heading></div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">{h.intro}</p>
      </div>

      {/* Filtro por categoría + buscador. */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label={h.filterAria} className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={category === "todas"}
            onClick={() => setCategory("todas")}
            className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
              category === "todas"
                ? "border-blue-500 bg-blue-600 text-white"
                : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-blue-500/40"
            }`}
          >
            {h.filterAll}
          </button>
          {HERRAMIENTA_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
              className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
                category === cat
                  ? "border-blue-500 bg-blue-600 text-white"
                  : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-blue-500/40"
              }`}
            >
              {categoryTitle[cat]}
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={soloGratis} onClick={() => setSoloGratis((v) => !v)}
          className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${soloGratis ? "border-emerald-400 bg-emerald-400 text-slate-900" : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-emerald-400/40"}`}>
          {h.quickFree}
        </button>
        <div role="group" aria-label={h.objFilterAria} className="flex flex-wrap gap-2">
          {OBJETIVOS.map((obj) => (
            <button key={obj} type="button" aria-pressed={objetivo === obj}
              onClick={() => setObjetivo(objetivo === obj ? "todos" : obj)}
              className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 ${objetivo === obj ? "border-amber-400 bg-amber-400 text-slate-900" : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-amber-400/40"}`}>
              {objetivoTitle[obj]}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor="herramientas-buscar">
          {h.searchAria}
        </label>
        {/* Buscador compartido (2026-12-28): botón × de 44px para
            limpiar y Escape, como en el resto de paneles. */}
        <SearchInput
          id="herramientas-buscar"
          value={query}
          onChange={setQuery}
          placeholder={h.searchPlaceholder}
          aria-label={h.searchAria}
          className="min-h-[44px] w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 sm:w-64"
        />
      </div>

      {/* Conteo en vivo + limpiar filtros (2026-12-30, #147): en el
          iPhone se ve cuántas quedan sin contar tarjetas, y se vuelve
          al catálogo completo en un toque (también sin resultados). */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <p role="status" aria-live="polite" className="text-sm font-semibold text-slate-300">
          {h.resultsCount.replace("{n}", String(filtered.length)).replace("{total}", String(HERRAMIENTAS.length))}
        </p>
        {hasActiveFilters && (
          <button type="button" onClick={clearFilters}
            className="inline-flex min-h-[44px] items-center rounded-full border border-amber-400/50 px-4 py-2 text-sm font-semibold text-amber-300 hover:border-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60">
            {h.clearFilters}
          </button>
        )}
      </div>

      {/* Grid de tarjetas (patrón LandingAi). */}
      {filtered.length === 0 ? (
        <div role="status" className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-5 text-sm leading-relaxed text-slate-400">
          <p>{h.noResults}</p>
          <button type="button" onClick={clearFilters}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-full border border-amber-400/50 px-4 py-2 text-sm font-semibold text-amber-300 hover:border-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60">
            {h.clearFilters}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {filtered.map((tool: HerramientaDef) => {
            // featureKey null = acceso libre sin plan asignado todavía
            // (solo Envíos, prototipo 2026-11-25): badge «Acceso libre»,
            // sin enlace «Ver en qué plan va». NO se inventa un plan.
            const planIdx =
              tool.featureKey === null ? -1 : planIndexForFeature(tool.featureKey);
            // H-06 (QA TBT-Herramientas): sin plan en la matriz NO se
            // asume Esencial — en desarrollo se falla alto y en
            // producción la tarjeta no se renderiza. El test impide el
            // caso en v1; esto es defensa en profundidad. (featureKey
            // null es el caso previsto y NO llega aquí.)
            if (planIdx < 0 && tool.featureKey !== null) {
              if (process.env.NODE_ENV !== "production") {
                throw new Error(`Herramienta sin plan en PLAN_FEATURE_KEYS: ${tool.id}`);
              }
              return null;
            }
            const planName = planIdx >= 0 ? planNameForKey(t, PLAN_KEYS[planIdx]) : "";
            const badge = planIdx >= 0 ? h.includedIn.replace("{plan}", planName) : h.freeBadge;
            // "Sin cuenta" solo si la herramienta tiene página pública
            // propia (2026-12-17): bitcoin es free pero vive tras
            // ModuleShell en /estudiar — prometer "sin cuenta" y
            // aterrizar en login era una trampa para el tráfico de
            // Instagram. Sin página pública, el CTA entra por login
            // con next de vuelta a la herramienta.
            const publicNoAccount = Boolean(tool.free) && tool.href.startsWith("/herramientas/");
            const tryHref = publicNoAccount ? tool.href : `/login?next=${encodeURIComponent(tool.href)}`;
            const tryLabel = publicNoAccount ? h.tryFree : h.tryCta;
            return (
              <article
                key={tool.id}
                aria-label={`${titles[tool.id]} — ${badge}`}
                className="premium-card premium-card-hover flex flex-col p-3.5 sm:p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  {/* Estética 2026-12-03 (S14): sin ícono de categoría —
                      la categoría es texto (eyebrow), como la banda de
                      Servicios. La tarjeta ya no es "ícono + título". */}
                  <p className="min-h-[2rem] text-xs font-semibold uppercase leading-snug tracking-wide text-slate-400">{categoryTitle[tool.categoria]}</p>
                  {badge && (
                    <span className="premium-badge-gold shrink-0 px-3">
                      {badge}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-50">{titles[tool.id]}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden">{texts[tool.id].desc}</p>
                <p className="mt-2 text-xs font-semibold text-slate-400">{objetivoTitle[TOOL_META[tool.id].objetivo]} · {h.minutosLabel.replace("{n}", String(TOOL_META[tool.id].minutos))}</p>
                {tool.categoria === "invierte" && (
                  <div className="mt-3">
                    <SimSeal />
                  </div>
                )}
                {/* Lote C (2026-12-16): el límite honesto va en un
                    acordeón «Ver límite» — sigue a un toque, pero la
                    tarjeta se escanea sin 4 líneas de texto. */}
                <details className="mt-3 border-t border-white/10 pt-2">
                  <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-amber-300/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60">
                    {h.limitToggle}
                  </summary>
                  <p className="pb-1 text-sm leading-relaxed text-amber-300/90">{texts[tool.id].limit}</p>
                </details>
                <div className="mt-4 flex flex-col gap-2">
                  <Link
                    href={tryHref}
                    className="fintech-btn fintech-btn-primary w-full px-5 py-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                  >
                    {tryLabel}
                  </Link>
                  {planIdx >= 0 && (
                    <a
                      href={`/#${PLAN_CARD_IDS[planIdx]}`}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-3 py-2.5 text-sm font-semibold text-blue-400 transition-colors hover:text-blue-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                    >
                      {h.seePlan}
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Banda de servicios (2026-11-25, plan servicios-calc D-3/D-4):
          bloque ESTÁTICO entre el grid y el cierre «kit», fuera del
          array HERRAMIENTAS (los servicios no tienen featureKey: en
          HERRAMIENTAS romperían el guard H-06 y el test de corte).
          No la afectan el filtro ni el buscador (solo recorren
          HERRAMIENTAS) y sigue visible aunque el filtro no dé
          resultados. Cáscara pública (slate + blur, patrón LandingAi),
          sin icono de categoría, sin badge de plan y sin línea ámbar
          de límite: un solo CTA por servicio, «Pide tu cotización»
          → /contacto?servicio=<servicio> (preselección del formulario,
          lib/contacto.ts SERVICIO_CONTACTO_HREF). Sin precios, sin
          clientes, sin testimonios, sin cifras. BLOQUEADOR P0 (plan D-3): /contacto hoy no tiene
          formulario ni datos de contacto — la banda se construye pero
          NO se publica hasta resolverlo. */}
      {/* Muro de confianza honesto (2026-12-23): clientes reales de
          diseño, solo nombres; sin testimonios ni cifras inventadas. */}
      <section aria-label={h.muroTitle} className="mt-10">
        <div className="fintech-section-head"><h3 className="fintech-h2">{h.muroTitle}</h3></div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{h.muroDesc}</p>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {CLIENTES_REALES.map((nombre) => (
            <p key={nombre} className="premium-card flex min-h-[72px] items-center justify-center p-4 text-center text-base font-bold text-slate-50">{nombre}</p>
          ))}
        </div>
      </section>

      <section aria-label={h.serviciosTitle} className="mt-8">
        <div className="fintech-section-head"><h3 className="fintech-h2">{h.serviciosTitle}</h3></div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{h.serviciosIntro}</p>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICIOS_BANDA.map((servicio) => {
            const { title, desc } = serviciosText[servicio];
            return (
              <article
                key={servicio}
                className="premium-card premium-card-hover flex flex-col p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{h.serviciosEyebrow}</p>
                <h3 className="mt-3 text-lg font-bold text-slate-50">{title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{desc}</p>
                <div className="mt-4">
                  <Link
                    href={SERVICIO_CONTACTO_HREF[servicio]}
                    className="fintech-btn fintech-btn-primary w-full px-5 py-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                  >
                    {h.serviciosQuoteCta}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Cierre «una herramienta o todo el kit» (precios de t.planes). */}
      <div className="mt-8 rounded-xl border border-blue-500/30 bg-blue-500/[0.07] px-4 py-6 sm:px-6">
        <h3 className="text-xl font-bold tracking-tight text-slate-50">{h.kitTitle}</h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{h.kitDesc}</p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {kitPlans.map((plan) => (
            <p key={plan.name} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-sm font-semibold text-slate-200">{plan.name}</span>
              <span className="text-2xl font-extrabold tabular-nums tracking-tight text-slate-50">{plan.price}</span>
              <span className="text-sm text-slate-400">{p.perMonth}</span>
            </p>
          ))}
        </div>
        <div className="mt-4">
          <Link
            href="/#planes"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
          >
            {h.kitCta}
          </Link>
        </div>
      </div>

      {/* Bloque «pregunta gratis»: Asistente flotante + /contacto. */}
      <div className="fintech-card mt-6 p-5 sm:p-6">
        <h3 className="text-lg font-bold text-slate-50">{h.askTitle}</h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{h.askDesc}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={openAsistente}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            {h.askChatCta}
          </button>
          <Link
            href="/contacto"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-5 py-3 text-sm font-bold text-zinc-100 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
          >
            {h.askWriteCta}
          </Link>
        </div>
      </div>
    </section>
  );
}
