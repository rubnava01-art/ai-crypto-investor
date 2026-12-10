"use client";

import { AsesoriaImagenPanel } from "../../components/AsesoriaImagenPanel";
import { ModuleShell } from "../../components/ModuleShell";
import { useLanguage } from "../../lib/i18n";

// Asesoría de Imagen (2026-12-10): colorimetría personal estilo
// coreano. Guía por reglas con las 12 estaciones: foto solo en el
// navegador, 4 variables, draping por comparación y reporte
// imprimible. Sin escaneo por IA ni probador virtual (no hay modelo ni
// backend de visión para esto, y no se finge).
export default function AsesoriaImagenPage() {
  const { t } = useLanguage();
  return (
    <ModuleShell moduleTitle={t.asesoriaImagen.pageTitle} subtitle={t.asesoriaImagen.pageSubtitle}>
      <AsesoriaImagenPanel />
    </ModuleShell>
  );
}
