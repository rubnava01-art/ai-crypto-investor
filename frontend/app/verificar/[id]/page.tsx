"use client";

import { use } from "react";
import { VerificarCertificado } from "../../../components/VerificarCertificado";

export default function VerificarIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <VerificarCertificado initialId={decodeURIComponent(id)} />;
}
