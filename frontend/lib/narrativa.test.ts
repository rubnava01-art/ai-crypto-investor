// Tests de la narrativa de ecosistema (2026-12-16, propuesta de
// Rubén con veredictos en analisis-narrativa-home-2026-12-16.md):
// pilares una sola vez con marcas INVEST/LEARN/CREATE/MANAGE,
// cifras unificadas reales (33 herramientas), simulación visible en
// una sección + pie legal, bio honesta sin «proyecto unipersonal»,
// página /fundador con credenciales exactas (sin Ingeniería, sin
// Food Handler) y certificados de finalización en toda la Academia.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";
import { HERRAMIENTAS } from "./herramientas";
import { buildCertificateHtml, certificateDateLine, escaparHtml } from "./certificado";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(path.join(FRONTEND, rel), "utf8");

test("pilares una sola vez, con marcas INVEST/LEARN/CREATE/MANAGE e iconos", () => {
  const landing = readSrc("components/Landing.tsx");
  for (const brand of ["l.pillarInvestBrand", "l.pillarLearnBrand", "l.pillarCreateBrand", "l.pillarManageBrand"]) {
    assert.ok(landing.includes(brand), `falta la marca ${brand}`);
  }
  assert.ok(landing.includes("<PillarIcon"), "cada pilar lleva su icono SVG");
  assert.ok(landing.includes('id="pilares"'), "el CTA secundario aterriza en los pilares");
  // Los pilares no se repiten: un solo render de tarjetas de pilar.
  assert.equal(landing.split("pillars.map").length - 1, 1, "los pilares se renderizan una sola vez");
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    assert.equal(dict.landing.pillarInvestBrand, "INVEST", lang);
    assert.equal(dict.landing.pillarLearnBrand, "LEARN", lang);
    assert.equal(dict.landing.pillarCreateBrand, "CREATE", lang);
    assert.equal(dict.landing.pillarManageBrand, "MANAGE", lang);
  }
});

test("cifras unificadas: 33 herramientas reales, sin «28 módulos»", () => {
  assert.equal(HERRAMIENTAS.length, 33);
  const landing = readSrc("components/Landing.tsx");
  assert.ok(
    landing.includes('value: String(HERRAMIENTAS.length), label: l.trustModulesLabel'),
    "la franja de confianza deriva el conteo del catálogo",
  );
  assert.ok(!landing.includes("landingModuleKeys"), "la home ya no muestra el conteo de módulos");
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    assert.ok(!/28/.test(dict.landing.trustModulesLabel), `trustModulesLabel en ${lang} sin cifras viejas`);
    assert.ok(
      /herramientas|tools/i.test(dict.landing.trustModulesLabel),
      `la cifra unificada es herramientas en ${lang}`,
    );
  }
});

test("simulación visible una vez en sección propia + pie legal consolidado", () => {
  const landing = readSrc("components/Landing.tsx");
  assert.ok(landing.includes("l.simSectionTitle") && landing.includes("l.simSectionBody"), "sección transparente de simulación");
  assert.ok(/simulaci|simulation/i.test(dictEs.landing.heroTagline) && /sin dinero real|no real money/i.test(dictEs.landing.heroTagline + dictEn.landing.heroTagline), "la línea de confianza del héroe nombra la simulación sin dinero real");
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    assert.ok(/simulaci|simulation/i.test(dict.landing.simSectionBody), `la sección nombra la simulación en ${lang}`);
    assert.ok(/virtual/i.test(dict.landing.simSectionBody), `dinero virtual explícito en ${lang}`);
    assert.ok(/finalizaci|completion/i.test(dict.footer.disclaimer), `el pie aclara los certificados en ${lang}`);
    assert.ok(/acreditad|accredited/i.test(dict.footer.disclaimer), `el pie niega el título acreditado en ${lang}`);
  }
});

test("bio honesta: sin «proyecto unipersonal» ni equipo inventado en la home", () => {
  const landing = readSrc("components/Landing.tsx");
  assert.ok(!landing.includes("forWhoYes"), "sin sección para quién es/no es en la home");
  assert.ok(!landing.includes("l.howStep2Desc"), "sin explicación de activación en el cierre");
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    const homeCopy = [
      dict.landing.whoStory,
      dict.landing.securityWhoBody,
      dict.landing.faqA5,
      dict.landing.founderCreds,
    ].join(" ");
    assert.ok(!/unipersonal|one-person/i.test(homeCopy), `sin «proyecto unipersonal» en ${lang}`);
    assert.ok(!/equipo de|our team|team of/i.test(homeCopy), `sin equipo inventado en ${lang}`);
    assert.ok(/Rubén Navarrete/.test(homeCopy), `el fundador se nombra en ${lang}`);
  }
});

test("/sobre-el-fundador existe, está en el sitemap y usa credenciales exactas", () => {
  assert.ok(existsSync(path.join(FRONTEND, "app/sobre-el-fundador/page.tsx")), "existe /sobre-el-fundador");
  assert.ok(readSrc("app/sitemap.ts").includes("/sobre-el-fundador"), "el sitemap lista /sobre-el-fundador");
  const footer = readSrc("components/Footer.tsx");
  assert.ok(footer.includes('href="/sobre-el-fundador"'), "el pie enlaza Sobre el fundador");
  const section = readSrc("components/FounderSection.tsx");
  for (const href of [
    "https://issuu.com/utnuniversity/docs/ebook-ii-jornadas-internacionales-u/800",
    "https://issuu.com/utnuniversity/docs/memorias_ii_congreso_modelo_didacti/80",
    "https://issuu.com/utnuniversity/docs/ebook_memorias_del_vi_congreso_redu/50",
    "https://issuu.com/utnuniversity/docs/psicologi_a_-_ii_congreso/60",
  ]) {
    assert.ok(section.includes(href), `publicación enlazada: ${href}`);
  }
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    const all = Object.values(dict.fundador).join(" ");
    assert.ok(/Marketing/.test(all), `Licenciatura en Marketing en ${lang}`);
    assert.ok(/Sistemas Computacionales|Computer Systems/.test(all), `Tecnólogo en Sistemas en ${lang}`);
    assert.ok(!/Ingenier|engineer/i.test(all), `sin mención a Ingeniería en ${lang} (corrección de Rubén)`);
    assert.ok(!/Food Handler|food safety/i.test(all), `sin Food Handler como autoridad en ${lang}`);
    assert.ok(/NEST/.test(all), `fundador de NEST en ${lang}`);
    assert.ok(/Océano del Marketing Digital/.test(all), `libro publicado en ${lang}`);
    assert.ok(/Columbia University/.test(all), `ponencia Columbia en ${lang}`);
    assert.ok(/Portugal/.test(all), `ponencia Portugal en ${lang}`);
    assert.ok(/Partners Academy/.test(all), `diplomado Partners Academy en ${lang}`);
  }
});

test("certificado compartido: escapa HTML y siempre lleva la leyenda honesta", () => {
  assert.equal(escaparHtml('<b>"x"</b>'), "&lt;b&gt;&quot;x&quot;&lt;/b&gt;");
  const html = buildCertificateHtml({
    lang: "es",
    name: '<script>alert(1)</script>',
    courseTitle: "Curso <b>prueba</b>",
    items: ["Módulo 1"],
    dateLine: certificateDateLine("es", dictEs.academy.certDate, new Date("2026-12-16T12:00:00Z")),
    texts: {
      title: dictEs.academy.certTitle,
      grants: dictEs.academy.certGrants,
      completed: dictEs.academy.certCompleted,
      includesLabel: dictEs.academy.certIncludes,
      legend: dictEs.academy.certLegend,
    },
  });
  assert.ok(!html.includes("<script>alert(1)</script>"), "el nombre va escapado");
  assert.ok(html.includes("&lt;script&gt;"), "el nombre escapado sí aparece");
  assert.ok(html.includes("Módulo 1"), "lista el contenido completado");
  assert.ok(html.includes(dictEs.academy.certLegend), "la leyenda honesta viaja en el certificado");
  assert.ok(/No es un título académico acreditado/.test(html), "niega el título acreditado");
});

test("certificados en toda la Academia: sección por curso + explicación", () => {
  const panel = readSrc("components/AcademyPanel.tsx");
  assert.ok(panel.includes("function CertificateSection"), "sección de certificado por curso");
  assert.ok(panel.includes('c.kind !== "diplomado" && <CertificateSection'), "todo curso no-diplomado emite certificado");
  assert.ok(panel.includes("t.academy.certInfoBody"), "la explicación de certificados vive en la Academia");
  assert.ok(panel.includes("buildCertificateHtml"), "usa el constructor compartido");
  const diplomado = readSrc("components/DiplomadoPanel.tsx");
  assert.ok(diplomado.includes("buildCertificateHtml"), "el Diplomado usa el mismo constructor");
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    for (const key of ["certInfoTitle", "certInfoBody", "certSectionTitle", "certConfirmLabel", "certGenerate", "certLegend"]) {
      assert.ok(typeof dict.academy[key] === "string" && dict.academy[key].trim() !== "", `falta academy.${key} en ${lang}`);
    }
    assert.ok(/no promete empleo|does not promise employment/i.test(dict.academy.certLegend), `leyenda sin promesas en ${lang}`);
  }
});

test("claves nuevas de la narrativa en es y en, sin promesas de ingresos", () => {
  const banned = /ganar[aá]s|dinero seguro|rentabilidad garantizada|ingresos garantizados|guaranteed (income|profits)/i;
  const keys = [
    "heroTagline", "ctaExplore", "brandTagline", "pillarsCta", "methodIntro",
    "methodStep1Title", "methodStep2Title", "methodStep3Title", "methodStep4Title",
    "techTitle", "techIntro", "simSectionTitle", "simSectionBody",
    "academiaPathTitle", "academiaPathDesc", "platformPathTitle", "platformPathDesc",
    "founderTitle", "founderKicker", "founderRole", "founderCreds", "founderQuote", "founderCta",
    "finalSteps", "finalWelcome", "heroArtAlt",
  ];
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    for (const key of keys) {
      const value = dict.landing[key];
      assert.ok(typeof value === "string" && value.trim() !== "", `falta landing.${key} en ${lang}`);
      assert.ok(!banned.test(value), `landing.${key} en ${lang} promete de más`);
    }
    assert.ok(typeof dict.footer.founder === "string" && dict.footer.founder.trim() !== "", `falta footer.founder en ${lang}`);
    for (const key of ["pageMetaTitle", "title", "role", "edu1Title", "pubTitle", "expTitle", "ctaPrimary"]) {
      assert.ok(typeof dict.fundador[key] === "string" && dict.fundador[key].trim() !== "", `falta fundador.${key} en ${lang}`);
    }
  }
});

test("arte de héroe ligero y con variante móvil en public/", () => {
  for (const file of ["public/hero-grow.webp", "public/hero-grow-sm.webp", "public/fundador-grow.webp"]) {
    assert.ok(existsSync(path.join(FRONTEND, file)), `existe ${file}`);
  }
  const landing = readSrc("components/Landing.tsx");
  assert.ok(landing.includes('bgImage={{ src: "/hero-grow.webp"'), "el héroe usa el arte de Canva");
  assert.ok(landing.includes('loading="lazy"'), "el visual del fundador carga diferido");
});
