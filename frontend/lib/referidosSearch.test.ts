import test from "node:test";
import assert from "node:assert/strict";
import { matchesCampaignSearch, matchesReferralSearch } from "./referidosSearch";
import type { Referral, ReferralCampaign } from "./api/types";

const campana: ReferralCampaign = {
  id: 4,
  name: "Trae un amigo",
  business_contact_id: 9,
  business_name: "TJ's Restaurant",
  share_code: "AMIGO25",
  reward_type: "fixed",
  reward_value: "25",
  reward_note: "Descuento en la próxima visita",
  status: "paused",
  referrals_count: 7,
  confirmed_count: 3,
  rewarded_count: 1,
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-20T10:00:00Z",
};

const referido: Referral = {
  id: 11,
  campaign_id: 4,
  referrer_name: "María López",
  referrer_contact: "maria@example.com",
  referred_name: "Juan Pérez",
  referred_contact: "555-0100",
  code: "AMIGO25",
  status: "rewarded",
  notes: "Vino el sábado",
  created_at: "2026-12-05T10:00:00Z",
  updated_at: "2026-12-21T10:00:00Z",
};

const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : null);
const campaignLabels = { statusLabel: "Pausada", rewardLabel: "$25 fijos", fmtDate };
const referralLabels = { statusLabel: "Recompensada", fmtDate };

test("referidosSearch: nombre, código, nota y negocio siguen coincidiendo", () => {
  assert.ok(matchesCampaignSearch(campana, "amigo", campaignLabels));
  assert.ok(matchesCampaignSearch(campana, "amigo25", campaignLabels));
  assert.ok(matchesCampaignSearch(campana, "descuento", campaignLabels));
  assert.ok(matchesCampaignSearch(campana, "restaurant", campaignLabels));
  assert.ok(matchesCampaignSearch(campana, "", campaignLabels));
  assert.ok(!matchesCampaignSearch(campana, "pantalón", campaignLabels));
});

test("referidosSearch: estado de campaña por valor del API y etiqueta", () => {
  assert.ok(matchesCampaignSearch(campana, "paused", campaignLabels));
  assert.ok(matchesCampaignSearch(campana, "pausada", campaignLabels));
  assert.ok(!matchesCampaignSearch(campana, "terminada", campaignLabels));
});

test("referidosSearch: recompensa por tipo, valor y etiqueta visible", () => {
  assert.ok(matchesCampaignSearch(campana, "fixed", campaignLabels));
  assert.ok(matchesCampaignSearch(campana, "$25 fijos", campaignLabels));
  assert.ok(!matchesCampaignSearch(campana, "percentage", campaignLabels));
});

test("referidosSearch: conteos y fechas de la campaña", () => {
  assert.ok(matchesCampaignSearch(campana, "7", campaignLabels));
  assert.ok(matchesCampaignSearch(campana, "2026-12-01", campaignLabels));
  assert.ok(matchesCampaignSearch(campana, "20 dic", campaignLabels));
});

test("referidosSearch: referido por nombres, estado y fechas", () => {
  assert.ok(matchesReferralSearch(referido, "maría", referralLabels));
  assert.ok(matchesReferralSearch(referido, "sábado", referralLabels));
  assert.ok(matchesReferralSearch(referido, "rewarded", referralLabels));
  assert.ok(matchesReferralSearch(referido, "recompensada", referralLabels));
  assert.ok(matchesReferralSearch(referido, "2026-12", referralLabels));
  assert.ok(!matchesReferralSearch(referido, "pendiente", referralLabels));
});

test("referidosSearch: sin negocio ni fechas no rompe", () => {
  const pelada: ReferralCampaign = { ...campana, business_name: null, created_at: null, updated_at: null };
  assert.ok(matchesCampaignSearch(pelada, "amigo", campaignLabels));
  assert.ok(!matchesCampaignSearch(pelada, "restaurant", campaignLabels));
});
