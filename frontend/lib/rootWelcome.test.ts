// Tests de la bienvenida inmediata de la raíz (2026-12-15): el
// primer pintado de / debe ser la bienvenida pública —marca, titular
// y CTA en el HTML inicial— también con cookie de sesión, y la
// sesión se confirma tras hidratar sin tapar la pantalla con un
// "Cargando…" vacío (el "ahora no sale nada" del iPhone de Rubén).
// Sin harness de render en este repo: se verifica el cableado en el
// fuente, como session.test.ts.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(path.join(FRONTEND, rel), "utf8");

test("RootGate arranca en la bienvenida, sin estado inicial por cookie", () => {
  const src = readSrc("components/RootGate.tsx");
  assert.ok(
    src.includes("useState(false)"),
    "el estado inicial debe ser la bienvenida para que el HTML inicial la traiga",
  );
  assert.ok(
    !src.includes("useState(serverHasSession)"),
    "la cookie ya no decide el primer render",
  );
  assert.ok(
    !src.includes("serverHasSession"),
    "la puerta ya no recibe la decisión del servidor por cookie",
  );
  assert.ok(
    src.includes("if (showDashboard)") && src.includes("return <>{landing}</>;"),
    "sin sesión confirmada se devuelve la bienvenida; con sesión, el dashboard",
  );
});

test("la sesión se confirma tras hidratar y el invitado sigue yendo a /inicio", () => {
  const src = readSrc("components/RootGate.tsx");
  assert.ok(
    src.includes("setShowDashboard(!!getToken() && !isGuest())"),
    "con token de cuenta se cambia al dashboard diferido",
  );
  assert.ok(src.includes('router.replace("/inicio")'), "el invitado sigue yendo a /inicio");
  assert.ok(
    src.includes('dynamic(() => import("./DashboardPage"), {') &&
      src.includes("loading: () => <DashboardSkeleton />"),
    "el skeleton solo cubre la carga del chunk ya con sesión confirmada",
  );
});

test("la raíz de servidor sirve la bienvenida sin leer cookies", () => {
  const src = readSrc("app/page.tsx");
  assert.ok(!src.includes("cookies()"), "la raíz ya no lee la cookie marcadora");
  assert.ok(!src.includes("serverHasSession"), "la raíz ya no pasa la decisión por cookie");
  assert.ok(
    src.includes("<RootGate landing={<Landing />} />"),
    "la raíz sirve la Landing dentro de la puerta",
  );
  assert.ok(src.includes("application/ld+json"), "la raíz trae JSON-LD (SEO 2026-12-16)");
  assert.ok(!/aggregateRating|reviewCount/.test(src), "JSON-LD sin ratings ni reseñas inventadas");
});

test("la bienvenida trae marca, titular y ambos CTA en el héroe", () => {
  const landing = readSrc("components/Landing.tsx");
  assert.ok(landing.includes("eyebrow={l.eyebrow}"), "el héroe muestra la bienvenida de marca");
  assert.ok(landing.includes("title={l.title}"), "el héroe muestra el titular principal");
  assert.ok(landing.includes("subtitle={l.subtitle}"), "el héroe muestra el subtítulo");
  assert.ok(
    landing.includes('primaryHref="/login?mode=register"'),
    "el CTA principal lleva a registro",
  );
  // Narrativa 2026-12-16: un CTA principal y uno secundario
  // («Explorar la plataforma» → pilares); la prueba sin registro de
  // 15 min se conserva en la home como acción menor bajo el héroe.
  assert.ok(
    landing.includes('secondaryHref="/estudiar/diplomado/muestra?code=MUESTRA2026"'),
    "el CTA secundario explora la plataforma (pilares)",
  );
  assert.ok(
    !landing.includes('<GuestTrialButton variant="link" />'),
    "la prueba sin registro sigue en la home como enlace de texto",
  );
  assert.ok(landing.includes("tryLine={l.tryLine}"), "la línea de prueba honesta se mantiene");
});

test("los CTA del héroe quedan en la primera pantalla móvil (390px)", () => {
  const hero = readSrc("components/Hero.tsx");
  assert.ok(
    hero.includes("py-7 sm:py-16"),
    "el héroe reduce su aire superior en móvil para que los CTA entren sin scroll (recorte 2026-12-17: py-8→py-7 sube el CTA; ronda 3 2026-12-18: escritorio py-20→py-16, composición más limpia sin bajar el CTA móvil)",
  );
  assert.ok(
    hero.includes("mt-7 flex flex-wrap gap-3"),
    "los CTA mantienen su aire unificado tras la pastilla de confianza (ronda 3 2026-12-18)",
  );
  assert.ok(
    hero.includes("fintech-btn-primary w-full justify-center sm:w-auto"),
    "en móvil el CTA principal va a ancho completo, visible y tocable",
  );
});

test("ninguna capa a pantalla completa tapa la bienvenida antes de hidratar", () => {
  const layout = readSrc("app/layout.tsx");
  assert.ok(!layout.includes("<BootShell"), "el layout ya no monta la pantalla de arranque");
  const boot = readSrc("components/BootShell.tsx");
  assert.ok(boot.includes("return null;"), "BootShell quedó retirado como no-op");
  assert.ok(
    !boot.includes('position: "fixed"') && !boot.includes("zIndex: 9999"),
    "ya no existe el overlay fijo a pantalla completa que tapaba el HTML inicial",
  );
});

test("el copy de bienvenida y prueba es honesto en es/en", () => {
  const es = readSrc("lib/i18n/es-core.ts");
  const en = readSrc("lib/i18n/en.ts");
  // Recorte 2026-12-17 noche («quita mucho texto»): bienvenida y
  // línea de prueba más cortas, mismo significado honesto (la
  // prueba empieza al registrarse y existe la opción sin registro).
  assert.ok(es.includes('"eyebrow": "Gestión profesional con IA"'));
  assert.ok(en.includes('eyebrow: "Professional management with AI"'));
  assert.ok(es.includes('"ctaStartFree": "Empieza 14 días gratis"'));
  assert.ok(en.includes('ctaStartFree: "Start 14 days free"'));
  // Master 2026-12-18: misma línea honesta, más corta (la prueba
  // empieza al registrarse y existe la opción sin registro).
  assert.ok(es.includes("Prueba de 14 días sin cobro automático."));
  assert.ok(en.includes("14-day trial with no automatic charge."));
  assert.ok(es.includes("Sin tarjeta · Sin cobro automático · Simulación, sin dinero real"));
  assert.ok(en.includes("No card · No automatic charge · Simulation, no real money"));
});
