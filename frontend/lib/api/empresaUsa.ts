// Descarga del PDF del Pack Empresa USA (2026-12-20): session-only
// como los PDFs de Academia (sin token 401, invitado 403). Patrón
// fetch → blob de lib/api/academy.ts.
import { API_URL, ApiError, DEFAULT_TIMEOUT_MS, errorDetail, fetchTimed, getToken, handleUnauthorized, uiLang } from "./client";

export async function downloadEmpresaUsaPdf(): Promise<void> {
  const token = getToken();
  const path = "/api/empresa-usa/checklist.pdf";
  const res = await fetchTimed(
    `${API_URL}${path}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    },
    DEFAULT_TIMEOUT_MS,
    path,
  );
  if (!res.ok) {
    if (res.status === 401) handleUnauthorized();
    const detail = await errorDetail(res);
    throw new ApiError(
      res.status,
      detail ||
        (uiLang() === "en"
          ? `Could not download the PDF (${res.status})`
          : `No se pudo descargar el PDF (${res.status})`),
      { detail: detail || undefined },
    );
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "empresa-usa-checklist.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
