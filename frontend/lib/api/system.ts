// Dominio system del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request, AI_TIMEOUT_MS, fetchMe } from "./client";
import { catalogMemo } from "./memo";
import { marketBasePath } from "./market";
import type { AIAskResponse, AILessonsResponse, AIStatusResponse, BalancesResponse, DashboardResponse, HealthResponse, KillSwitchResponse, LogEntry, MarketPricesResponse, MeResponse, OperationsResponse, OrderOut, PerformanceResponse, RiskLimits, ScannerState, SignalsResponse, SimulationModes, StrategyOut, SystemStatus, TokenResponse } from "./types";

export const systemApi = {
  health: () => request<HealthResponse>("/api/health"),
  login: (username: string, password: string, totp_code?: string) =>
    request<TokenResponse>("/api/auth/login", {
      method: "POST",
      body: totp_code ? { username, password, totp_code } : { username, password },
    }),
  systemStatus: () => request<SystemStatus>("/api/system/status", { auth: true }),
  balances: () => request<BalancesResponse>("/api/portfolio/balances", { auth: true }),
  performance: () => request<PerformanceResponse>("/api/portfolio/performance", { auth: true }),
  signals: () => request<SignalsResponse>("/api/signals", { auth: true }),
  strategies: () => request<StrategyOut[]>("/api/strategies", { auth: true }),
  scannerStart: () => request<ScannerState>("/api/scanner/start", { method: "POST", auth: true }),
  scannerStop: () => request<ScannerState>("/api/scanner/stop", { method: "POST", auth: true }),
  simulationModes: () => request<SimulationModes>("/api/simulation/modes", { auth: true }),
  setSimulationMode: (mode: string) =>
    request<SimulationModes>("/api/simulation/mode", { method: "POST", auth: true, body: { mode } }),
  operations: () => request<OperationsResponse>("/api/operations", { auth: true }),
  riskLimits: () => request<RiskLimits>("/api/risk/limits", { auth: true }),
  killSwitch: (idempotencyKey: string) =>
    request<KillSwitchResponse>("/api/risk/kill-switch", {
      method: "POST",
      auth: true,
      idempotencyKey,
    }),
  logs: () => request<LogEntry[]>("/api/logs", { auth: true }),
  // Estado IA (2026-12-17): banderas de proveedor sin datos por usuario;
  // memo de 60 s para que varios paneles montados a la vez no repitan
  // la misma petición. El memo se limpia al cambiar el token.
  aiStatus: () =>
    catalogMemo.get("/api/ai/status", () =>
      request<AIStatusResponse>("/api/ai/status", { auth: true }),
    ),
  aiAsk: async (question: string, signal_id?: number | null) => {
    const res = await request<AIAskResponse>("/api/ai/ask", {
      method: "POST",
      auth: true,
      body: { question, signal_id: signal_id ?? null },
      timeoutMs: AI_TIMEOUT_MS,
    });
    // Preguntar crea una explicación nueva que las lecciones resuelven
    // y resumen: invalida el memo de lecciones (2026-12-19) para que
    // el siguiente montaje del asistente las pida frescas.
    catalogMemo.invalidate("/api/ai/lessons");
    return res;
  },
  // Lecciones aprendidas (2026-12-19, velocidad): el GET corre el
  // ciclo de aprendizaje y arma el resumen en el servidor en cada
  // llamada, y AiAssistant lo pide en cada montaje del panel; memo
  // 60 s en cliente como Tendencias/Auditor (el backend no le pone
  // Cache-Control y el memo se vacía al cambiar el token). El ciclo
  // oportunista puede esperar hasta 60 s entre montajes; preguntar
  // al asistente invalida el prefijo (arriba).
  aiLessons: () =>
    catalogMemo.get<AILessonsResponse>("/api/ai/lessons", () =>
      request<AILessonsResponse>("/api/ai/lessons", { auth: true }),
    ),
  me: fetchMe,
  // P0-1 (2026-11-23): como ticker/velas/indicadores, el invitado lee
  // precios por /api/public/market/prices (misma base por perfil).
  marketPrices: async (opts?: { signal?: AbortSignal }) => {
    const base = await marketBasePath();
    return request<MarketPricesResponse>(`${base}/prices`, { auth: true, retry: true, signal: opts?.signal });
  },
  dashboard: (opts?: { signal?: AbortSignal }) =>
    request<DashboardResponse>("/api/dashboard", { auth: true, retry: true, signal: opts?.signal }),
  createOrder: (
    body: { symbol: string; side: "buy" | "sell"; quantity: string; mode: string },
    idempotencyKey: string
  ) =>
    request<OrderOut>("/api/orders", {
      method: "POST",
      auth: true,
      body,
      idempotencyKey,
    }),
};
