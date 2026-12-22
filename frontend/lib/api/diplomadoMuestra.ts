// Dominio muestra del Diplomado (2026-12-21): desbloqueo del
// Módulo 1 con código especial validado en servidor, sin sesión.
import { request } from "./client";

export interface MuestraDesbloqueo {
  desbloqueado: boolean;
  modulo: {
    id: string;
    numero: number;
    total_modulos: number;
    lecciones: string[];
  };
  certificado: boolean;
  modulos_restantes: number;
}

export const diplomadoMuestraApi = {
  desbloquearMuestraDiplomado: (codigo: string) =>
    request<MuestraDesbloqueo>("/api/diplomado/muestra/desbloquear", {
      method: "POST",
      body: { codigo },
    }),
};
