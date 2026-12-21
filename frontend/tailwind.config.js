/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      // F-1/F-6 (2026-11-14, Agente 2): font-sans = misma pila que
      // --font-sans en globals.css (Inter autoalojada),
      // para que `font-sans` y `body` no diverjan.
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
      },
      // 2026-11-22 (Agente UX): el sistema --fintech-* de globals.css,
      // espejado en el tema para que los componentes usen clases
      // `fintech-*` en vez de hardcodear zinc/slate/hex y no deriven.
      // Mismos valores que los tokens CSS; no cambia ningún estilo
      // existente por sí solo.
      colors: {
        // Pulido pro (2026-12-21): una sola escala de grises. Los
        // paneles históricos usan clases zinc-* (gris neutro) y el
        // sistema fintech es slate (gris azulado de marca): dos
        // grises conviviendo se leían como dos productos. zinc se
        // aliasa a la escala slate — mismas clases, un solo gris.
        // Contraste: slate-400 sobre oscuro = 7,85:1 (AA, medido
        // en globals.css); zinc-400 era 7,76:1 — sin regresión.
        zinc: {
          50: "#f8fafc",
          100: "#f1f5f9",
          200: "#e2e8f0",
          300: "#cbd5e1",
          400: "#94a3b8",
          500: "#64748b",
          600: "#475569",
          700: "#334155",
          800: "#1e293b",
          900: "#0f172a",
          950: "#020617",
        },
        fintech: {
          bg: "#030712",
          surface: "#0f172a",
          "surface-hover": "#1e293b",
          border: "#1e293b",
          emerald: "#10b981",
          "emerald-hover": "#34d399",
          "emerald-deep": "#047857",
          blue: "#3b82f6",
          "blue-hover": "#60a5fa",
          "blue-deep": "#2563eb",
          // Dorado de marca (2026-12-17): espejo de --fintech-gold.
          gold: "#f59e0b",
          "gold-soft": "#fcd34d",
          danger: "#ef4444",
          text: "#f9fafb",
          "text-muted": "#94a3b8",
          // Pulido pro (2026-12-21): fondo de barras fijas (nav
          // pública, CTA sticky móvil) tokenizado — antes #0B0F19
          // repetido a mano en 25 sitios y tres negros de página
          // distintos (#030712/#070B14/#0A0E1A).
          header: "#0b0f19",
        },
      },
      // Pulido pro (2026-12-21): radios espejados de los tokens
      // --fintech-radius-* para usarlos como clases (rounded-fintech-*).
      borderRadius: {
        "fintech-sm": "0.5rem",
        "fintech-md": "0.75rem",
        "fintech-lg": "1rem",
        "fintech-xl": "1.5rem",
      },
      boxShadow: {
        "fintech-sm": "0 1px 2px rgb(0 0 0 / 0.4)",
        "fintech-md": "0 8px 24px rgb(0 0 0 / 0.45)",
        "fintech-lg": "0 20px 48px rgb(0 0 0 / 0.55)",
        "fintech-glow-blue":
          "0 0 0 1px rgb(59 130 246 / 0.25), 0 8px 32px rgb(59 130 246 / 0.18)",
        "fintech-glow-emerald":
          "0 0 0 1px rgb(16 185 129 / 0.25), 0 8px 32px rgb(16 185 129 / 0.18)",
      },
    },
  },
  plugins: [],
};
