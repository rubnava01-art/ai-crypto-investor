"use client";

import dynamic from "next/dynamic";
import { useLanguage } from "../lib/i18n";

/** Asistente flotante con carga diferida (Fase 3 mejoras-v1, tarea 5):
 * el chat (820 líneas + capacidades) no viaja en el bundle inicial de
 * ninguna página: se descarga solo en el cliente, cuando el layout ya
 * está pintado, y el botón flotante aparece entonces. La vista dedicada
 * /asistente sigue importando AsistentePanel directamente desde
 * AsistenteChat (su propio chunk de ruta).
 *
 * F12 (2026-12-02): fallback de carga — antes el FAB simplemente no
 * existía hasta descargar el chunk y en conexión lenta no había señal
 * de que el asistente fuera a aparecer. Ahora un FAB estático
 * deshabilitado (mismo tamaño y posición que el real: h-16 w-16,
 * fixed bottom-20 right-4, sm:bottom-6 sm:right-6) con aria-busy. */
const AsistenteChat = dynamic(
  () => import("./AsistenteChat").then((m) => m.AsistenteChat),
  {
    ssr: false,
    loading: () => <AsistenteFabPlaceholder />,
  },
);

function AsistenteFabPlaceholder() {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      disabled
      aria-busy="true"
      aria-label={t.asistente.openAria}
      className="fixed bottom-24 right-4 z-50 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-emerald-700 text-white opacity-70 shadow-2xl ring-4 ring-zinc-900/60 sm:bottom-6 sm:right-6"
    >
      <svg width={30} height={30} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export function AsistenteChatLazy() {
  return <AsistenteChat />;
}
