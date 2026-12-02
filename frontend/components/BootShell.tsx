"use client";

import { useEffect, useState } from "react";

/** Pantalla de arranque (2026-12-02, F21, paso intermedio de A1-1):
 * un <div> con estilo en línea dentro del HTML inicial — es lo único
 * que pinta antes de que React hidrate. Sin service worker en esta
 * corrida (decisión aparte, con estrategia de invalidación): esto solo
 * ayuda tras la respuesta del servidor, no durante los ~26 s que la
 * web tarda en despertar en frío; decirlo así al usuario.
 * Al hidratar, el componente se desmonta solo y React retira el div.
 * Sin JS, el div se queda y el <noscript> explica que hace falta.
 * Estilo 100 % en línea: no depende de que el CSS haya llegado. */
export function BootShell() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    setGone(true);
  }, []);
  if (gone) return null;
  // Sin aria-hidden en el envoltorio (2026-12-02, corrección R2): el
  // <noscript> vive dentro y con aria-hidden los lectores de pantalla
  // no leerían el mensaje sin-JS. El texto "Cargando…" es transitorio
  // (el div se retira al hidratar), así que exponerlo no molesta.
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        backgroundColor: "#030712",
        color: "#94a3b8",
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
        fontSize: "14px",
        textAlign: "center",
        padding: "24px",
      }}
    >
      <p style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "#f9fafb" }}>
        Grow Business Platform
      </p>
      <p style={{ margin: 0 }}>Cargando…</p>
      <noscript>
        <p style={{ margin: 0, maxWidth: "320px" }}>
          Esta plataforma necesita JavaScript activado para funcionar.
        </p>
      </noscript>
    </div>
  );
}
