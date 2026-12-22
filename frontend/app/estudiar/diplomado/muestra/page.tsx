import type { Metadata } from "next";
import { MuestraDiplomadoPanel } from "../../../../components/MuestraDiplomadoPanel";

export const metadata: Metadata = {
  title: "Muestra gratuita del Módulo 1 · Diplomado de IA · Grow Business Platform",
  description:
    "Prueba el Módulo 1 completo del Diplomado de Inteligencia Artificial con un código especial, antes de comprar. Muestra de 1 de 6 módulos, sin certificado.",
};

export default function MuestraDiplomadoPage() {
  return <MuestraDiplomadoPanel />;
}
