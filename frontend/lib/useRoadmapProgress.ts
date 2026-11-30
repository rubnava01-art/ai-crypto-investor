// Progreso de rutas (2026-11-30): guardado en localStorage, amable con
// invitados — no hay endpoints de backend ni cuentas implicadas. Una sola
// clave versionada para todas las rutas.
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  emptyProgress,
  type RoadmapProgress,
} from "./roadmaps";

const STORAGE_KEY = "gbp-roadmaps-v1";

type StoredProgress = Record<string, RoadmapProgress>;

function readAll(): StoredProgress {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as StoredProgress;
  } catch {
    return {};
  }
}

function writeAll(all: StoredProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // localStorage lleno o bloqueado: el progreso de la sesión se
    // pierde, pero la ruta sigue usable.
  }
}

/** Progreso de una ruta: lee de localStorage al montar y escribe cada
 * cambio. `loaded` evita mostrar "0 pasos" antes de leer lo guardado. */
export function useRoadmapProgress(slug: string): {
  progress: RoadmapProgress;
  loaded: boolean;
  toggleStep: (stepId: string) => void;
  toggleProject: () => void;
  reset: () => void;
} {
  const [progress, setProgress] = useState<RoadmapProgress>(emptyProgress);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const all = readAll();
    if (all[slug]) setProgress(all[slug]);
    setLoaded(true);
  }, [slug]);

  const toggleStep = useCallback(
    (stepId: string) => {
      setProgress((prev) => {
        const done = prev.steps.includes(stepId);
        const next: RoadmapProgress = {
          ...prev,
          steps: done ? prev.steps.filter((s) => s !== stepId) : [...prev.steps, stepId],
          // Quitar un paso invalida el proyecto completado.
          project: done ? false : prev.project,
          completedAt: done ? null : prev.completedAt,
        };
        const all = readAll();
        all[slug] = next;
        writeAll(all);
        return next;
      });
    },
    [slug],
  );

  const toggleProject = useCallback(() => {
    setProgress((prev) => {
      const next: RoadmapProgress = {
        ...prev,
        project: !prev.project,
        completedAt: !prev.project ? new Date().toISOString().slice(0, 10) : null,
      };
      const all = readAll();
      all[slug] = next;
      writeAll(all);
      return next;
    });
  }, [slug]);

  const reset = useCallback(() => {
    const next = emptyProgress();
    const all = readAll();
    delete all[slug];
    writeAll(all);
    setProgress(next);
  }, [slug]);

  return { progress, loaded, toggleStep, toggleProject, reset };
}

/** Progreso resumido de todas las rutas (para la lista): pasos
 * completados por slug. Se lee una vez al montar. */
export function useAllRoadmapProgress(): Record<string, RoadmapProgress> {
  const [all, setAll] = useState<StoredProgress>({});
  useEffect(() => {
    setAll(readAll());
  }, []);
  return all;
}
