// Certificado profesional verificable (2026-12-21): diseño con
// banda azul marino, logos NEST/RIV Goods, sello, firma y bloque de
// verificación con QR; la vista previa admin va marcada y nunca
// finge una emisión real.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCertificateHtml, certificateDateLine, qrSvgPara } from "./certificado";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const readSrc = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const textos = {
  title: dictEs.academy.certTitle,
  grants: dictEs.academy.certGrants,
  completed: dictEs.academy.certCompleted,
  includesLabel: dictEs.academy.certIncludes,
  legend: dictEs.academy.certLegend,
  founderRole: dictEs.academy.certFounderRole,
  verifyLabel: dictEs.academy.certVerifyLabel,
  verifyIdLabel: dictEs.academy.certVerifyIdLabel,
  previewWatermark: dictEs.academy.certPreviewWatermark,
  previewNote: dictEs.academy.certPreviewNote,
};

test("certificado profesional: banda, logos, sello y firma presentes", () => {
  const html = buildCertificateHtml({
    lang: "es",
    name: "Alumna Ejemplo",
    courseTitle: "Diplomado de Inteligencia Artificial",
    items: ["Módulo 1"],
    dateLine: certificateDateLine("es", dictEs.academy.certDate, new Date("2026-12-21T12:00:00Z")),
    texts: textos,
    assetBase: "https://crypto-investor-web.onrender.com",
  });
  assert.ok(html.includes("Grow Business Platform"), "marca en la banda");
  assert.ok(html.includes('aria-label="NEST"'), "logo NEST en línea");
  assert.ok(html.includes("/riv-goods-logo.webp"), "logo RIV Goods del propio origen");
  assert.ok(html.includes("GROW"), "sello GROW");
  assert.ok(html.includes("Rubén Navarrete"), "firma del fundador");
  assert.ok(html.includes(dictEs.academy.certFounderRole), "rol del fundador");
  assert.ok(html.includes("@page"), "impresión con página definida");
  assert.ok(html.includes("print-color-adjust: exact"), "colores exactos al imprimir");
  assert.ok(!html.includes('class="marca-agua"'), "sin marca de agua en certificado real");
});

test("verificación: el QR y el ID apuntan a /verificar/[id]", async () => {
  const url = "https://crypto-investor-web.onrender.com/verificar/GROW-IA-2026-ABC234";
  const qrSvg = await qrSvgPara(url);
  assert.ok(qrSvg.includes("<svg"), "el QR se genera como SVG");
  const html = buildCertificateHtml({
    lang: "es",
    name: "Alumna Ejemplo",
    courseTitle: "Diplomado de Inteligencia Artificial",
    dateLine: certificateDateLine("es", dictEs.academy.certDate, new Date("2026-12-21T12:00:00Z")),
    texts: textos,
    verification: { publicId: "GROW-IA-2026-ABC234", verifyUrl: url, qrSvg },
    assetBase: "https://crypto-investor-web.onrender.com",
  });
  assert.ok(html.includes("GROW-IA-2026-ABC234"), "ID visible en el certificado");
  assert.ok(html.includes("crypto-investor-web.onrender.com/verificar/GROW-IA-2026-ABC234"), "URL de verificación visible");
  assert.ok(html.includes(qrSvg), "QR incrustado");
});

test("vista previa admin: marca de agua y QR de ejemplo no verificable", async () => {
  const url = "https://crypto-investor-web.onrender.com/verificar/GROW-IA-2026-EJEMPLO";
  const qrSvg = await qrSvgPara(url);
  const html = buildCertificateHtml({
    lang: "es",
    name: "Rubén Navarrete",
    courseTitle: "Diplomado de Inteligencia Artificial",
    dateLine: certificateDateLine("es", dictEs.academy.certDate, new Date("2026-12-21T12:00:00Z")),
    texts: textos,
    verification: { publicId: "GROW-IA-2026-EJEMPLO", verifyUrl: url, qrSvg, preview: true },
    assetBase: "https://crypto-investor-web.onrender.com",
  });
  assert.ok(html.includes('class="marca-agua"'), "marca de agua de vista previa");
  assert.ok(html.includes(dictEs.academy.certPreviewWatermark), "texto VISTA PREVIA");
  assert.ok(html.includes(dictEs.academy.certPreviewNote), "nota de ejemplo no verificable");
});

test("emisión real cableada: Diplomado emite, admin no; verificar es público", () => {
  const diplomado = readSrc("components/DiplomadoPanel.tsx");
  assert.ok(diplomado.includes("emitirCertificado"), "el Diplomado emite en el servidor");
  assert.ok(diplomado.includes("preview: true"), "la vista previa admin marca preview");
  assert.ok(diplomado.includes("sincronizarProgreso"), "sincroniza el progreso al servidor antes de emitir");
  assert.ok(diplomado.includes("marcarProgreso"), "marca cada lección en el servidor");
  const academia = readSrc("components/AcademyPanel.tsx");
  assert.ok(academia.includes("academia:${course.slug}"), "la Academia emite por curso");
  assert.ok(academia.includes("marcarProgreso"), "la Academia registra la atestación en servidor");
  const verificar = readSrc("components/VerificarCertificado.tsx");
  assert.ok(verificar.includes("verificarCertificado"), "la página pública verifica por ID");
  const admin = readSrc("components/AdminMapaPanel.tsx");
  assert.ok(admin.includes("revocarCertificado"), "el admin puede revocar");
  assert.ok(admin.includes("listarCertificados"), "el admin ve el registro");
});

test("i18n: claves de verificación presentes en es y en", () => {
  for (const dict of [dictEs, dictEn]) {
    assert.ok(dict.academy.certVerifyLabel, "certVerifyLabel");
    assert.ok(dict.academy.certPreviewWatermark, "certPreviewWatermark");
    assert.ok(dict.diplomado.certEmitido, "diplomado certEmitido");
    assert.ok(dict.dashboard.adminCertsTitulo, "adminCertsTitulo");
    assert.ok(dict.verificarCert.titulo, "verificarCert titulo");
    assert.ok(dict.verificarCert.validoTitulo, "verificarCert valido");
    assert.ok(dict.verificarCert.revocadoTitulo, "verificarCert revocado");
    assert.ok(dict.verificarCert.noEncontradoTitulo, "verificarCert no encontrado");
  }
});
