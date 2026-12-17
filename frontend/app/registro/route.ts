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
  const url = new URL(`/login?${query.toString()}`, request.url);
  return NextResponse.redirect(url, 307);
}
