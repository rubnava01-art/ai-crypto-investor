// Tests de cabeceras de seguridad (Nukitch 2026-12-20).
// La regla global bloquea la cámara en todo el sitio; solo la ruta del
// Mapa de calor publicitario la permite (mismo origen, tras el
// consentimiento explícito de CameraMode.tsx). La CSP report-only
// declara el CDN de MediaPipe que esa herramienta carga.
import test from "node:test";
import assert from "node:assert/strict";

interface HeaderEntry {
  source: string;
  headers: { key: string; value: string }[];
}
interface NextConfigLike {
  headers: () => Promise<HeaderEntry[]>;
}

const config = (await import("../next.config.mjs")).default as unknown as NextConfigLike;
const entries = await config.headers();

function headerValue(source: string, key: string): string | undefined {
  const entry = entries.find((e) => e.source === source);
  return entry?.headers.find((h) => h.key === key)?.value;
}

test("la regla global mantiene la cámara bloqueada", () => {
  const pp = headerValue("/:path*", "Permissions-Policy");
  assert.ok(pp, "falta Permissions-Policy global");
  assert.match(pp, /camera=\(\)/);
  assert.match(pp, /microphone=\(\)/);
  assert.match(pp, /geolocation=\(\)/);
});

test("solo el Mapa de calor permite la cámara, mismo origen", () => {
  const pp = headerValue("/herramientas/mapa-calor-publicitario", "Permissions-Policy");
  assert.ok(pp, "falta Permissions-Policy del Mapa de calor");
  assert.match(pp, /camera=\(self\)/);
  assert.match(pp, /microphone=\(\)/);
  assert.match(pp, /geolocation=\(\)/);
  const cameraAllowed = entries.filter((e) =>
    e.headers.some((h) => h.key === "Permissions-Policy" && h.value.includes("camera=(self)")),
  );
  assert.equal(cameraAllowed.length, 1);
  assert.equal(cameraAllowed[0].source, "/herramientas/mapa-calor-publicitario");
});

test("HSTS con preload sigue en la regla global", () => {
  const hsts = headerValue("/:path*", "Strict-Transport-Security");
  assert.equal(hsts, "max-age=63072000; includeSubDomains; preload");
});

test("la CSP report-only declara el CDN de MediaPipe y mantiene object-src/base-uri", () => {
  const csp = headerValue("/:path*", "Content-Security-Policy-Report-Only");
  assert.ok(csp, "falta CSP report-only");
  assert.match(csp, /script-src[^;]*https:\/\/cdn\.jsdelivr\.net/);
  assert.match(csp, /connect-src[^;]*https:\/\/storage\.googleapis\.com/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
});
