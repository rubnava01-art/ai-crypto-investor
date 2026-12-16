"use client";

// Diplomado de Inteligencia Artificial (2026-12-14, orden de Rubén):
// módulo dentro de Estudiar. Contenido original en lib/diplomado.ts
// (6 módulos, 24 lecciones, videos verificados). El precio sale del
// catálogo real (kind "diplomado", semilla DIPLOMADO_PRICE_USD en el
// backend) y la compra se paga en el checkout de Square
// (DIPLOMADO_SQUARE_URL); tras el pago el equipo activa el acceso
// con el recibo del comprador. El progreso se guarda en este
// navegador
// (localStorage), igual que otros flujos locales de la plataforma.
// Al 100% se genera un certificado de FINALIZACIÓN imprimible con la
// leyenda honesta: no es un título acreditado ni oficial.

import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import {
  DIPLOMADO_LOGROS,
  DIPLOMADO_MODULOS,
  DIPLOMADO_SQUARE_URL,
  DIPLOMADO_TOTAL_VIDEOS,
  diplomadoHorasEstimadas,
  diplomadoProgreso,
  diplomadoProgresoModulo,
  type DiplomadoLeccion,
  type DiplomadoModulo,
} from "../lib/diplomado";
import { useLanguage } from "../lib/i18n";
import { Panel } from "./Panel";

const STORAGE_KEY = "gbp-diplomado-ia-progress-v1";

function leerProgreso(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as unknown;
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

function escaparHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function BarraProgreso({ porcentaje, aria }: { porcentaje: number; aria: string }) {
  return (
    <div
      role="progressbar"
      aria-label={aria}
      aria-valuenow={porcentaje}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800"
    >
      <div
        className="h-full rounded-full bg-fuchsia-500 transition-[width] motion-reduce:transition-none"
        style={{ width: `${porcentaje}%` }}
      />
    </div>
  );
}

function LeccionVista({
  leccion,
  completada,
  onToggle,
}: {
  leccion: DiplomadoLeccion;
  completada: boolean;
  onToggle: (id: string, done: boolean) => void;
}) {
  const { t, lang } = useLanguage();
  const d = t.diplomado;
  const [abierta, setAbierta] = useState(false);
  const texto = lang === "en" ? leccion.en : leccion.es;

  return (
    <li className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 text-sm font-semibold text-zinc-100">{texto.titulo}</span>
        <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">
          {d.minutos.replace("{n}", String(leccion.minutos))}
        </span>
        {completada && (
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
            {d.completada}
          </span>
        )}
        <button
          type="button"
          onClick={() => setAbierta((v) => !v)}
          aria-expanded={abierta}
          className="min-h-[44px] rounded-lg border border-fuchsia-800/70 px-3 py-2 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          {abierta ? d.ocultarLeccion : d.verLeccion}
        </button>
      </div>

      {abierta && (
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-zinc-300">
          <p>
            <strong className="text-zinc-100">{d.objetivo}: </strong>
            {texto.objetivo}
          </p>
          <div>
            <p className="font-semibold text-zinc-100">{d.conceptos}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {texto.conceptos.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <p>
            <strong className="text-zinc-100">{d.estrategia}: </strong>
            {texto.estrategia}
          </p>
          <p className="rounded-lg bg-zinc-950/70 p-3">
            <strong className="text-fuchsia-200">{d.reto}: </strong>
            {texto.reto}
          </p>
          <div>
            <p className="font-semibold text-zinc-100">{d.videos}</p>
            <ul className="mt-1 space-y-1">
              {leccion.videos.map((v) => (
                <li key={v.url} className="flex flex-wrap items-baseline gap-x-2">
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-sky-300 underline-offset-2 hover:underline"
                  >
                    {v.titulo} · {d.verVideo}
                  </a>
                  <span className="text-xs text-zinc-500">
                    {d.fuenteVideo.replace("{fuente}", v.fuente)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold text-zinc-100">
            <input
              type="checkbox"
              checked={completada}
              onChange={(e) => onToggle(leccion.id, e.target.checked)}
              className="h-5 w-5 accent-fuchsia-500"
            />
            {d.marcarCompleta}
          </label>
        </div>
      )}
    </li>
  );
}

function ModuloVista({
  modulo,
  completadas,
  onToggle,
}: {
  modulo: DiplomadoModulo;
  completadas: ReadonlySet<string>;
  onToggle: (id: string, done: boolean) => void;
}) {
  const { t, lang } = useLanguage();
  const d = t.diplomado;
  const texto = lang === "en" ? modulo.en : modulo.es;
  const p = diplomadoProgresoModulo(modulo, completadas);

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className="min-w-0 flex-1 text-base font-bold text-zinc-50">{texto.titulo}</h3>
        <span className="text-xs font-semibold tabular-nums text-zinc-400">
          {d.progresoModulo.replace("{hechas}", String(p.hechas)).replace("{total}", String(p.total))}
        </span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-zinc-400">{texto.descripcion}</p>
      <div className="mt-2">
        <BarraProgreso porcentaje={p.porcentaje} aria={texto.titulo} />
      </div>
      <ul className="mt-3 space-y-2">
        {modulo.lecciones.map((l) => (
          <LeccionVista key={l.id} leccion={l} completada={completadas.has(l.id)} onToggle={onToggle} />
        ))}
      </ul>
    </div>
  );
}

export function DiplomadoPanel() {
  const { t, lang } = useLanguage();
  const d = t.diplomado;
  const [completadas, setCompletadas] = useState<ReadonlySet<string>>(new Set());
  const [precio, setPrecio] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");

  useEffect(() => {
    setCompletadas(leerProgreso());
    api
      .listCourses({ kind: "diplomado" })
      .then((rows) => {
        if (rows.length > 0) setPrecio(rows[0].price_usd);
      })
      .catch(() => setPrecio(null));
  }, []);

  const progreso = useMemo(() => diplomadoProgreso(completadas), [completadas]);
  const horas = diplomadoHorasEstimadas();

  const toggle = (id: string, done: boolean) => {
    setCompletadas((prev) => {
      const next = new Set(prev);
      if (done) next.add(id);
      else next.delete(id);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // Sin almacenamiento (modo privado): el progreso vive en sesión.
      }
      return next;
    });
  };

  const generarCertificado = () => {
    const nombreLimpio = nombre.trim();
    if (!nombreLimpio || !progreso.completo) return;
    const fecha = new Date().toLocaleDateString(lang === "en" ? "en-US" : "es-MX", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const modulos = DIPLOMADO_MODULOS.map(
      (m) => `<li>${escaparHtml(lang === "en" ? m.en.titulo : m.es.titulo)}</li>`,
    ).join("");
    const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${escaparHtml(d.certTitulo)}</title>
<style>body{font-family:Georgia,serif;margin:0;padding:48px;color:#18181b} .cert{border:3px solid #a21caf;border-radius:16px;padding:48px;max-width:760px;margin:0 auto;text-align:center} h1{font-size:32px;margin:0 0 8px} .marca{letter-spacing:2px;text-transform:uppercase;color:#a21caf;font-size:13px} .nombre{font-size:30px;font-weight:bold;margin:20px 0 6px} ul{text-align:left;display:inline-block} .leyenda{margin-top:28px;font-size:12px;color:#52525b;border-top:1px solid #e4e4e7;padding-top:12px} @media print{body{padding:0}}</style></head>
<body><div class="cert"><p class="marca">Grow Business Platform</p><h1>${escaparHtml(d.certTitulo)}</h1>
<p>${escaparHtml(d.certOtorga)}</p><p class="nombre">${escaparHtml(nombreLimpio)}</p>
<p>${escaparHtml(d.certCompleto.replace("{horas}", String(horas)))}</p>
<p><strong>${escaparHtml(d.modulosLista)}:</strong></p><ul>${modulos}</ul>
<p>${escaparHtml(d.certFecha.replace("{fecha}", fecha))}</p>
<p class="leyenda">${escaparHtml(d.certLeyenda)}</p></div>
<script>window.addEventListener("load",()=>setTimeout(()=>window.print(),300));</script></body></html>`;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(html);
    w.document.close();
  };

  return (
    <div className="space-y-4">
      <Panel
        title={d.panelTitle}
        badge={
          <span className="rounded-full bg-fuchsia-500/15 px-2.5 py-1 text-xs font-semibold text-fuchsia-300">
            {d.resumen
              .replace("{modulos}", String(DIPLOMADO_MODULOS.length))
              .replace("{lecciones}", String(progreso.total))
              .replace("{horas}", String(horas))}
          </span>
        }
      >
        <p className="text-sm leading-relaxed text-zinc-300">{d.intro}</p>
        <p className="mt-2 text-sm font-semibold text-zinc-100">
          {precio !== null ? d.precioSimbolico.replace("{precio}", precio) : d.precioEnCatalogo}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">{d.comprarNota}</p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">{d.certificadoHonesto}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={DIPLOMADO_SQUARE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-fuchsia-700 px-3 py-2 text-xs font-semibold text-white hover:bg-fuchsia-800 active:bg-fuchsia-800 motion-safe:active:scale-[0.98]"
          >
            {d.comprar}
          </a>
          <a
            href="/contacto?producto=diplomado-inteligencia-artificial"
            className="rounded-lg border border-fuchsia-800/70 px-3 py-2 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-950/40 active:bg-fuchsia-950/60 motion-safe:active:scale-[0.98]"
          >
            {d.contactoDudas}
          </a>
        </div>
        <div className="mt-4">
          <p className="text-sm font-semibold text-zinc-100">
            {d.progresoTotal
              .replace("{hechas}", String(progreso.hechas))
              .replace("{total}", String(progreso.total))
              .replace("{porcentaje}", String(progreso.porcentaje))}
          </p>
          <div className="mt-1">
            <BarraProgreso porcentaje={progreso.porcentaje} aria={d.panelTitle} />
          </div>
        </div>
      </Panel>

      <Panel title={d.incluyeTitulo}>
        <ul className="grid gap-2 text-sm leading-relaxed text-zinc-300 sm:grid-cols-2">
          {[
            d.incluye1.replace("{modulos}", String(DIPLOMADO_MODULOS.length)),
            d.incluye2.replace("{lecciones}", String(progreso.total)),
            d.incluye3.replace("{videos}", String(DIPLOMADO_TOTAL_VIDEOS)),
            d.incluye4,
            d.incluye5,
          ].map((item) => (
            <li key={item} className="flex gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
              <span aria-hidden="true" className="font-bold text-fuchsia-300">✓</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={d.logrosTitulo}>
        <ol className="space-y-2">
          {DIPLOMADO_LOGROS.map((logro) => {
            const modulo = DIPLOMADO_MODULOS.find((m) => m.id === logro.moduloId);
            if (!modulo) return null;
            const titulo = lang === "en" ? modulo.en.titulo : modulo.es.titulo;
            return (
              <li key={logro.moduloId} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-sm leading-relaxed text-zinc-300">
                <strong className="text-zinc-100">{titulo}: </strong>
                {lang === "en" ? logro.en : logro.es}
              </li>
            );
          })}
        </ol>
      </Panel>

      <Panel title={d.paraQuienTitulo}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/20 p-3">
            <p className="text-sm font-bold text-emerald-200">{d.paraQuienSiTitulo}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-zinc-300">
              <li>{d.paraQuienSi1}</li>
              <li>{d.paraQuienSi2}</li>
              <li>{d.paraQuienSi3.replace("{horas}", String(horas))}</li>
            </ul>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
            <p className="text-sm font-bold text-zinc-100">{d.paraQuienNoTitulo}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-zinc-300">
              <li>{d.paraQuienNo1}</li>
              <li>{d.paraQuienNo2}</li>
              <li>{d.paraQuienNo3}</li>
            </ul>
          </div>
        </div>
      </Panel>

      <Panel title={d.faqTitulo}>
        <div className="space-y-2">
          {[
            [d.faq1q, d.faq1a],
            [d.faq2q, d.faq2a.replace("{precio}", precio ?? "49.99")],
            [d.faq3q, d.faq3a],
            [d.faq4q, d.faq4a],
          ].map(([q, a]) => (
            <details key={q} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
              <summary className="cursor-pointer text-sm font-semibold text-zinc-100">{q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">{a}</p>
            </details>
          ))}
        </div>
      </Panel>

      {DIPLOMADO_MODULOS.map((m) => (
        <ModuloVista key={m.id} modulo={m} completadas={completadas} onToggle={toggle} />
      ))}

      <Panel title={d.certificadoTitulo}>
        {progreso.completo ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-zinc-300">{d.certificadoListo}</p>
            <label className="block text-sm font-semibold text-zinc-100">
              {d.nombreCertificado}
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder={d.nombrePlaceholder}
                maxLength={80}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-fuchsia-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-500/40"
              />
            </label>
            <button
              type="button"
              onClick={generarCertificado}
              disabled={nombre.trim().length === 0}
              className="min-h-[44px] rounded-lg bg-fuchsia-700 px-4 py-2 text-sm font-semibold text-white hover:bg-fuchsia-800 disabled:opacity-50 motion-safe:active:scale-[0.98]"
            >
              {d.generarCertificado}
            </button>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-zinc-400">{d.certificadoPendiente}</p>
        )}
        <p className="mt-2 text-xs leading-relaxed text-zinc-500">{d.certLeyenda}</p>
      </Panel>
    </div>
  );
}
