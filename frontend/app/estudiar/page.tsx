"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ManualesPanel } from "../../components/ManualesPanel";
import { PortafolioPanel } from "../../components/PortafolioPanel";
import { EstudiarTabs, type EstudiarSection } from "../../components/EstudiarTabs";
import { EstudiarDestacados } from "../../components/EstudiarDestacados";
import { ESTUDIAR_SECTION_IDS, resolverAnclaEstudiar } from "../../lib/estudiarSecciones";
import { ModuleShell } from "../../components/ModuleShell";
import { PanelLoading } from "../../components/ui";
import { useLanguage } from "../../lib/i18n";
import { usePrefersReducedMotion, useSwipeNav } from "../../lib/useSwipeNav";

// Carga diferida (optimización 2026-11-06): solo la primera sección
// (Manuales) va en el chunk inicial; las otras 5 se descargan al
// renderizar. Los <section id="..."> se quedan en el DOM desde el
// primer render para que el IntersectionObserver del montaje y el
// swipe los encuentren igual que antes.
const JuegoPanel = dynamic(
  () => import("../../components/JuegoPanel").then((m) => m.JuegoPanel),
  { ssr: false, loading: PanelLoading },
);
const VideosPanel = dynamic(
  () => import("../../components/VideosPanel").then((m) => m.VideosPanel),
  { ssr: false, loading: PanelLoading },
);
const AcademyPanel = dynamic(
  () => import("../../components/AcademyPanel").then((m) => m.AcademyPanel),
  { ssr: false, loading: PanelLoading },
);
const ClasesPanel = dynamic(
  () => import("../../components/ClasesPanel").then((m) => m.ClasesPanel),
  { ssr: false, loading: PanelLoading },
);
// Diplomado de IA (2026-12-14): sección propia en el menú de Estudiar,
// entre Academia y Clases; carga diferida como el resto.
const DiplomadoPanel = dynamic(
  () => import("../../components/DiplomadoPanel").then((m) => m.DiplomadoPanel),
  { ssr: false, loading: PanelLoading },
);
const RutasPanel = dynamic(
  () => import("../../components/RutasPanel").then((m) => m.RutasPanel),
  { ssr: false, loading: PanelLoading },
);

/** Estudiar con gestos (2026-11-05): las 7 secciones siguen apiladas
 * verticalmente y todo el contenido sigue visible con scroll — el swipe
 * es solo un atajo. La barra sticky + las flechas ‹ › son la
 * alternativa visible y de teclado; la sección activa se sigue con
 * IntersectionObserver (fallback: la primera sección). */

const SECTION_IDS = ESTUDIAR_SECTION_IDS;

export default function EstudiarPage() {
  const { t } = useLanguage();
  const g = t.estudiarGestos;
  const reducedMotion = usePrefersReducedMotion();
  const sections: EstudiarSection[] = [
    { id: "estudiar-manuales", label: g.tabManuales },
    { id: "estudiar-juego", label: g.tabJuego },
    { id: "estudiar-videos", label: g.tabVideos },
    { id: "estudiar-academia", label: g.tabAcademia },
    { id: "estudiar-diplomado", label: g.tabDiplomado },
    { id: "estudiar-clases", label: g.tabClases },
    { id: "estudiar-rutas", label: g.tabRutas },
  ];
  const [activeId, setActiveId] = useState<string>(sections[0].id);

  const scrollToSection = useCallback(
    (id: string) => {
      document.getElementById(id)?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
      setActiveId(id);
    },
    [reducedMotion]
  );

  useEffect(() => {
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (els.length === 0 || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        }
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // R-01 (QA re-validación TBT-Herramientas): el ancla llega en la
  // URL, pero los paneles son dynamic(ssr: false) y el elemento no
  // existe cuando el router intenta desplazar. Reintentar hasta
  // ~5 s. Desde 2026-12-20 atiende también las anclas de sección
  // #estudiar-* (p. ej. #estudiar-diplomado desde el catálogo): antes
  // solo #herramienta-* desplazaba y el Diplomado no se encontraba.
  useEffect(() => {
    let hash = "";
    try {
      hash = window.location.hash;
    } catch {
      return;
    }
    const destino = resolverAnclaEstudiar(hash);
    if (!destino) return;
    let tries = 0;
    const timer = setInterval(() => {
      const el = document.getElementById(destino.elementoId);
      if (el) {
        el.scrollIntoView();
        setActiveId(destino.seccionId);
        clearInterval(timer);
        return;
      }
      tries += 1;
      if (tries >= 50) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, []);

  const activeIndex = Math.max(0, sections.findIndex((s) => s.id === activeId));

  const goNextSection = useCallback(() => {
    const next = sections[activeIndex + 1];
    if (next) scrollToSection(next.id);
  }, [activeIndex, sections, scrollToSection]);

  const goPrevSection = useCallback(() => {
    const prev = sections[activeIndex - 1];
    if (prev) scrollToSection(prev.id);
  }, [activeIndex, sections, scrollToSection]);

  const swipeHandlers = useSwipeNav({ onSwipeLeft: goNextSection, onSwipeRight: goPrevSection });

  return (
    <ModuleShell moduleTitle={t.academy.pageTitle} subtitle={t.academy.pageSubtitle}>
      <div data-estudiar {...swipeHandlers} className="space-y-4">
        {/* Accesos directos (2026-12-20): Diplomado completo, Mapa de
          calor y catálogo de herramientas sin bajar pantallas. */}
        <EstudiarDestacados />
        {/* Portafolio (2026-12-09): escaparate del trabajo publicado,
          arriba del todo — es lo primero que se ve en Estudiar. */}
        <PortafolioPanel />
        <EstudiarTabs
          sections={sections}
          activeId={activeId}
          onSelect={scrollToSection}
          onPrev={goPrevSection}
          onNext={goNextSection}
        />
        <section id="estudiar-manuales" className="scroll-mt-20">
          <ManualesPanel />
        </section>
        <section id="estudiar-juego" className="scroll-mt-20">
          <JuegoPanel />
        </section>
        <section id="estudiar-videos" className="scroll-mt-20">
          <VideosPanel />
        </section>
        <section id="estudiar-academia" className="scroll-mt-20">
          <AcademyPanel />
        </section>
        <section id="estudiar-diplomado" className="scroll-mt-20">
          <DiplomadoPanel />
        </section>
        <section id="estudiar-clases" className="scroll-mt-20">
          <ClasesPanel />
        </section>
        <section id="estudiar-rutas" className="scroll-mt-20">
          <RutasPanel />
        </section>
      </div>
    </ModuleShell>
  );
}
