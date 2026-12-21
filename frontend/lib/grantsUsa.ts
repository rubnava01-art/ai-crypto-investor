// Grants USA sin humo (2026-12-20): programas verificados contra
// fuentes oficiales (análisis del reel de Misah Edwards,
// ~/workspace/proactivity/pack-grants-usa-2026-12-20.md). Módulo
// PURO: lo consumen <GrantsUsaPanel />, <VerificadorGrantsPanel />
// y el test lib/grantsUsa.test.ts.
//
// Reglas de honestidad:
// - Cada programa declara su tipo real (grant / reembolso /
//   crédito fiscal / préstamo perdonable / directorio): nunca se
//   llama "grant" a lo que no lo es.
// - El estado (abierto / cierra pronto / entre rondas / cerrado)
//   se calcula por fecha contra la fecha límite verificada; una
//   ficha vencida se marca sola como cerrada.
// - Nada de dinero garantizado: el verificador dice "aplica"
//   solo cuando las respuestas cumplen la elegibilidad publicada,
//   y siempre con la razón y el enlace oficial.

export const GRANTS_VERIFICADO = "2026-12-20";

export type GrantTipo =
  | "grant"
  | "reembolso"
  | "creditoFiscal"
  | "prestamoPerdonable"
  | "directorio";

export type GrantEstado = "abierto" | "cierraPronto" | "entreRondas" | "cerrado" | "vigilar";

export type GrantUbicacion = "nacional" | "california" | "ontario" | "losAngeles";

export interface GrantDef {
  id: string;
  nombre: string;
  tipo: GrantTipo;
  ubicacion: GrantUbicacion;
  /** Fecha límite ISO (yyyy-mm-dd) o null si no hay una fija. */
  deadline: string | null;
  /** Estado cuando no hay deadline o entre rondas (null = calcular por fecha). */
  estadoFijo: GrantEstado | null;
  url: string;
  /** Claves i18n bajo t.grantsUsa: g<Id>Monto, g<Id>Elegibilidad,
   * g<Id>Costo, g<Id>Siguiente. */
  montoKey: string;
  elegibilidadKey: string;
  costoKey: string;
  siguienteKey: string;
  requiereLocal?: boolean;
  requiereEmpleados?: boolean;
  requiereExportar?: boolean;
  requiereInnovacion?: boolean;
  requierePropiedadMujeres?: boolean;
  requiereRestaurante?: boolean;
  soloForProfit?: boolean;
  anioMinimo?: number;
}

export const GRANTS: GrantDef[] = [
  {
    id: "nase", nombre: "NASE Growth Grants", tipo: "grant", ubicacion: "nacional",
    deadline: "2026-12-31", estadoFijo: null, url: "https://www.nase.org/become-a-member/member-benefits/business-resources/growth-grants",
    montoKey: "gNaseMonto", elegibilidadKey: "gNaseElegibilidad", costoKey: "gNaseCosto", siguienteKey: "gNaseSiguiente",
    soloForProfit: true,
  },
  {
    id: "step", nombre: "California STEP Export Voucher", tipo: "reembolso", ubicacion: "california",
    deadline: "2027-03-12", estadoFijo: null, url: "https://californiastep.org/export-vouchers/",
    montoKey: "gStepMonto", elegibilidadKey: "gStepElegibilidad", costoKey: "gStepCosto", siguienteKey: "gStepSiguiente",
    requiereExportar: true, anioMinimo: 1,
  },
  {
    id: "facade", nombre: "Ontario Façade Improvement", tipo: "grant", ubicacion: "ontario",
    deadline: null, estadoFijo: "abierto", url: "https://www.ontarioca.gov/economic-development",
    montoKey: "gFacadeMonto", elegibilidadKey: "gFacadeElegibilidad", costoKey: "gFacadeCosto", siguienteKey: "gFacadeSiguiente",
    requiereLocal: true,
  },
  {
    id: "etp", nombre: "ETP California (entrenamiento)", tipo: "reembolso", ubicacion: "california",
    deadline: null, estadoFijo: "abierto", url: "https://etp.ca.gov/",
    montoKey: "gEtpMonto", elegibilidadKey: "gEtpElegibilidad", costoKey: "gEtpCosto", siguienteKey: "gEtpSiguiente",
    requiereEmpleados: true,
  },
  {
    id: "calCompetes", nombre: "California Competes Tax Credit", tipo: "creditoFiscal", ubicacion: "california",
    deadline: "2027-01-25", estadoFijo: null, url: "https://business.ca.gov/california-competes-tax-credit/",
    montoKey: "gCalCompetesMonto", elegibilidadKey: "gCalCompetesElegibilidad", costoKey: "gCalCompetesCosto", siguienteKey: "gCalCompetesSiguiente",
  },
  {
    id: "nsfSbir", nombre: "NSF SBIR Phase I (America's Seed Fund)", tipo: "grant", ubicacion: "nacional",
    deadline: "2027-03-04", estadoFijo: null, url: "https://seedfund.nsf.gov/",
    montoKey: "gNsfMonto", elegibilidadKey: "gNsfElegibilidad", costoKey: "gNsfCosto", siguienteKey: "gNsfSiguiente",
    requiereInnovacion: true,
  },
  {
    id: "grantsGov", nombre: "Grants.gov", tipo: "directorio", ubicacion: "nacional",
    deadline: null, estadoFijo: "vigilar", url: "https://www.grants.gov/",
    montoKey: "gGrantsGovMonto", elegibilidadKey: "gGrantsGovElegibilidad", costoKey: "gGrantsGovCosto", siguienteKey: "gGrantsGovSiguiente",
  },
  {
    id: "helloAlice", nombre: "Hello Alice (DoorDash El Niño)", tipo: "grant", ubicacion: "losAngeles",
    deadline: "2026-12-21", estadoFijo: null, url: "https://helloalice.com/funding/",
    montoKey: "gHelloAliceMonto", elegibilidadKey: "gHelloAliceElegibilidad", costoKey: "gHelloAliceCosto", siguienteKey: "gHelloAliceSiguiente",
  },
  {
    id: "ifundwomen", nombre: "IFundWomen", tipo: "grant", ubicacion: "nacional",
    deadline: "2027-01-31", estadoFijo: null, url: "https://ifundwomen.com/grants",
    montoKey: "gIfundwomenMonto", elegibilidadKey: "gIfundwomenElegibilidad", costoKey: "gIfundwomenCosto", siguienteKey: "gIfundwomenSiguiente",
    requierePropiedadMujeres: true,
  },
  {
    id: "amber", nombre: "Amber Grants (WomensNet)", tipo: "grant", ubicacion: "nacional",
    deadline: "2026-12-31", estadoFijo: null, url: "https://ambergrantsforwomen.com/",
    montoKey: "gAmberMonto", elegibilidadKey: "gAmberElegibilidad", costoKey: "gAmberCosto", siguienteKey: "gAmberSiguiente",
    requierePropiedadMujeres: true,
  },
  {
    id: "verizon", nombre: "Verizon Digital Ready / LISC", tipo: "grant", ubicacion: "nacional",
    deadline: null, estadoFijo: "entreRondas", url: "https://digitalready.verizonwireless.com/funding",
    montoKey: "gVerizonMonto", elegibilidadKey: "gVerizonElegibilidad", costoKey: "gVerizonCosto", siguienteKey: "gVerizonSiguiente",
  },
  {
    id: "ontarioRestaurante", nombre: "Ontario Downtown Restaurant Equipment", tipo: "prestamoPerdonable", ubicacion: "ontario",
    deadline: null, estadoFijo: "abierto", url: "https://www.ontarioca.gov/economic-development",
    montoKey: "gOntarioRestauranteMonto", elegibilidadKey: "gOntarioRestauranteElegibilidad", costoKey: "gOntarioRestauranteCosto", siguienteKey: "gOntarioRestauranteSiguiente",
    requiereLocal: true, requiereRestaurante: true,
  },
  {
    id: "grantwatch", nombre: "GrantWatch", tipo: "directorio", ubicacion: "nacional",
    deadline: null, estadoFijo: "vigilar", url: "https://www.grantwatch.com/",
    montoKey: "gGrantwatchMonto", elegibilidadKey: "gGrantwatchElegibilidad", costoKey: "gGrantwatchCosto", siguienteKey: "gGrantwatchSiguiente",
  },
];

/** Estado calculado por fecha: deadline pasado = cerrado; 30 días
 * o menos = cierra pronto; sin deadline = estadoFijo. */
export function estadoGrant(grant: GrantDef, hoy: Date = new Date()): GrantEstado {
  if (grant.deadline) {
    const limite = new Date(`${grant.deadline}T23:59:59`);
    const dias = Math.ceil((limite.getTime() - hoy.getTime()) / 86_400_000);
    if (dias < 0) return "cerrado";
    if (dias <= 30) return "cierraPronto";
    return "abierto";
  }
  return grant.estadoFijo ?? "vigilar";
}

export function diasParaCierre(grant: GrantDef, hoy: Date = new Date()): number | null {
  if (!grant.deadline) return null;
  const limite = new Date(`${grant.deadline}T23:59:59`);
  return Math.ceil((limite.getTime() - hoy.getTime()) / 86_400_000);
}

/** Calendario de cierres: programas con deadline, ordenados. */
export function calendarioCierres(hoy: Date = new Date()): GrantDef[] {
  return GRANTS.filter((g) => g.deadline !== null)
    .filter((g) => (diasParaCierre(g, hoy) ?? -1) >= 0)
    .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""));
}

// --- Verificador de elegibilidad ---

export interface PerfilNegocio {
  estado: "california" | "otro";
  ciudad: "ontario" | "losAngeles" | "otra";
  forProfit: boolean;
  sector: "restaurante" | "retail" | "servicios" | "productos" | "otro";
  localFisico: boolean;
  empleados: number;
  exporta: boolean;
  innovacion: boolean;
  propiedadMujeres50: boolean;
  aniosOperando: number;
}

export type Veredicto = "aplica" | "noAplica" | "vigilar";

export interface ResultadoElegibilidad {
  grant: GrantDef;
  veredicto: Veredicto;
  /** Clave i18n de la razón (r<...>). */
  razonKey: string;
}

export function verificarElegibilidad(
  perfil: PerfilNegocio,
  hoy: Date = new Date(),
): ResultadoElegibilidad[] {
  return GRANTS.map((grant) => {
    const estado = estadoGrant(grant, hoy);
    if (estado === "cerrado") {
      return { grant, veredicto: "noAplica" as const, razonKey: "rCerrado" };
    }
    if (grant.id === "grantwatch") {
      return { grant, veredicto: "noAplica" as const, razonKey: "rDirectorioPago" };
    }
    if (grant.id === "grantsGov") {
      return perfil.forProfit
        ? { grant, veredicto: "vigilar" as const, razonKey: "rPortalOrganizaciones" }
        : { grant, veredicto: "aplica" as const, razonKey: "rPortalNonprofit" };
    }
    if (grant.id === "verizon") {
      return { grant, veredicto: "vigilar" as const, razonKey: "rEntreRondas" };
    }
    if (grant.id === "helloAlice" && perfil.ciudad !== "losAngeles") {
      return { grant, veredicto: "vigilar" as const, razonKey: "rRadarCiudad" };
    }
    if (grant.ubicacion === "california" && perfil.estado !== "california") {
      return { grant, veredicto: "noAplica" as const, razonKey: "rSoloCalifornia" };
    }
    if (grant.ubicacion === "ontario" && perfil.ciudad !== "ontario") {
      return { grant, veredicto: "noAplica" as const, razonKey: "rSoloOntario" };
    }
    if (grant.ubicacion === "losAngeles" && perfil.ciudad !== "losAngeles") {
      return { grant, veredicto: "noAplica" as const, razonKey: "rSoloLosAngeles" };
    }
    if (grant.soloForProfit && !perfil.forProfit) {
      return { grant, veredicto: "noAplica" as const, razonKey: "rSoloForProfit" };
    }
    if (grant.requierePropiedadMujeres && !perfil.propiedadMujeres50) {
      return { grant, veredicto: "noAplica" as const, razonKey: "rPropiedadMujeres" };
    }
    if (grant.requiereLocal && !perfil.localFisico) {
      return { grant, veredicto: "noAplica" as const, razonKey: "rSinLocal" };
    }
    if (grant.requiereRestaurante && perfil.sector !== "restaurante") {
      return { grant, veredicto: "noAplica" as const, razonKey: "rSoloRestaurantes" };
    }
    if (grant.requiereEmpleados && perfil.empleados <= 0) {
      return { grant, veredicto: "noAplica" as const, razonKey: "rSinEmpleados" };
    }
    if (grant.requiereExportar && !perfil.exporta) {
      return { grant, veredicto: "noAplica" as const, razonKey: "rSinExportar" };
    }
    if (grant.requiereInnovacion && !perfil.innovacion) {
      return { grant, veredicto: "noAplica" as const, razonKey: "rSinInnovacion" };
    }
    if (grant.anioMinimo !== undefined && perfil.aniosOperando < grant.anioMinimo) {
      return { grant, veredicto: "noAplica" as const, razonKey: "rAnioMinimo" };
    }
    if (grant.id === "calCompetes" && perfil.empleados <= 0) {
      return { grant, veredicto: "vigilar" as const, razonKey: "rEmpleosNuevos" };
    }
    return { grant, veredicto: "aplica" as const, razonKey: "rCumple" };
  });
}

// --- Calculadoras (matemática visible) ---

export const STEP_PORCENTAJE = 0.75;
export const STEP_TOPE_USD = 10_000;
export const FACADE_TOPE_USD = 25_000;
export const ETP_POR_HORA_USD = 28;

export function calculadoraStep(gastoElegibleUsd: number): {
  reembolso: number;
  tuBolsillo: number;
  topeAlcanzado: boolean;
} {
  const bruto = Math.max(0, gastoElegibleUsd) * STEP_PORCENTAJE;
  const reembolso = Math.min(bruto, STEP_TOPE_USD);
  return {
    reembolso,
    tuBolsillo: Math.max(0, gastoElegibleUsd) - reembolso,
    topeAlcanzado: bruto > STEP_TOPE_USD,
  };
}

export function calculadoraFacade(costoProyectoUsd: number): {
  ciudad: number;
  negocio: number;
  topeAlcanzado: boolean;
} {
  const bruto = Math.max(0, costoProyectoUsd) / 2;
  const ciudad = Math.min(bruto, FACADE_TOPE_USD);
  return {
    ciudad,
    negocio: Math.max(0, costoProyectoUsd) - ciudad,
    topeAlcanzado: bruto > FACADE_TOPE_USD,
  };
}

export function calculadoraEtp(horasPorEmpleado: number, empleados: number): {
  reembolso: number;
  horasTotales: number;
} {
  const horasTotales = Math.max(0, horasPorEmpleado) * Math.max(0, empleados);
  return { reembolso: horasTotales * ETP_POR_HORA_USD, horasTotales };
}
