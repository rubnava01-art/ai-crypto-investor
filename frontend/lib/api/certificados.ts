// Dominio certificados verificables (2026-12-21): emisión con
// registro, verificación pública por ID y revocación admin.
import { request } from "./client";
import type {
  CertificadoAdmin,
  CertificadoEmitido,
  CertificadoVerificacion,
} from "./types";

export const certificadosApi = {
  // Progreso en servidor (2026-12-22): la emisión del certificado
  // valida contra estas filas, nunca contra datos del cliente.
  marcarProgreso: (body: {
    course_slug: string;
    lesson_id: string;
    completed?: boolean;
  }) =>
    request<{ course_slug: string; lesson_ids: string[]; total: number }>(
      "/api/progreso/marcar",
      { method: "POST", auth: true, body },
    ),
  sincronizarProgreso: (body: { course_slug: string; lesson_ids: string[] }) =>
    request<{ course_slug: string; lesson_ids: string[]; total: number }>(
      "/api/progreso/sincronizar",
      { method: "POST", auth: true, body },
    ),
  emitirCertificado: (body: {
    course_slug: string;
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
