// Descarga del PDF del plan de Asesoría de Deudas (2026-12-21):
// session-only como Empresa/Grants USA (sin token 401, invitado
// 403). El servidor recalcula el plan desde las deudas enviadas; el
// cliente no manda totales. Patrón fetch → blob de lib/api/empresaUsa.ts.
import {
  API_URL,
  ApiError,
  DEFAULT_TIMEOUT_MS,
  errorDetail,
  fetchTimed,
  getToken,
  handleUnauthorized,
  uiLang,
} from "./client";
import type { DeudaInput } from "../asesoriaDeudas";

export interface PlanDeudasPayload {
  deudas: DeudaInput[];
  ingreso: number;
  vivienda: number;
  extra: number;
  lang: string;
}

export async function downloadAsesoriaDeudasPdf(
  payload: PlanDeudasPayload,
): Promise<void> {
  const token = getToken();
  const path = "/api/asesoria-deudas/plan.pdf";
  const res = await fetchTimed(
    `${API_URL}${path}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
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
  a.download = "asesoria-deudas-plan.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
