// Captación UTM (2026-12-17): parseo y serialización puros. La
// captura first-touch en sessionStorage se prueba en el navegador;
// aquí se fija el contrato de normalización que comparte con el
// validador del backend (minúsculas, strip, tope 120, vacío = fuera).
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseUtm, utmToQuery } from "./utm";

describe("parseUtm", () => {
  it("extrae las cinco claves conocidas y normaliza", () => {
    const utm = parseUtm(
      "?utm_source=Instagram&utm_medium=ManyChat&utm_campaign=Diplomado-Dic&utm_content=reel-3&utm_term=IA",
    );
    assert.deepEqual(utm, {
      utm_source: "instagram",
      utm_medium: "manychat",
      utm_campaign: "diplomado-dic",
      utm_content: "reel-3",
      utm_term: "ia",
    });
  });

  it("ignora claves desconocidas, vacíos y query sin UTM", () => {
    assert.deepEqual(parseUtm("?plan=esencial&utm_source=%20%20"), {});
    assert.deepEqual(parseUtm(""), {});
    assert.deepEqual(parseUtm("?fbclid=abc"), {});
  });

  it("recorta valores larguísimos a 120 caracteres", () => {
    const utm = parseUtm(`?utm_campaign=${"x".repeat(300)}`);
    assert.equal(utm.utm_campaign?.length, 120);
  });

  it("acepta la query sin signo de interrogación", () => {
    assert.deepEqual(parseUtm("utm_source=instagram"), {
      utm_source: "instagram",
    });
  });
});

describe("utmToQuery", () => {
  it("serializa solo las claves presentes, en orden estable", () => {
    assert.equal(
      utmToQuery({ utm_campaign: "diplomado-dic", utm_source: "instagram" }),
      "utm_source=instagram&utm_campaign=diplomado-dic",
    );
    assert.equal(utmToQuery({}), "");
  });
});
