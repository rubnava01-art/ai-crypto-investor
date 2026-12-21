import type { Metadata } from "next";
import { VerificarCertificado } from "../../components/VerificarCertificado";

export const metadata: Metadata = {
  title: "Verificar un certificado · Grow Business Platform",
  description:
    "Comprueba que un certificado de Grow Business Platform es auténtico con su ID o código QR. Muestra solo titular, curso y fecha.",
};

export default function VerificarPage() {
  return <VerificarCertificado />;
}
