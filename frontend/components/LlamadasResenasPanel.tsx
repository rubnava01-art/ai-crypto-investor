"use client";

// Llamadas y reseñas (2026-12-30): kit MANUAL. Sin Twilio ni Square
// conectados: los textos se copian o se abren en el SMS/WhatsApp del
// propio teléfono y el usuario envía. Nada se cobra en esta página.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import {
  calcularLlamadas, mensajesResenas, revisarEnlaceResena,
  enlaceWhatsApp, enlaceSms,
} from "../lib/llamadasResenas";
import { inputClass } from "./herramientasUi";

const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const card = "rounded-2xl border border-slate-800 bg-[#0d1424] p-5";
const goldBtn =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-[#d4af37] px-5 py-2.5 text-sm font-bold text-black hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]/60";
const ghostBtn =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-slate-600 px-4 py-2.5 text-sm font-medium text-slate-100 hover:border-[#d4af37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]/60";

export function LlamadasResenasPanel() {
  const { t, lang } = useLanguage();
  const e = t.llamadasResenas;
  const [negocio, setNegocio] = useState("");
  const [cliente, setCliente] = useState("");
  const [servicio, setServicio] = useState("");
  const [telefono, setTelefono] = useState("");
  const [enlace, setEnlace] = useState("");
  const [copiado, setCopiado] = useState("");
  const [perdidas, setPerdidas] = useState(10);
  const [respuesta, setRespuesta] = useState(30);
  const [cierre, setCierre] = useState(30);
  const [ticket, setTicket] = useState(150);
  const [costo, setCosto] = useState(197);

  const mensajes = useMemo(
    () => mensajesResenas(lang, { negocio, cliente, servicio, enlaceResena: enlace }),
    [lang, negocio, cliente, servicio, enlace],
  );
  const estadoEnlace = revisarEnlaceResena(enlace);
  const r = useMemo(
    () => calcularLlamadas({
      llamadasPerdidasSemana: perdidas, respuestaPct: respuesta,
      cierrePct: cierre, ticketPromedio: ticket, costoMensualComparar: costo,
    }),
    [perdidas, respuesta, cierre, ticket, costo],
  );

  const copiar = async (id: string, texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(id);
    } catch {
      setCopiado("");
    }
  };

  const texto = (
    label: string, valor: string, set: (s: string) => void, ph: string, type = "text",
  ) => (
    <label className="text-sm text-slate-200">{label}
      <input type={type} value={valor} placeholder={ph}
        onChange={(ev) => set(ev.target.value)} className={`${inputClass} mt-1 w-full`} />
    </label>
  );
  const numero = (
    label: string, valor: number, set: (n: number) => void, max = 100000,
  ) => (
    <label className="text-sm text-slate-200">{label}
      <input type="number" min={0} max={max} step="any" value={valor}
        onChange={(ev) => set(Math.max(0, Number(ev.target.value) || 0))}
        className={`${inputClass} mt-1 w-full`} />
    </label>
  );

  const bloqueMensaje = (id: string, titulo: string, cuerpo: string) => {
    const wa = enlaceWhatsApp(telefono, cuerpo);
    const sms = enlaceSms(telefono, cuerpo);
    return (
      <article key={id} className="rounded-xl border border-slate-800 bg-[#070b14] p-4">
        <h3 className="font-semibold text-slate-50">{titulo}</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{cuerpo}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => copiar(id, cuerpo)} className={ghostBtn}>
            {copiado === id ? e.copiado : e.copiar}
          </button>
          {wa ? <a href={wa} target="_blank" rel="noreferrer" className={ghostBtn}>{e.abrirWhatsapp}</a> : null}
          {sms ? <a href={sms} className={ghostBtn}>{e.abrirSms}</a> : null}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#d4af37]/50 bg-[#0d1424] p-5">
        <h2 className="text-lg font-semibold text-slate-50">{e.honestoTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{e.honestoDesc}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold text-slate-50">{e.formTitle}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {texto(e.negocioLabel, negocio, setNegocio, e.negocioPh)}
          {texto(e.clienteLabel, cliente, setCliente, e.clientePh)}
          {texto(e.servicioLabel, servicio, setServicio, e.servicioPh)}
          {texto(e.telefonoLabel, telefono, setTelefono, e.telefonoPh, "tel")}
          <div className="sm:col-span-2">
            {texto(e.enlaceLabel, enlace, setEnlace, e.enlacePh, "url")}
            {estadoEnlace !== "vacio" ? (
              <p aria-live="polite" className="mt-1 text-sm text-slate-300">
                {estadoEnlace === "google" ? e.enlaceGoogle : estadoEnlace === "otro" ? e.enlaceOtro : e.enlaceInvalido}
              </p>
            ) : null}
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-400">{e.telefonoNota}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold text-slate-50">{e.mensajesTitle}</h2>
        <div className="mt-4 grid gap-3">
          {bloqueMensaje("llamada", e.msgLlamada, mensajes.llamadaPerdida)}
          {bloqueMensaje("resena", e.msgResena, mensajes.resena)}
          {bloqueMensaje("recordatorio", e.msgRecordatorio, mensajes.recordatorio)}
        </div>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold text-slate-50">{e.calcTitle}</h2>
        <p className="mt-1 text-sm text-slate-300">{e.calcDesc}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {numero(e.perdidasLabel, perdidas, setPerdidas)}
          {numero(e.respuestaLabel, respuesta, setRespuesta, 100)}
          {numero(e.cierreLabel, cierre, setCierre, 100)}
          {numero(e.ticketLabel, ticket, setTicket)}
          {numero(e.costoLabel, costo, setCosto)}
        </div>
        <div aria-live="polite" className="mt-5 rounded-xl border border-slate-800 bg-[#070b14] p-4">
          <ul className="grid gap-2 text-sm text-slate-200 sm:grid-cols-2">
            <li>{e.respuestasMes}: <strong>{r.respuestasMes.toFixed(1)}</strong></li>
            <li>{e.clientesMes}: <strong>{r.clientesMes.toFixed(1)}</strong></li>
            <li>{e.ingresoMes}: <strong className="text-[#d4af37]">{money(r.ingresoEscenarioMes)}</strong></li>
            <li>{e.cubrir}: <strong>{r.clientesParaCubrir === null ? e.sinTicket : `${r.clientesParaCubrir} ${e.clientesUnidad}`}</strong></li>
          </ul>
          <p className="mt-2 text-sm text-slate-400">{e.calcNota}</p>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold text-slate-50">{e.autoTitle}</h2>
        <p className="mt-1 text-sm text-slate-300">{e.autoDesc}</p>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-200">
          <li>{e.auto1}</li><li>{e.auto2}</li><li>{e.auto3}</li><li>{e.auto4}</li>
        </ol>
        <h3 className="mt-5 font-semibold text-slate-50">{e.checkTitle}</h3>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-slate-200">
          <li>{e.check1}</li><li>{e.check2}</li><li>{e.check3}</li><li>{e.check4}</li>
        </ul>
        <p className="mt-4 text-sm text-slate-400">{e.descargo}</p>
        <div className="mt-4">
          <Link href="/registro" className={goldBtn}>{e.registroCta}</Link>
        </div>
      </section>
    </div>
  );
}
