import { NextResponse, type NextRequest } from "next/server";

/** Landing /registro (preparación Instagram/ManyChat, 2026-12-17):
 * URL corta y memorable para los enlaces de ManyChat/Instagram.
 * Redirige con 307 real (sin depender de JS, importante en el
 * navegador in-app de Instagram) al registro
 * (/login?mode=register) PRESERVANDO la query completa: utm_*
 * (captación), plan (tarjeta elegida) y next (vuelta tras entrar)
 * viajan intactos. El mode=register manda: si el enlace traía otro
 * mode, gana el registro. */
export function GET(request: NextRequest) {
  const query = new URLSearchParams(request.nextUrl.searchParams);
  query.set("mode", "register");
  // Location RELATIVA: tras el proxy de Render, request.url trae el
  // host interno (localhost:10000) y una URL absoluta mandaría al
  // navegador del visitante a su propio localhost (verificado en
  // vivo 2026-12-17). La ruta relativa resuelve contra el dominio
  // público que el navegador ya está usando.
  return new NextResponse(null, {
    status: 307,
    headers: { Location: `/login?${query.toString()}` },
  });
}
