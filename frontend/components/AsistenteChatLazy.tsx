"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { usePathname } from "next/navigation";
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
 * (mismo tamaño y posición que el real: h-14 w-14 sm:h-16 sm:w-16,
 * fixed bottom-24 right-4, sm:bottom-6 sm:right-6) con aria-busy.
 *
 * Idle (2026-12-22): el chunk del chat ya no se descarga al montar el
 * layout; se monta en requestIdleCallback (timeout 2 s) o, sin
 * requestIdleCallback (Safari antiguo), con setTimeout de 2 s. El FAB
 * placeholder se ve desde el primer pintado y es pulsable: un clic, o
 * el evento de apertura de Herramientas/Recursos, fuerzan la carga al
 * instante y abren el panel en cuanto el chat real monta, sin perder
 * la intención de apertura. En /login y /asistente no se muestra
 * placeholder ni se descarga el chunk (el chat real tampoco se monta
 * ahí); al salir de esas rutas la carga diferida sigue su curso. */

// Mismo nombre que OPEN_ASISTENTE_EVENT en lib/herramientas.ts. Se
// repite el literal a propósito: importar ese módulo (catálogo de
// herramientas) metería su peso en el bundle inicial de todas las
// páginas vía el layout raíz. Si el nombre cambia allí, cambiar aquí.
const OPEN_ASISTENTE_EVENT = "growbusiness:open-asistente";

function AsistenteFabPlaceholder({ onOpen }: { onOpen: () => void }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={onOpen}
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
  const pathname = usePathname();
  const sinChat = pathname === "/login" || pathname === "/asistente";
  const [listo, setListo] = useState(false);
  const [intento, setIntento] = useState(0);
  const [Chat, setChat] = useState<ComponentType | null>(null);
  const cargandoRef = useRef(false);
  // El chat real ya montó y escucha el evento de apertura por sí mismo.
  const montadoRef = useRef(false);
  const abrirPendienteRef = useRef(false);

  const pedirApertura = () => {
    if (montadoRef.current) return;
    // En /login y /asistente el chat no existe: no guardar una
    // apertura pendiente que saltaría al cambiar de ruta.
    const ruta = window.location.pathname;
    if (ruta === "/login" || ruta === "/asistente") return;
    abrirPendienteRef.current = true;
    setListo(true);
    // Si una descarga anterior falló, este clic la reintenta.
    if (!cargandoRef.current) setIntento((n) => n + 1);
  };

  // Montaje diferido: idle del navegador, con techo de 2 s.
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setListo(true), { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setListo(true), 2000);
    return () => window.clearTimeout(id);
  }, []);

  // Apertura pedida desde Herramientas/Recursos antes de que el chat
  // real exista: se guarda la intención y se fuerza la carga. Cuando
  // el chat ya montó, su propio listener atiende el evento.
  useEffect(() => {
    const onOpen = () => pedirApertura();
    window.addEventListener(OPEN_ASISTENTE_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ASISTENTE_EVENT, onOpen);
    // pedirApertura solo toca refs y setters estables.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!listo || sinChat || Chat || cargandoRef.current) return;
    cargandoRef.current = true;
    import("./AsistenteChat")
      .then((m) => {
        setChat(() => m.AsistenteChat);
        // Margen para que el chat real monte y registre su listener;
        // entonces se le entrega la apertura pendiente, si la hubo.
        window.setTimeout(() => {
          montadoRef.current = true;
          if (abrirPendienteRef.current) {
            abrirPendienteRef.current = false;
            window.dispatchEvent(new CustomEvent(OPEN_ASISTENTE_EVENT));
          }
        }, 150);
      })
      .catch(() => {
        // Sin chunk no hay chat: queda el placeholder y el próximo
        // clic (o evento de apertura) reintenta la descarga.
        cargandoRef.current = false;
      });
  }, [listo, sinChat, Chat, intento]);

  if (sinChat) return null;
  if (Chat) return <Chat />;
  return <AsistenteFabPlaceholder onOpen={pedirApertura} />;
}
