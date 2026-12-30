// Dropshipping: ángulos y márgenes (2026-12-30, orden de Rubén).
// Generador por PLANTILLAS en el navegador: no llama a ninguna IA en
// vivo, no promete ventas y no inventa envío ni garantía — esos datos
// los escribe el usuario tras confirmarlos con su proveedor. La
// comisión 2.9 % + $0.30 es la estimación típica de pasarela que pidió
// Rubén; cada pasarela cobra lo suyo, verificar antes de publicar.

export type LangDrop = "es" | "en";
export type Viabilidad = "optimo" | "aceptable" | "ajustar";

export interface DatosDrop {
  producto: string;
  nicho: string;
  mercado: string;
  costoProveedor: number;
  envioUnidad: number;
  precioVenta: number;
  /** Texto libre del usuario, p. ej. "2-5 días"; vacío = no confirmado. */
  envioDias: string;
  /** Días de garantía confirmados por el usuario; 0 = no confirmado. */
  garantiaDias: number;
}

export interface BundleDrop {
  cantidad: number;
  descuentoPct: number;
  precioTotal: number;
  costoTotal: number;
  comision: number;
  contribucion: number;
}

export interface ResultadoDrop {
  comisionPasarela: number;
  costoUnidad: number;
  contribucion: number;
  margenPct: number;
  multiplicador: number | null;
  cpaMaximo: number;
  roasEquilibrio: number | null;
  viabilidad: Viabilidad;
  bundles: BundleDrop[];
}

const clamp = (n: number, max = 1000000) =>
  Math.min(max, Math.max(0, Number.isFinite(n) ? n : 0));

export const comisionPasarela = (total: number) => total * 0.029 + 0.3;

export function calcularDrop(d: DatosDrop): ResultadoDrop {
  const costo = clamp(d.costoProveedor);
  const envio = clamp(d.envioUnidad);
  const precio = clamp(d.precioVenta);
  const costoUnidad = costo + envio;
  const comision = precio > 0 ? comisionPasarela(precio) : 0;
  const contribucion = precio - costoUnidad - comision;
  const margenPct = precio > 0 ? (contribucion / precio) * 100 : 0;
  const viabilidad: Viabilidad =
    contribucion <= 0 || margenPct < 20
      ? "ajustar"
      : margenPct >= 35
        ? "optimo"
        : "aceptable";
  const bundles = [1, 2, 3].map((cantidad) => {
    const descuentoPct = cantidad === 1 ? 0 : cantidad === 2 ? 15 : 22;
    const precioTotal = precio * cantidad * (1 - descuentoPct / 100);
    const costoTotal = costoUnidad * cantidad;
    const com = precioTotal > 0 ? comisionPasarela(precioTotal) : 0;
    return {
      cantidad,
      descuentoPct,
      precioTotal,
      costoTotal,
      comision: com,
      contribucion: precioTotal - costoTotal - com,
    };
  });
  return {
    comisionPasarela: comision,
    costoUnidad,
    contribucion,
    margenPct,
    multiplicador: costoUnidad > 0 ? precio / costoUnidad : null,
    cpaMaximo: Math.max(0, contribucion),
    roasEquilibrio: contribucion > 0 ? precio / contribucion : null,
    viabilidad,
    bundles,
  };
}

export function textosDrop(lang: LangDrop, d: DatosDrop) {
  const producto = d.producto.trim() || (lang === "es" ? "tu producto" : "your product");
  const nicho = d.nicho.trim() || (lang === "es" ? "tu nicho" : "your niche");
  const mercado = d.mercado.trim() || "USA (EN/ES)";
  const envio = d.envioDias.trim();
  const garantia = clamp(d.garantiaDias, 3650);

  if (lang === "en") {
    return {
      angles: [
        { title: "The everyday problem", hook: `Still dealing with this every day? Watch what ${producto} does in 10 seconds.`, pain: `People in ${nicho} lose time on a small problem that repeats daily.` },
        { title: "Before / after", hook: `Before: mess and wasted minutes. After ${producto}: done.`, pain: "The contrast is visible without explaining anything." },
        { title: "Made for your routine", hook: `If you are into ${nicho}, this was made for your routine in ${mercado}.`, pain: "Generic products do not fit how this audience actually lives." },
      ],
      copy: {
        headline: `${producto}: the simple fix for ${nicho}`,
        subheadline: `See it work in seconds. Order today and try it at home.`,
        bullets: [
          "Shows the result in the first 3 seconds of video",
          `Designed for ${nicho} routines in ${mercado}`,
          envio ? `Shipping time confirmed by the seller: ${envio}` : "[Confirm shipping time with your supplier before publishing]",
          garantia > 0 ? `${garantia}-day guarantee confirmed by the seller` : "[Confirm your guarantee/returns policy before publishing]",
        ],
        faqs: [
          { q: "How long does shipping take?", a: envio ? `Current estimate: ${envio}. You get tracking by email.` : "[Write the real shipping time from your supplier here]" },
          { q: "What if it is not for me?", a: garantia > 0 ? `You have ${garantia} days under our guarantee. Write to us and we help you.` : "[Write your real returns policy here]" },
          { q: "How do I pay?", a: "Card payment at checkout. You receive an order confirmation by email." },
        ],
      },
      scripts: [
        `[0-3s Hook] "Stop scrolling if ${nicho} is your thing." [3-10s Problem] Show the daily annoyance up close. [10-22s Demo] Use ${producto} on camera, real time, no cuts. [22-30s CTA] "Link below, check today's price."`,
        `[0-3s Hook] "I did not believe it either." [3-10s Problem] Show the before. [10-22s Demo] After with ${producto}, same angle. [22-30s CTA] "Bundles for 2 and 3 are on the page."`,
        `[0-3s Hook] Close-up of the result. [3-10s Problem] "This used to take me forever." [10-22s Demo] Step by step with ${producto}. [22-30s CTA] "Tap the link and see the details."`,
      ],
      prompts: [
        `Hyperrealistic iPhone UGC photo, person at home using ${producto}, natural window light, vertical 9:16, candid, no text, no logo`,
        `Hyperrealistic close-up hands demonstrating ${producto} on a kitchen counter, smartphone photo style, shallow depth, vertical 9:16, no text`,
        `Hyperrealistic lifestyle photo, ${producto} in a real ${nicho} setting in the USA, morning light, shot on phone, vertical 9:16, no text, no watermark`,
      ],
    };
  }

  return {
    angles: [
      { title: "El problema de todos los días", hook: `¿Sigues batallando con esto a diario? Mira lo que hace ${producto} en 10 segundos.`, pain: `La gente de ${nicho} pierde tiempo en un problema chico que se repite a diario.` },
      { title: "Antes / después", hook: `Antes: desorden y minutos perdidos. Después de ${producto}: listo.`, pain: "El contraste se ve sin explicar nada." },
      { title: "Hecho para tu rutina", hook: `Si lo tuyo es ${nicho}, esto está hecho para tu rutina en ${mercado}.`, pain: "Los productos genéricos no encajan con cómo vive esta audiencia." },
    ],
    copy: {
      headline: `${producto}: la solución simple para ${nicho}`,
      subheadline: "Míralo funcionar en segundos. Pídelo hoy y pruébalo en casa.",
      bullets: [
        "Muestra el resultado en los primeros 3 segundos de video",
        `Pensado para rutinas de ${nicho} en ${mercado}`,
        envio ? `Tiempo de envío confirmado por el vendedor: ${envio}` : "[Confirma el tiempo de envío con tu proveedor antes de publicar]",
        garantia > 0 ? `Garantía de ${garantia} días confirmada por el vendedor` : "[Confirma tu garantía/devoluciones antes de publicar]",
      ],
      faqs: [
        { q: "¿Cuánto tarda el envío?", a: envio ? `Estimado actual: ${envio}. Recibes rastreo por correo.` : "[Escribe aquí el tiempo real de envío de tu proveedor]" },
        { q: "¿Y si no es para mí?", a: garantia > 0 ? `Tienes ${garantia} días de garantía. Escríbenos y te ayudamos.` : "[Escribe aquí tu política real de devoluciones]" },
        { q: "¿Cómo pago?", a: "Pago con tarjeta al finalizar la compra. Recibes confirmación por correo." },
      ],
    },
    scripts: [
      `[0-3s Gancho] "Para el scroll si lo tuyo es ${nicho}." [3-10s Problema] Muestra la molestia diaria de cerca. [10-22s Demo] Usa ${producto} en cámara, tiempo real, sin cortes. [22-30s CTA] "Enlace abajo, revisa el precio de hoy."`,
      `[0-3s Gancho] "Yo tampoco lo creía." [3-10s Problema] Muestra el antes. [10-22s Demo] El después con ${producto}, mismo ángulo. [22-30s CTA] "Los paquetes de 2 y 3 están en la página."`,
      `[0-3s Gancho] Primer plano del resultado. [3-10s Problema] "Esto antes me tomaba muchísimo." [10-22s Demo] Paso a paso con ${producto}. [22-30s CTA] "Toca el enlace y mira los detalles."`,
    ],
    prompts: [
      `Hyperrealistic iPhone UGC photo, person at home using ${producto}, natural window light, vertical 9:16, candid, no text, no logo`,
      `Hyperrealistic close-up hands demonstrating ${producto} on a kitchen counter, smartphone photo style, shallow depth, vertical 9:16, no text`,
      `Hyperrealistic lifestyle photo, ${producto} in a real ${nicho} setting in the USA, morning light, shot on phone, vertical 9:16, no text, no watermark`,
    ],
  };
}
