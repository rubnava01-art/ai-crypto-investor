// Herramientas nuevas 2026-12-11 (orden de Rubén: «dale más
// herramientas»): cinco utilidades 100 % navegador para emprendedores
// y vendedores — precio de venta con margen y comisiones, enlace de
// WhatsApp con mensaje, contador de caracteres y hashtags, punto de
// equilibrio y descuento con precio final.
//
// Módulo PURO (sin React): lo consumen los paneles
// components/<Herramienta>Panel.tsx y el test
// lib/herramientasNuevas.test.ts. Regla de honestidad de la casa:
// ningún dato inventado — comisiones, márgenes, impuestos y límites
// los escribe el usuario; aquí solo hay aritmética sobre sus números.
// Cada función valida y devuelve { ok: false, error } con un código
// que el panel traduce; nunca un resultado silencioso ni infinito.

export type Resultado<T> = { ok: true; valor: T } | { ok: false; error: string };

const MAX_MONTO = 1e12;

function montoValido(n: number): boolean {
  return Number.isFinite(n) && n >= 0 && n <= MAX_MONTO;
}

// ---------------------------------------------------------------------
// 1) Precio de venta con margen y comisiones.
// El vendedor escribe costo, envío que paga él, la comisión % de su
// plataforma (eBay, Hotmart, PayPal…: la que aplique, sin tasas
// precargadas) y el margen % que quiere ganar SOBRE su costo total.
// precio = (costo + envío) × (1 + margen/100) / (1 − comisión/100),
// de modo que tras la comisión recibe costo + envío + ganancia.
export interface PrecioVenta {
  precio: number;
  comision: number;
  ganancia: number;
  recibe: number;
}

export function precioVenta(
  costo: number,
  envio: number,
  comisionPct: number,
  margenPct: number,
): Resultado<PrecioVenta> {
  if (!montoValido(costo) || !montoValido(envio)) return { ok: false, error: "monto" };
  if (costo + envio <= 0) return { ok: false, error: "costoCero" };
  if (!Number.isFinite(comisionPct) || comisionPct < 0 || comisionPct >= 100) {
    return { ok: false, error: "comision" };
  }
  if (!Number.isFinite(margenPct) || margenPct < 0 || margenPct > 10000) {
    return { ok: false, error: "margen" };
  }
  const base = costo + envio;
  const ganancia = base * (margenPct / 100);
  const recibe = base + ganancia;
  const precio = recibe / (1 - comisionPct / 100);
  if (!Number.isFinite(precio)) return { ok: false, error: "monto" };
  return {
    ok: true,
    valor: { precio, comision: precio - recibe, ganancia, recibe },
  };
}

// ---------------------------------------------------------------------
// 2) Punto de equilibrio: unidades al mes para cubrir los costos
// fijos con el margen de contribución (precio − costo variable).
// Si el margen de contribución es ≤ 0 nunca se equilibra: se dice.
export interface PuntoEquilibrio {
  unidades: number;
  ingreso: number;
  margenUnidad: number;
}

export function puntoEquilibrio(
  costosFijos: number,
  precioUnidad: number,
  costoVariable: number,
): Resultado<PuntoEquilibrio> {
  if (!montoValido(costosFijos) || !montoValido(costoVariable)) {
    return { ok: false, error: "monto" };
  }
  if (!montoValido(precioUnidad) || precioUnidad <= 0) {
    return { ok: false, error: "precio" };
  }
  const margenUnidad = precioUnidad - costoVariable;
  if (margenUnidad <= 0) return { ok: false, error: "sinMargen" };
  const unidades = Math.ceil(costosFijos / margenUnidad);
  return {
    ok: true,
    valor: { unidades, ingreso: unidades * precioUnidad, margenUnidad },
  };
}

// ---------------------------------------------------------------------
// 3) Descuento y precio final, con impuesto opcional que escribe el
// usuario (vacío = 0 en el panel; aquí llega ya como número).
export interface Descuento {
  precioFinal: number;
  ahorro: number;
  impuesto: number;
  total: number;
}

export function descuento(
  precio: number,
  descuentoPct: number,
  impuestoPct: number,
): Resultado<Descuento> {
  if (!montoValido(precio)) return { ok: false, error: "monto" };
  if (!Number.isFinite(descuentoPct) || descuentoPct < 0 || descuentoPct > 100) {
    return { ok: false, error: "descuento" };
  }
  if (!Number.isFinite(impuestoPct) || impuestoPct < 0 || impuestoPct > 100) {
    return { ok: false, error: "impuesto" };
  }
  const precioFinal = precio * (1 - descuentoPct / 100);
  const impuesto = precioFinal * (impuestoPct / 100);
  return {
    ok: true,
    valor: {
      precioFinal,
      ahorro: precio - precioFinal,
      impuesto,
      total: precioFinal + impuesto,
    },
  };
}

// ---------------------------------------------------------------------
// 4) Enlace de WhatsApp (wa.me) con mensaje prellenado. El número lo
// escribe el usuario con código de país; se limpian +, espacios,
// guiones y paréntesis. E.164 admite hasta 15 dígitos; menos de 7 no
// es un número marcable con código de país.
export function enlaceWhatsApp(telefono: string, mensaje: string): Resultado<string> {
  const digitos = (telefono || "").replace(/\D/g, "");
  if (digitos.length < 7 || digitos.length > 15) {
    return { ok: false, error: "telefono" };
  }
  const base = `https://wa.me/${digitos}`;
  const texto = (mensaje || "").trim();
  return { ok: true, valor: texto ? `${base}?text=${encodeURIComponent(texto)}` : base };
}

// ---------------------------------------------------------------------
// 5) Contador de texto para redes: caracteres (con y sin espacios),
// palabras, líneas, hashtags y menciones detectados. Los límites por
// red viven en el panel como referencia etiquetada, no aquí.
export interface ConteoTexto {
  caracteres: number;
  sinEspacios: number;
  palabras: number;
  lineas: number;
  hashtags: string[];
  menciones: string[];
}

export function contarTexto(texto: string): ConteoTexto {
  const t = texto || "";
  const palabras = t.trim() ? t.trim().split(/\s+/).length : 0;
  const hashtags = Array.from(
    new Set((t.match(/#[\p{L}\p{N}_]+/gu) || []).map((h) => h.toLowerCase())),
  );
  const menciones = Array.from(
    new Set((t.match(/@[\p{L}\p{N}_.]+/gu) || []).map((m) => m.toLowerCase())),
  );
  return {
    caracteres: Array.from(t).length,
    sinEspacios: Array.from(t.replace(/\s/g, "")).length,
    palabras,
    lineas: t ? t.split(/\r\n|\r|\n/).length : 0,
    hashtags,
    menciones,
  };
}
