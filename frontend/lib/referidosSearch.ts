// Búsqueda de Referidos (2026-12-24): antes las campañas solo
// coincidían por nombre, código, nota y negocio, y los referidos por
// nombres, contactos, código y notas. Ahora también coinciden con el
// estado (valor del API y etiqueta localizada, p. ej. «Pausada» o
// «Recompensada»), la recompensa de la campaña (tipo, valor crudo y
// etiqueta visible, p. ej. «$25 fijos»), los conteos como se ven en
// la tarjeta y las fechas de alta/actualización (ISO y formateadas,
// p. ej. «2026-12»), mismo patrón que Desarrollo (2026-12-23) y
// Academia (2026-12-22). Solo filtra en cliente; no cambia datos.
import type { Referral, ReferralCampaign } from "./api/types";

export interface ReferidosSearchLabels {
  /** Etiqueta visible del estado (p. ej. «Activa» / «Active»). */
  statusLabel: string;
  /** Fecha formateada, o null sin fecha. */
  fmtDate: (iso: string | null) => string | null;
}

export interface CampaignSearchLabels extends ReferidosSearchLabels {
  /** Etiqueta visible de la recompensa (p. ej. «$25 fijos»). */
  rewardLabel: string;
}

/** Texto buscable de una campaña: todo en minúsculas, listo para includes. */
export function campaignSearchText(
  campaign: ReferralCampaign,
  labels: CampaignSearchLabels,
): string {
  return [
    campaign.name,
    campaign.share_code,
    campaign.reward_note,
    campaign.business_name ?? "",
    campaign.status,
    labels.statusLabel,
    campaign.reward_type,
    campaign.reward_value,
    labels.rewardLabel,
    String(campaign.referrals_count),
    String(campaign.confirmed_count),
    String(campaign.rewarded_count),
    campaign.created_at ?? "",
    labels.fmtDate(campaign.created_at) ?? "",
    campaign.updated_at ?? "",
    labels.fmtDate(campaign.updated_at) ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

/** Texto buscable de un referido: todo en minúsculas, listo para includes. */
export function referralSearchText(
  referral: Referral,
  labels: ReferidosSearchLabels,
): string {
  return [
    referral.referrer_name,
    referral.referrer_contact,
    referral.referred_name,
    referral.referred_contact,
    referral.code,
    referral.notes ?? "",
    referral.status,
    labels.statusLabel,
    referral.created_at ?? "",
    labels.fmtDate(referral.created_at) ?? "",
    referral.updated_at ?? "",
    labels.fmtDate(referral.updated_at) ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

/** ¿La campaña coincide con la búsqueda (ya en minúsculas y sin espacios)? */
export function matchesCampaignSearch(
  campaign: ReferralCampaign,
  queryLower: string,
  labels: CampaignSearchLabels,
): boolean {
  if (!queryLower) return true;
  return campaignSearchText(campaign, labels).includes(queryLower);
}

/** ¿El referido coincide con la búsqueda (ya en minúsculas y sin espacios)? */
export function matchesReferralSearch(
  referral: Referral,
  queryLower: string,
  labels: ReferidosSearchLabels,
): boolean {
  if (!queryLower) return true;
  return referralSearchText(referral, labels).includes(queryLower);
}
