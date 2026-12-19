/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sin cabecera X-Powered-By (2026-12-17): menos ruido y menos
  // superficie de fingerprinting; no cambia ningún comportamiento.
  poweredByHeader: false,
  // Robustez de build en builders con poca memoria (Render free,
  // 2026-12-15): un solo worker de build y optimización de memoria
  // de webpack bajan el pico de RAM sin cambiar el resultado.
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
  },
  // Fase 3 mejoras-v1, tarea 5: miniaturas de YouTube (i.ytimg.com,
  // host estable) servidas con next/image: el optimizador las pide en
  // el servidor y las sirve desde /_next/image (mismo origen), con
  // caché y tamaño adecuado. Sin esto, next/image rechaza el host.
  images: {
    // 2.4 (2026-11-26): formatos modernos explícitos — el optimizador
    // sirve AVIF cuando el navegador lo soporta y WebP en caso
    // contrario; sin esto el valor por defecto es solo WebP. Aplica a
    // las miniaturas de YouTube (i.ytimg.com) servidas con next/image.
    formats: ["image/avif", "image/webp"],
    // Master 2026-12-18: las miniaturas optimizadas se reutilizan
    // 1 día en caché en vez de revalidarse en cada visita.
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/vi/**",
      },
    ],
  },
  // Fase 4 (FE11): headers mínimos. Caché larga solo para los MP3 de
  // meditación (contenido estable, servido con preload="none"); sin CSP
  // restrictiva: rompería scripts en línea del runtime de Next.
  // Link corto del Diplomado (2026-12-17): /diplomado redirige a
  // la ficha de la Tienda (la ruta canónica con su checkout Square
  // y su OG propio), para compartirlo fácil en WhatsApp/Threads.
  async redirects() {
    return [
      {
        source: "/diplomado",
        destination: "/tienda/diplomado-inteligencia-artificial",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/sounds/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      // Assets de public/ (2026-12-17): hero, OG y portadas salían
      // con max-age=0 y cada visita repetida revalidaba con ETag.
      // Nombres no hasheados: 1 día + stale-while-revalidate es
      // seguro (un asset nuevo se ve en ≤1 día o al revalidar).
      {
        source: "/:file(.*\\.(?:webp|svg|png|jpg|jpeg|ico))",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/productos/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // P2 (2026-11-23): HSTS + CSP en modo report-only (medir, no
          // endurecer): la CSP restrictiva rompería scripts en línea del
          // runtime de Next, así que solo se reporta; HSTS sí se aplica.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          {
            key: "Content-Security-Policy-Report-Only",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://crypto-investor-api.onrender.com http://localhost:8000; media-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
          },
        ],
      },
    ];
  },
};
export default nextConfig;
