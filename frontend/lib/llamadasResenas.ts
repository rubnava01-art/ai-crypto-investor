// Llamadas y reseñas (2026-12-30, orden de Rubén): kit MANUAL honesto.
// No hay Twilio ni Square conectados: nada se envía solo y nada se
// cobra aquí. Genera textos listos para copiar o abrir en SMS/WhatsApp
// del propio teléfono (el usuario envía) y una calculadora de escenario
// con sus números. La automatización exige antes: cuenta Twilio con
// A2P 10DLC, consentimiento de los clientes, suscripción Square real y
// cancelación en línea (California ARL) antes de cobrar un dólar.

export type LangResenas = "es" | "en";

export interface EscenarioLlamadas {
  llamadasPerdidasSemana: number;
  respuestaPct: number;
  cierrePct: number;
  ticketPromedio: number;
  /** Precio hipotético a comparar (editable); no es un cobro activo. */
  costoMensualComparar: number;
}

export interface ResultadoLlamadas {
  respuestasMes: number;
  clientesMes: number;
  ingresoEscenarioMes: number;
  clientesParaCubrir: number | null;
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(n) ? n : 0));

export function calcularLlamadas(e: EscenarioLlamadas): ResultadoLlamadas {
  const semana = clamp(e.llamadasPerdidasSemana, 0, 100000);
  const respuesta = clamp(e.respuestaPct, 0, 100) / 100;
  const cierre = clamp(e.cierrePct, 0, 100) / 100;
  const ticket = clamp(e.ticketPromedio, 0, 1000000);
  const costo = clamp(e.costoMensualComparar, 0, 1000000);
  const respuestasMes = semana * 4.33 * respuesta;
  const clientesMes = respuestasMes * cierre;
  return {
    respuestasMes,
    clientesMes,
    ingresoEscenarioMes: clientesMes * ticket,
    clientesParaCubrir: ticket > 0 ? Math.ceil(costo / ticket) : null,
  };
}

export interface DatosMensajes {
  negocio: string;
  cliente: string;
  servicio: string;
  enlaceResena: string;
}

const limpio = (s: string, fallback: string) => s.trim() || fallback;

/** Enlace de reseña válido: https y dominio de Google (g.page, google.*,
 * maps.app.goo.gl, goo.gl). Otro https se acepta pero se marca. */
export function revisarEnlaceResena(url: string): "vacio" | "google" | "otro" | "invalido" {
  const u = url.trim();
  if (!u) return "vacio";
  try {
    const parsed = new URL(u);
    if (parsed.protocol !== "https:") return "invalido";
    const host = parsed.hostname.toLowerCase();
    if (
      host === "g.page" ||
      host.endsWith(".g.page") ||
      host === "maps.app.goo.gl" ||
      host === "goo.gl" ||
      host.includes("google.")
    ) {
      return "google";
    }
    return "otro";
  } catch {
    return "invalido";
  }
}

export function mensajesResenas(lang: LangResenas, d: DatosMensajes) {
  const negocio = limpio(d.negocio, lang === "es" ? "tu negocio" : "your business");
  const cliente = d.cliente.trim();
  const servicio = d.servicio.trim();
  const enlace = d.enlaceResena.trim() || "[pega tu enlace de reseña de Google]";
  const enlaceEn = d.enlaceResena.trim() || "[paste your Google review link]";
  if (lang === "en") {
    const hi = cliente ? `Hi ${cliente}, this is ${negocio}.` : `Hi, this is ${negocio}.`;
    return {
      llamadaPerdida: `${hi} Sorry we missed your call. How can we help${servicio ? ` with ${servicio}` : ""}? Reply here and we will take care of you today.`,
      resena: `${hi} Thanks for choosing us${servicio ? ` for ${servicio}` : ""}. If we did a good job, a Google review helps other neighbors find us: ${enlaceEn} Thank you!`,
      recordatorio: `${hi} Quick follow-up on your request${servicio ? ` (${servicio})` : ""}. Want us to book you in? Reply YES and we will confirm a time.`,
    };
  }
  const hola = cliente ? `Hola ${cliente}, te escribimos de ${negocio}.` : `Hola, te escribimos de ${negocio}.`;
  return {
    llamadaPerdida: `${hola} Perdón por no contestar tu llamada. ¿En qué te ayudamos${servicio ? ` con ${servicio}` : ""}? Respóndenos por aquí y te atendemos hoy.`,
    resena: `${hola} Gracias por confiar en nosotros${servicio ? ` para ${servicio}` : ""}. Si te atendimos bien, una reseña en Google ayuda a que otros vecinos nos encuentren: ${enlace} ¡Gracias!`,
    recordatorio: `${hola} Te damos seguimiento a tu solicitud${servicio ? ` (${servicio})` : ""}. ¿Quieres que te agendemos? Responde SÍ y te confirmamos horario.`,
  };
}

/** Solo dígitos; si son 10, asume USA (+1). Vacío si no alcanza. */
export function telefonoDigitos(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `1${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return "";
}

export function enlaceWhatsApp(telefono: string, texto: string): string | null {
  const d = telefonoDigitos(telefono);
  return d ? `https://wa.me/${d}?text=${encodeURIComponent(texto)}` : null;
}

export function enlaceSms(telefono: string, texto: string): string | null {
  const d = telefonoDigitos(telefono);
  return d ? `sms:+${d}?&body=${encodeURIComponent(texto)}` : null;
}
