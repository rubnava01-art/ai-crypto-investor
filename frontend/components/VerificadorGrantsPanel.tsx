"use client";

// Verificador de elegibilidad + calculadora STEP/Façade/ETP
// (Grants USA, 2026-12-20). Reglas puras en lib/grantsUsa.ts;
// todo corre en el navegador, sin cuenta.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import {
  calculadoraEtp,
  calculadoraFacade,
  calculadoraStep,
  verificarElegibilidad,
  type PerfilNegocio,
} from "../lib/grantsUsa";
import { CajaResultado, CampoNumero, FilaResultado, fmtUsd, inputClass } from "./herramientasUi";

export function VerificadorGrantsPanel() {
  const { t, lang } = useLanguage();
  const g = t.grantsUsa;
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [perfil, setPerfil] = useState<PerfilNegocio>({
    estado: "california",
    ciudad: "ontario",
    forProfit: true,
    sector: "servicios",
    localFisico: false,
    empleados: 0,
    exporta: false,
    innovacion: false,
    propiedadMujeres50: false,
    aniosOperando: 1,
  });
  const [mostrar, setMostrar] = useState(false);
  const [gastoStep, setGastoStep] = useState("");
  const [proyectoFacade, setProyectoFacade] = useState("");
  const [horasEtp, setHorasEtp] = useState("");
  const [empleadosEtp, setEmpleadosEtp] = useState("");

  const resultados = useMemo(
    () => (mostrar ? verificarElegibilidad(perfil) : []),
    [mostrar, perfil],
  );
  const step = useMemo(() => calculadoraStep(Number(gastoStep) || 0), [gastoStep]);
  const facade = useMemo(() => calculadoraFacade(Number(proyectoFacade) || 0), [proyectoFacade]);
  const etp = useMemo(
    () => calculadoraEtp(Number(horasEtp) || 0, Number(empleadosEtp) || 0),
    [horasEtp, empleadosEtp],
  );

  const set = <K extends keyof PerfilNegocio>(key: K, value: PerfilNegocio[K]) =>
    setPerfil((p) => ({ ...p, [key]: value }));

  const selectSiNo = (label: string, value: boolean, onChange: (v: boolean) => void) => (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <select className={`${inputClass} mt-1`} value={value ? "si" : "no"} onChange={(ev) => onChange(ev.target.value === "si")}>
        <option value="si">{g.vSi}</option>
        <option value="no">{g.vNo}</option>
      </select>
    </label>
  );

  const grupo = (titulo: string, veredicto: "aplica" | "vigilar" | "noAplica") => {
    const items = resultados.filter((r) => r.veredicto === veredicto);
    if (items.length === 0) return null;
    return (
      <div className="mt-4">
        <h3 className="font-semibold text-slate-50">{titulo} ({items.length})</h3>
        <ul className="mt-2 space-y-2">
          {items.map((r) => (
            <li key={r.grant.id} className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3 text-sm">
              <span className="font-medium text-slate-100">{r.grant.nombre}</span>
              <span className="text-slate-400"> — {g[r.razonKey]}</span>{" "}
              <a className="text-amber-300 underline" href={r.grant.url} target="_blank" rel="noopener noreferrer">
                {g.fichaOficial}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <section aria-label={g.verificadorTitle} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
        <h2 className="text-lg font-bold text-slate-50">{g.verificadorTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-400">{g.verificadorDesc}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-slate-200">{g.vEstado}</span>
            <select className={`${inputClass} mt-1`} value={perfil.estado} onChange={(ev) => set("estado", ev.target.value as PerfilNegocio["estado"])}>
              <option value="california">{g.vEstadoCa}</option>
              <option value="otro">{g.vEstadoOtro}</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-200">{g.vCiudad}</span>
            <select className={`${inputClass} mt-1`} value={perfil.ciudad} onChange={(ev) => set("ciudad", ev.target.value as PerfilNegocio["ciudad"])}>
              <option value="ontario">{g.vCiudadOntario}</option>
              <option value="losAngeles">{g.vCiudadLa}</option>
              <option value="otra">{g.vCiudadOtra}</option>
            </select>
          </label>
          {selectSiNo(g.vTipo, perfil.forProfit, (v) => set("forProfit", v))}
          <label className="block">
            <span className="text-sm font-medium text-slate-200">{g.vSector}</span>
            <select className={`${inputClass} mt-1`} value={perfil.sector} onChange={(ev) => set("sector", ev.target.value as PerfilNegocio["sector"])}>
              <option value="restaurante">{g.vSectorRestaurante}</option>
              <option value="retail">{g.vSectorRetail}</option>
              <option value="servicios">{g.vSectorServicios}</option>
              <option value="productos">{g.vSectorProductos}</option>
              <option value="otro">{g.vSectorOtro}</option>
            </select>
          </label>
          {selectSiNo(g.vLocal, perfil.localFisico, (v) => set("localFisico", v))}
          <CampoNumero id="vg-empleados" label={g.vEmpleados} value={String(perfil.empleados)} onChange={(v) => set("empleados", Math.max(0, Math.floor(Number(v) || 0)))} placeholder="0" />
          {selectSiNo(g.vExporta, perfil.exporta, (v) => set("exporta", v))}
          {selectSiNo(g.vInnovacion, perfil.innovacion, (v) => set("innovacion", v))}
          {selectSiNo(g.vMujeres, perfil.propiedadMujeres50, (v) => set("propiedadMujeres50", v))}
          <CampoNumero id="vg-anios" label={g.vAnios} value={String(perfil.aniosOperando)} onChange={(v) => set("aniosOperando", Math.max(0, Number(v) || 0))} placeholder="1" />
        </div>
        <button type="button" onClick={() => setMostrar(true)} className="mt-4 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950">
          {g.vVerificar}
        </button>
        {mostrar ? (
          <>
            {grupo(g.vResultadoAplica, "aplica")}
            {grupo(g.vResultadoVigilar, "vigilar")}
            {grupo(g.vResultadoNo, "noAplica")}
          </>
        ) : null}
      </section>

      <section aria-label={g.calcTitle} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
        <h2 className="text-lg font-bold text-slate-50">{g.calcTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-400">{g.calcDesc}</p>
        <div className="mt-4 grid gap-6 lg:grid-cols-3">
          <div>
            <h3 className="font-semibold text-slate-100">{g.calcStepTitle}</h3>
            <div className="mt-2">
              <CampoNumero id="vg-step" label={g.calcStepGasto} value={gastoStep} onChange={setGastoStep} placeholder="8000" />
            </div>
            <CajaResultado titulo={g.calcStepTitle}>
              <FilaResultado label={g.calcStepReembolso} valor={fmtUsd(step.reembolso, locale)} fuerte />
              <FilaResultado label={g.calcStepBolsillo} valor={fmtUsd(step.tuBolsillo, locale)} />
            </CajaResultado>
            {step.topeAlcanzado ? <p className="mt-1 text-xs text-amber-300">{g.calcStepTope}</p> : null}
          </div>
          <div>
            <h3 className="font-semibold text-slate-100">{g.calcFacadeTitle}</h3>
            <div className="mt-2">
              <CampoNumero id="vg-facade" label={g.calcFacadeProyecto} value={proyectoFacade} onChange={setProyectoFacade} placeholder="50000" />
            </div>
            <CajaResultado titulo={g.calcFacadeTitle}>
              <FilaResultado label={g.calcFacadeCiudad} valor={fmtUsd(facade.ciudad, locale)} fuerte />
              <FilaResultado label={g.calcFacadeNegocio} valor={fmtUsd(facade.negocio, locale)} />
            </CajaResultado>
            {facade.topeAlcanzado ? <p className="mt-1 text-xs text-amber-300">{g.calcFacadeTope}</p> : null}
          </div>
          <div>
            <h3 className="font-semibold text-slate-100">{g.calcEtpTitle}</h3>
            <div className="mt-2 grid gap-3">
              <CampoNumero id="vg-etp-horas" label={g.calcEtpHoras} value={horasEtp} onChange={setHorasEtp} placeholder="40" />
              <CampoNumero id="vg-etp-empleados" label={g.calcEtpEmpleados} value={empleadosEtp} onChange={setEmpleadosEtp} placeholder="5" />
            </div>
            <CajaResultado titulo={g.calcEtpTitle}>
              <FilaResultado label={g.calcEtpReembolso} valor={fmtUsd(etp.reembolso, locale)} fuerte />
            </CajaResultado>
            <p className="mt-1 text-xs text-slate-400">{g.calcEtpNota}</p>
          </div>
        </div>
      </section>

      <p>
        <Link className="text-sm font-medium text-amber-300 underline" href="/herramientas/grants-usa">
          {g.title}
        </Link>
      </p>
    </div>
  );
}
