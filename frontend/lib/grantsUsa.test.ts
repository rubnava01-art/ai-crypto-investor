// Grants USA (2026-12-20): verificador de elegibilidad,
// calculadora STEP/Façade/ETP y estados por fecha.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";
import {
  GRANTS,
  calculadoraEtp,
  calculadoraFacade,
  calculadoraStep,
  calendarioCierres,
  estadoGrant,
  verificarElegibilidad,
  type PerfilNegocio,
} from "./grantsUsa";

const HOY = new Date("2026-12-20T12:00:00");

const base: PerfilNegocio = {
  estado: "california",
  ciudad: "ontario",
  forProfit: true,
  sector: "servicios",
  localFisico: false,
  empleados: 0,
  exporta: false,
  innovacion: false,
  propiedadMujeres50: false,
  aniosOperando: 2,
};

function veredicto(perfil: PerfilNegocio, id: string) {
  return verificarElegibilidad(perfil, HOY).find((r) => r.grant.id === id);
}

test("negocio en Ontario con local: Façade aplica; sin local no", () => {
  const conLocal = { ...base, localFisico: true };
  assert.equal(veredicto(conLocal, "facade")?.veredicto, "aplica");
  assert.equal(veredicto(base, "facade")?.veredicto, "noAplica");
  assert.equal(veredicto(base, "facade")?.razonKey, "rSinLocal");
});

test("exportador en CA con 1+ año: STEP aplica; sin exportar no", () => {
  assert.equal(veredicto({ ...base, exporta: true }, "step")?.veredicto, "aplica");
  assert.equal(veredicto(base, "step")?.veredicto, "noAplica");
  assert.equal(veredicto(base, "step")?.razonKey, "rSinExportar");
  assert.equal(
    veredicto({ ...base, exporta: true, aniosOperando: 0 }, "step")?.razonKey,
    "rAnioMinimo",
  );
});

test("sin empleados: ETP no aplica; con empleados aplica", () => {
  assert.equal(veredicto(base, "etp")?.veredicto, "noAplica");
  assert.equal(veredicto(base, "etp")?.razonKey, "rSinEmpleados");
  assert.equal(veredicto({ ...base, empleados: 3 }, "etp")?.veredicto, "aplica");
});

test("propiedad de mujeres decide IFundWomen y Amber", () => {
  assert.equal(veredicto(base, "amber")?.veredicto, "noAplica");
  assert.equal(veredicto(base, "amber")?.razonKey, "rPropiedadMujeres");
  const conPropiedad = { ...base, propiedadMujeres50: true };
  assert.equal(veredicto(conPropiedad, "amber")?.veredicto, "aplica");
  assert.equal(veredicto(conPropiedad, "ifundwomen")?.veredicto, "aplica");
});

test("fuera de California: STEP y ETP no aplican; NASE sí", () => {
  const tx = { ...base, estado: "otro" as const, ciudad: "otra" as const, exporta: true, empleados: 5 };
  assert.equal(veredicto(tx, "step")?.razonKey, "rSoloCalifornia");
  assert.equal(veredicto(tx, "etp")?.razonKey, "rSoloCalifornia");
  assert.equal(veredicto(tx, "nase")?.veredicto, "aplica");
});

test("restaurante en Ontario con local: préstamo perdonable aplica", () => {
  const rest = { ...base, sector: "restaurante" as const, localFisico: true };
  assert.equal(veredicto(rest, "ontarioRestaurante")?.veredicto, "aplica");
  assert.equal(veredicto(base, "ontarioRestaurante")?.veredicto, "noAplica");
});

test("Verizon entre rondas y GrantWatch nunca aplica", () => {
  assert.equal(veredicto(base, "verizon")?.veredicto, "vigilar");
  assert.equal(veredicto(base, "grantwatch")?.veredicto, "noAplica");
  assert.equal(veredicto(base, "grantwatch")?.razonKey, "rDirectorioPago");
});

test("calculadora STEP: 75% de $8,000 = $6,000 y tope $10,000", () => {
  assert.deepEqual(calculadoraStep(8000), { reembolso: 6000, tuBolsillo: 2000, topeAlcanzado: false });
  const tope = calculadoraStep(20000);
  assert.equal(tope.reembolso, 10000);
  assert.equal(tope.tuBolsillo, 10000);
  assert.equal(tope.topeAlcanzado, true);
});

test("calculadora Façade: match 1:1 con tope $25,000", () => {
  assert.deepEqual(calculadoraFacade(50000), { ciudad: 25000, negocio: 25000, topeAlcanzado: false });
  assert.deepEqual(calculadoraFacade(30000), { ciudad: 15000, negocio: 15000, topeAlcanzado: false });
  const tope = calculadoraFacade(80000);
  assert.equal(tope.ciudad, 25000);
  assert.equal(tope.negocio, 55000);
  assert.equal(tope.topeAlcanzado, true);
});

test("calculadora ETP: $28 × horas × empleados", () => {
  assert.deepEqual(calculadoraEtp(40, 5), { reembolso: 5600, horasTotales: 200 });
  assert.deepEqual(calculadoraEtp(0, 5), { reembolso: 0, horasTotales: 0 });
});

test("estados por fecha: NASE cierra pronto, Verizon entre rondas", () => {
  const nase = GRANTS.find((g) => g.id === "nase");
  assert.ok(nase);
  assert.equal(estadoGrant(nase, HOY), "cierraPronto");
  assert.equal(estadoGrant(nase, new Date("2027-01-05T12:00:00")), "cerrado");
  const verizon = GRANTS.find((g) => g.id === "verizon");
  assert.ok(verizon);
  assert.equal(estadoGrant(verizon, HOY), "entreRondas");
});

test("calendario ordenado y sin vencidos", () => {
  const cal = calendarioCierres(HOY);
  assert.ok(cal.length >= 5);
  assert.equal(cal[0]?.id, "helloAlice");
  const fechas = cal.map((g) => g.deadline ?? "");
  assert.deepEqual(fechas, [...fechas].sort());
});

test("cada programa tiene textos es/en y fuente https", () => {
  for (const grant of GRANTS) {
    assert.ok(grant.url.startsWith("https://"), `${grant.id}: url no https`);
    for (const dict of [dictEs, dictEn]) {
      for (const key of [grant.montoKey, grant.elegibilidadKey, grant.costoKey, grant.siguienteKey]) {
        const texto = dict.grantsUsa[key];
        assert.ok(typeof texto === "string" && texto.trim() !== "", `${grant.id}: falta grantsUsa.${key}`);
      }
    }
  }
});

test("ningún texto promete dinero garantizado", () => {
  const prohibido = /dinero garantizado|premio garantizado|garantizamos|100\s?% gratis/i;
  for (const dict of [dictEs, dictEn]) {
    for (const [key, texto] of Object.entries(dict.grantsUsa)) {
      // Las negaciones honestas («sin promesas de dinero
      // garantizado», «nadie puede garantizarte») son lo contrario
      // de una promesa: se excluyen.
      if (/sin promesas|no garantiza|nadie puede garantizar|no guarantees|nobody can guarantee/i.test(texto)) continue;
      assert.ok(!prohibido.test(texto), `grantsUsa.${key}: promesa no permitida`);
    }
  }
});
