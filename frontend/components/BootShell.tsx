"use client";

/** RETIRADO (2026-12-15, bienvenida inmediata): antes era una
 * pantalla de arranque a pantalla completa ("Grow Business
 * Platform / Cargando…", estilo en línea) que tapaba el HTML
 * inicial hasta que React hidrataba. Con la bienvenida SSR en la
 * raíz, esa capa era justo lo que dejaba la página "sin nada" en
 * el iPhone de Rubén mientras el JS descargaba e hidrataba.
 * Ahora el contenido del servidor pinta primero y cada ruta usa
 * sus propios estados de carga sin tapar la pantalla. El
 * componente se conserva como no-op para no romper imports
 * históricos; no volver a montarlo sin una razón medida. */
export function BootShell() {
  return null;
}
