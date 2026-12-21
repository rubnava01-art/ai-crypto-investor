// Dominio certificados verificables (2026-12-21): emisión con
// registro, verificación pública por ID y revocación admin.
import { request } from "./client";
import type {
  CertificadoAdmin,
  CertificadoEmitido,
  CertificadoVerificacion,
} from "./types";

export const certificadosApi = {
  emitirCertificado: (body: {
    course_slug: string;
    holder_name: string;
    lesson_ids?: string[];
    confirmed?: boolean;
    preview?: boolean;
  }) =>
    request<CertificadoEmitido>("/api/certificados/emitir", {
      method: "POST",
      auth: true,
      body,
    }),
  // Verificación pública: sin sesión (la usa /verificar).
  verificarCertificado: (publicId: string) =>
    request<CertificadoVerificacion>(
      `/api/certificados/verificar/${encodeURIComponent(publicId)}`,
    ),
  misCertificados: () =>
    request<CertificadoEmitido[]>("/api/certificados/mios", { auth: true }),
  listarCertificados: () =>
    request<CertificadoAdmin[]>("/api/certificados", { auth: true }),
  revocarCertificado: (publicId: string) =>
    request<CertificadoAdmin>(
      `/api/certificados/${encodeURIComponent(publicId)}/revocar`,
      { method: "POST", auth: true },
    ),
};
