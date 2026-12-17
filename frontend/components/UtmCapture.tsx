"use client";

import { useEffect } from "react";

import { captureUtm } from "../lib/utm";

/** Captura UTM first-touch (preparación Instagram/ManyChat,
 * 2026-12-17): al montar, guarda los utm_* de la URL de llegada en
 * sessionStorage para que el registro los envíe aunque la persona
 * navegue antes de registrarse. No pinta nada y no bloquea el primer
 * pintado (corre tras hidratar). Montado en el layout raíz: cubre
 * /, /herramientas, /start, /registro y cualquier landing con UTM. */
export function UtmCapture() {
  useEffect(() => {
    captureUtm(window.location.search);
  }, []);
  return null;
}
