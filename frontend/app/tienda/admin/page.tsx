"use client";

import { TiendaPanel } from "../../../components/TiendaPanel";
import { ModuleShell } from "../../../components/ModuleShell";
import { useLanguage } from "../../../lib/i18n";

/** Gestión de la Tienda (2026-12-03): ModuleShell (redirige a /login
 * sin sesión) + TiendaPanel. El escaparate público vive en /tienda;
 * desde ahí el admin llega aquí con «Gestionar tienda». Prueba ve la
 * lista PÚBLICA (solo activos) en solo lectura — la lista admin es
 * require_admin y el panel la evita para no-admin; el backend es el
 * que niega las mutaciones. */
export default function TiendaAdminPage() {
  const { t } = useLanguage();
  return (
    <ModuleShell moduleTitle={t.tienda.panelTitle} subtitle={t.tienda.panelSubtitle}>
      <TiendaPanel />
    </ModuleShell>
  );
}
