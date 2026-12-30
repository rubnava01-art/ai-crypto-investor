import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  calcularLlamadas, mensajesResenas, revisarEnlaceResena,
  enlaceWhatsApp, enlaceSms, telefonoDigitos,
} from "./llamadasResenas";
import { HERRAMIENTAS } from "./herramientas";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("escenario: 10 perdidas/semana, 30% responde, 30% cierra, ticket $150", () => {
  const r = calcularLlamadas({
    llamadasPerdidasSemana: 10, respuestaPct: 30, cierrePct: 30,
    ticketPromedio: 150, costoMensualComparar: 197,
  });
  assert.ok(Math.abs(r.respuestasMes - 12.99) < 0.01);
  assert.ok(Math.abs(r.clientesMes - 3.897) < 0.01);
  assert.ok(Math.abs(r.ingresoEscenarioMes - 584.55) < 0.5);
  assert.equal(r.clientesParaCubrir, 2);
});

test("sin ticket no hay clientes para cubrir; porcentajes se acotan", () => {
  const r = calcularLlamadas({
    llamadasPerdidasSemana: 5, respuestaPct: 500, cierrePct: -3,
    ticketPromedio: 0, costoMensualComparar: 197,
  });
  assert.equal(r.clientesParaCubrir, null);
  assert.equal(r.clientesMes, 0);
});

test("enlace de reseña: google / otro / inválido / vacío", () => {
  assert.equal(revisarEnlaceResena("https://g.page/r/abc/review"), "google");
  assert.equal(revisarEnlaceResena("https://www.google.com/maps/place/x"), "google");
  assert.equal(revisarEnlaceResena("https://example.com/resenas"), "otro");
  assert.equal(revisarEnlaceResena("http://g.page/r/abc"), "invalido");
  assert.equal(revisarEnlaceResena("no-es-url"), "invalido");
  assert.equal(revisarEnlaceResena(""), "vacio");
});

test("mensajes ES/EN con negocio, cliente y enlace; sin inventar enlace", () => {
  const es = mensajesResenas("es", {
    negocio: "Taller Ruiz", cliente: "María", servicio: "frenos",
    enlaceResena: "https://g.page/r/abc/review",
  });
  assert.ok(es.llamadaPerdida.includes("Taller Ruiz"));
  assert.ok(es.resena.includes("https://g.page/r/abc/review"));
  const sin = mensajesResenas("en", { negocio: "", cliente: "", servicio: "", enlaceResena: "" });
  assert.ok(sin.resena.includes("[paste your Google review link]"));
});

test("teléfono: 10 dígitos asume USA; WhatsApp/SMS solo con número válido", () => {
  assert.equal(telefonoDigitos("(909) 555-0123"), "19095550123");
  assert.equal(telefonoDigitos("123"), "");
  assert.ok(enlaceWhatsApp("9095550123", "Hola")?.startsWith("https://wa.me/19095550123?text="));
  assert.ok(enlaceSms("9095550123", "Hola")?.startsWith("sms:+19095550123?&body="));
  assert.equal(enlaceWhatsApp("", "Hola"), null);
});

test("cableado honesto: catálogo, ruta, sitemap, sin Twilio/Square falsos", () => {
  assert.equal(HERRAMIENTAS.length, 43);
  const tool = HERRAMIENTAS.find((t) => t.id === "llamadasResenas");
  assert.equal(tool?.href, "/herramientas/llamadas-resenas");
  assert.equal(tool?.free, true);
  assert.ok(existsSync(path.join(FRONTEND, "app/herramientas/llamadas-resenas/page.tsx")));
  const panel = readFileSync(path.join(FRONTEND, "components/LlamadasResenasPanel.tsx"), "utf8");
  assert.ok(!panel.includes("NEXT_PUBLIC_SQUARE"), "sin checkout Square falso");
  assert.ok(!/fetch\(/.test(panel), "sin envío a servidor");
  assert.ok(dictEs.llamadasResenas.honestoDesc.includes("no envía SMS sola"));
  assert.ok(dictEn.llamadasResenas.honestoDesc.includes("does not send SMS"));
  const config = readFileSync(path.join(FRONTEND, "next.config.mjs"), "utf8");
  assert.ok(config.includes('source: "/resenas"'));
});
