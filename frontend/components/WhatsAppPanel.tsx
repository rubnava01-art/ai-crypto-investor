"use client";

// Herramienta pública /herramientas/whatsapp (2026-12-11): enlace
// wa.me con mensaje prellenado. 100 % navegador: el número no se
// guarda ni se envía a ningún servidor; el enlace solo abre WhatsApp.
import { useMemo, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { UpsellRegistro } from "./UpsellRegistro";
import { enlaceWhatsApp } from "../lib/herramientasNuevas";
import { AvisoError, CajaResultado, inputClass } from "./herramientasUi";

export function WhatsAppPanel() {
  const { t } = useLanguage();
  const h = t.herramientas;
  const [telefono, setTelefono] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [copiado, setCopiado] = useState(false);

  const resultado = useMemo(
    () => (telefono.trim() !== "" ? enlaceWhatsApp(telefono, mensaje) : null),
    [telefono, mensaje],
  );

  const copiar = async (texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <div className="grid gap-4">
        <div>
          <label htmlFor="wa-telefono" className="text-xs text-slate-400">
            {h.whatsappTelefono}
          </label>
          <input
            id="wa-telefono"
            data-no-swipe
            className={inputClass}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="+1 954 732 0000"
            aria-describedby="wa-telefono-ayuda"
          />
          <p id="wa-telefono-ayuda" className="mt-1.5 text-xs text-slate-500">
            {h.whatsappTelefonoAyuda}
          </p>
        </div>
        <div>
          <label htmlFor="wa-mensaje" className="text-xs text-slate-400">
            {h.whatsappMensaje}
          </label>
          <textarea
            id="wa-mensaje"
            data-no-swipe
            className={`${inputClass} min-h-[72px] resize-y`}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            placeholder={h.whatsappMensajeAyuda}
            rows={2}
          />
        </div>
      </div>

      {resultado && !resultado.ok ? <AvisoError texto={h.whatsappErrTelefono} /> : null}

      {resultado?.ok ? (
        <CajaResultado titulo={h.whatsappEnlace}>
          <p className="break-all rounded-lg border border-slate-700 bg-fintech-header px-3.5 py-2.5 text-sm text-emerald-300">
            {resultado.valor}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copiar(resultado.valor)}
              className="min-h-[44px] rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              {copiado ? h.nuevaCopiado : h.nuevaCopiar}
            </button>
            <a
              href={resultado.valor}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-100 hover:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              {h.whatsappAbrir}
            </a>
          </div>
        </CajaResultado>
      ) : null}

      <UpsellRegistro toolId="whatsapp" ready={Boolean(resultado?.ok)} nextPath="/herramientas/whatsapp" />
      <p className="mt-4 text-xs text-slate-500">{h.nuevaNotaNavegador}</p>
    </div>
  );
}
