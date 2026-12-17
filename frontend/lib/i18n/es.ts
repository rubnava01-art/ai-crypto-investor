// Diccionario español completo (núcleo + app fusionados).
// Lo usan el servidor (metadata/SEO) y los tests; el cliente carga
// el núcleo de inmediato y la parte app con import() (ver lib/i18n.tsx).
import { dictEsCore } from "./es-core";
import { dictEsApp } from "./es-app";
import type { Dictionary } from "./types";

export const dictEs: Dictionary = { ...dictEsCore, ...dictEsApp } as Dictionary;
