"use client";

// Herramienta pública /herramientas/asesor-podcast (2026-12-14,
// orden de Rubén): de una idea a una escaleta de podcast lista para
// grabar. La plataforma no tiene proveedor de IA activo, así que es
// un generador estructurado por reglas (lib/podcast.ts), etiquetado
// con honestidad: ordena la idea del usuario y le deja marcados los
// espacios para su ejemplo o historia. 100 % navegador: la idea no
// se guarda ni se envía a ningún servidor.
import { useState } from "react";
import { useLanguage } from "../lib/i18n";
import { UpsellRegistro } from "./UpsellRegistro";
import {
  escaletaAMarkdown,
  generarEscaleta,
  type PodcastDuracion,
  type PodcastEscaleta,
  type PodcastFormato,
  type PodcastTono,
} from "../lib/podcast";
import { AvisoError, CajaResultado, inputClass } from "./herramientasUi";

const selectClass =
  "mt-1 w-full rounded-lg border border-slate-700 bg-[#0B0F19] px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-500/60";

const fmtMin = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function PodcastPanel() {
  const { t, lang } = useLanguage();
  const h = t.herramientas;
  const [idea, setIdea] = useState("");
  const [formato, setFormato] = useState<PodcastFormato>("solitario");
  const [duracion, setDuracion] = useState<PodcastDuracion>("medio");
  const [tono, setTono] = useState<PodcastTono>("cercano");
  const [audiencia, setAudiencia] = useState("");
  const [escaleta, setEscaleta] = useState<PodcastEscaleta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const generar = () => {
    const r = generarEscaleta({
      idea,
      formato,
      duracion,
      tono,
      audiencia,
      lang: lang === "en" ? "en" : "es",
    });
    if (!r.ok) {
      setEscaleta(null);
      setError(r.error === "ideaLarga" ? h.podcastErrIdeaLarga : h.podcastErrIdeaVacia);
      return;
    }
    setError(null);
    setCopiado(false);
    setEscaleta(r.valor);
  };

  const markdown = escaleta ? escaletaAMarkdown(escaleta, lang === "en" ? "en" : "es") : "";

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  };

  const descargar = (ext: "md" | "txt") => {
    const blob = new Blob([markdown], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `escaleta-podcast.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <label htmlFor="pc-idea" className="text-xs text-slate-400">
        {h.podcastIdea}
      </label>
      <textarea
        id="pc-idea"
        data-no-swipe
        className={`${inputClass} min-h-[72px] resize-y`}
        value={idea}
        maxLength={400}
        onChange={(e) => setIdea(e.target.value)}
        placeholder={h.podcastIdeaAyuda}
        rows={2}
      />

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="pc-formato" className="text-xs text-slate-400">
            {h.podcastFormato}
          </label>
          <select
            id="pc-formato"
            className={selectClass}
            value={formato}
            onChange={(e) => setFormato(e.target.value as PodcastFormato)}
          >
            <option value="solitario">{h.podcastFormatoSolitario}</option>
            <option value="entrevista">{h.podcastFormatoEntrevista}</option>
            <option value="cohosts">{h.podcastFormatoCohosts}</option>
            <option value="caso">{h.podcastFormatoCaso}</option>
          </select>
        </div>
        <div>
          <label htmlFor="pc-duracion" className="text-xs text-slate-400">
            {h.podcastDuracion}
          </label>
          <select
            id="pc-duracion"
            className={selectClass}
            value={duracion}
            onChange={(e) => setDuracion(e.target.value as PodcastDuracion)}
          >
            <option value="corto">{h.podcastDuracionCorto}</option>
            <option value="medio">{h.podcastDuracionMedio}</option>
            <option value="largo">{h.podcastDuracionLargo}</option>
          </select>
        </div>
        <div>
          <label htmlFor="pc-tono" className="text-xs text-slate-400">
            {h.podcastTono}
          </label>
          <select
            id="pc-tono"
            className={selectClass}
            value={tono}
            onChange={(e) => setTono(e.target.value as PodcastTono)}
          >
            <option value="cercano">{h.podcastTonoCercano}</option>
            <option value="analitico">{h.podcastTonoAnalitico}</option>
            <option value="inspirador">{h.podcastTonoInspirador}</option>
            <option value="ironico">{h.podcastTonoIronico}</option>
            <option value="educativo">{h.podcastTonoEducativo}</option>
          </select>
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor="pc-audiencia" className="text-xs text-slate-400">
          {h.podcastAudiencia}
        </label>
        <input
          id="pc-audiencia"
          className={inputClass}
          value={audiencia}
          maxLength={120}
          onChange={(e) => setAudiencia(e.target.value)}
          placeholder={h.podcastAudienciaAyuda}
        />
      </div>

      <button
        type="button"
        onClick={generar}
        className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
      >
        {h.podcastGenerar}
      </button>

      {error ? (
        <div className="mt-4">
          <AvisoError texto={error} />
        </div>
      ) : null}

      {escaleta ? (
        <CajaResultado titulo={h.nuevaResultado}>
          <h3 className="text-sm font-semibold text-slate-100">{h.podcastFicha}</h3>
          <p className="mt-2 text-xs text-slate-500">{h.podcastTitulos}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-200">
            {escaleta.titulos.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-slate-300">
            <span className="text-slate-500">{h.podcastAngulo}: </span>
            {escaleta.angulo}
          </p>
          <p className="mt-1 text-sm text-slate-300">
            <span className="text-slate-500">{h.podcastAudienciaLbl}: </span>
            {escaleta.audiencia}
          </p>
          <p className="mt-1 text-sm text-slate-300">
            <span className="text-slate-500">{h.podcastDuracionEst}: </span>~{escaleta.duracionMin}{" "}
            {h.podcastMin}
          </p>

          <h3 className="mt-5 text-sm font-semibold text-slate-100">{h.podcastEscaleta}</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-500">
                  <th className="py-1.5 pr-3 font-medium">{h.podcastBloque}</th>
                  <th className="py-1.5 pr-3 font-medium">{h.podcastMin}</th>
                  <th className="py-1.5 font-medium">{h.podcastObjetivo}</th>
                </tr>
              </thead>
              <tbody>
                {escaleta.bloques.map((b) => (
                  <tr key={b.id} className="border-b border-slate-800/60">
                    <td className="py-1.5 pr-3 text-slate-200">{b.nombre}</td>
                    <td className="py-1.5 pr-3 tabular-nums text-slate-300">{fmtMin(b.minutos)}</td>
                    <td className="py-1.5 text-slate-400">{b.objetivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-5 text-sm font-semibold text-slate-100">{h.podcastGuia}</h3>
          {escaleta.bloques.map((b) => (
            <div key={b.id} className="mt-3 rounded-lg border border-slate-800 bg-[#0B0F19] px-3 py-2.5">
              <p className="text-sm font-semibold text-slate-100">
                {b.nombre} <span className="text-xs font-normal text-slate-500">(~{fmtMin(b.minutos)} {h.podcastMin})</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">{h.podcastApertura}</p>
              <p className="text-sm italic text-emerald-300">{b.apertura}</p>
              <p className="mt-2 text-xs text-slate-500">{h.podcastPuntos}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-300">
                {b.puntos.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <p className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/5 px-2.5 py-1.5 text-xs text-amber-200">
                {b.ejemploSlot}
              </p>
            </div>
          ))}

          <h3 className="mt-5 text-sm font-semibold text-slate-100">{h.podcastNotas}</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-300">
            {escaleta.notasProduccion.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>

          {escaleta.variantes.length > 0 ? (
            <>
              <h3 className="mt-5 text-sm font-semibold text-slate-100">{h.podcastVariantes}</h3>
              <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-sm text-slate-300">
                {escaleta.variantes.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ol>
            </>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copiar}
              className="rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-3 py-1.5 text-sm font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              {copiado ? h.nuevaCopiado : h.podcastCopiarMd}
            </button>
            <button
              type="button"
              onClick={() => descargar("md")}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              {h.podcastDescargarMd}
            </button>
            <button
              type="button"
              onClick={() => descargar("txt")}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              {h.podcastDescargarTxt}
            </button>
          </div>
        </CajaResultado>
      ) : null}

      <UpsellRegistro toolId="asesor-podcast" ready={escaleta !== null} nextPath="/herramientas/asesor-podcast" />
      <p className="mt-4 text-xs leading-relaxed text-slate-500">{h.podcastHonestidad}</p>
      <p className="mt-1 text-xs text-slate-500">{h.nuevaNotaNavegador}</p>
    </div>
  );
}
