import type { Metadata } from "next";
import { VerificarCertificado } from "../../components/VerificarCertificado";
import { shareMetadata } from "../../lib/seo";

// SEO compartir (2026-12-22): canonical/OG/Twitter propios de
// /verificar (antes heredaba los de la home).
export const metadata: Metadata = shareMetadata({
  title: "Verificar un certificado · Grow Business Platform",
  description:
    "Comprueba que un certificado de Grow Business Platform es auténtico con su ID o código QR. Muestra solo titular, curso y fecha.",
  path: "/verificar",
});

export default function VerificarPage() {
  return <VerificarCertificado />;
}
