// Memo en memoria para GETs de catálogo casi estáticos (2026-11-17).
//
// El backend ya marca /api/academy/courses y /api/clases/classes con
// `Cache-Control: private, max-age=60`, pero el cliente envía
// `cache: "no-store"` en cada fetch, así que la caché HTTP nunca evita
// el viaje: cada montaje de AcademyPanel y de las dos secciones de
// ClasesPanel volvía a pedir el mismo catálogo. Este memo aplica el
// mismo patrón que /me en lib/api/client.ts (TTL 60 s + deduplicación
// de peticiones en vuelo) a esos dos listados.
//
// Solo para lecturas de catálogo: nunca se memoizan datos por usuario
// ni mutables (CRM, inventario, perfil, /me ya tiene su propio memo).
// Excepción desde 2026-11-22: la lista de facturas guardadas — lista
// compartida gestionada solo por el admin, la misma para todos los
// lectores, y sus tres mutaciones (crear/cambiar estado/borrar)
// invalidan el prefijo en lib/api/facturas.ts. Excepción desde
// 2026-11-24: las listas de Gestión (talento, riesgos, planillas) en
// lib/api/empresa.ts — mismo patrón: listas compartidas gestionadas
// solo por el admin, cada mutación invalida su prefijo. Excepción
// desde 2026-11-25: la lista de inventario en lib/api/inventario.ts —
// misma para todos los lectores autenticados, solo el admin escribe,
// cada mutación (crear/editar/ajustar/borrar) invalida su prefijo.
// Excepción desde 2026-11-26: las plantillas de contenido en
// lib/api/contenido.ts — generadas por reglas en el servidor, solo el
// admin las crea/edita/borra, cada mutación invalida su prefijo.
// Excepción desde 2026-11-27: los proyectos y las tareas de Desarrollo
// de marca en lib/api/desarrollo.ts — listas compartidas gestionadas
// solo por el admin, cada mutación (crear/editar/borrar proyecto o
// tarea) invalida el prefijo /api/desarrollo/projects, que cubre ambas
// listas. Excepción desde 2026-11-28: los contactos del CRM y su
// resumen en lib/api/crm.ts — misma lista para todos los lectores
// (prueba queda fuera por require_modulo, vinculados 403), solo el
// admin escribe, cada mutación invalida el prefijo
// /api/crm/contacts, que cubre lista y resumen. Excepción desde
// 2026-11-29: el historial de envíos de Correos en lib/api/correos.ts
// — misma lista para todos los lectores (vinculados 403), solo el
// admin escribe (crear/cambiar estado/borrar), cada mutación invalida
// el prefijo /api/correos/logs, que cubre todas las páginas. Excepción
// desde 2026-11-29: la lista de usuarios en lib/api/users.ts —
// GET /api/users exige require_admin, solo el admin escribe
// (crear/editar/borrar/aprobar/rechazar), cada mutación invalida el
// prefijo /api/users. El backend NO le pone Cache-Control a propósito
// (cache_control.py): solo aplica este memo. Excepción desde
// 2026-11-30: los agregados de BI en lib/api/bi.ts — resumen, ventas, clientes y costos, misma
// lista para todos los lectores admin (require_admin en el servidor);
// cada mutación de costo invalida el prefijo
// /api/business/marketing/bi, y las mutaciones de facturas también
// lo invalidan (ventas y resumen dependen de las facturas pagadas).
// Los cambios de contactos del CRM pueden tardar hasta 60 s en verse
// en clientes. A diferencia de los anteriores, el backend SÍ los
// marca Cache-Control private max-age=60 (cache_control.py), como
// las demás listas compartidas.
// Excepción desde 2026-12-02: las campañas de referidos en
// lib/api/referidos.ts — misma lista para todos los lectores no
// vinculados, solo el admin escribe; cada mutación de campaña invalida
// el prefijo /api/referrals/campaigns, y registrar un referido o
// cambiar su estado también lo invalida porque cambian los conteos.
// El backend SÍ las marca Cache-Control private max-age=60
// (cache_control.py), como las demás listas compartidas.
// Excepción desde 2026-12-03: los referidos de una campaña en
// lib/api/referidos.ts — misma lista para todos los lectores no
// vinculados, solo el admin registra o cambia estados; ambas
// mutaciones invalidan el mismo prefijo /api/referrals/campaigns, que
// cubre también estas claves (la ruta de cambio de estado no lleva el
// id de campaña, así que no se invalida más fino). El backend SÍ los
// marca Cache-Control private max-age=60 (cache_control.py, regla de
// prefijo como las tareas de Desarrollo).
// Excepción desde 2026-12-04: la agenda de citas en
// lib/api/marketing.ts — GET exige require_admin, misma lista para
// todos los lectores admin, solo el admin escribe (el POST lo comparte
// con la reserva del cliente vinculado); cada mutación invalida el
// prefijo /api/business/marketing/citas. La agenda del portal
// (/portal/citas) NO se memoiza: es por cliente vinculado. El backend
// SÍ la marca Cache-Control private max-age=60 (cache_control.py).
// Excepción desde 2026-12-04: los ítems de Privacidad y cumplimiento
// en lib/api/privacidad.ts — mismas filas para todos los lectores
// autenticados (el GET no filtra por usuario), solo el admin escribe;
// cada mutación invalida el prefijo /api/privacidad/items. El backend
// SÍ los marca Cache-Control private max-age=60 (cache_control.py).
// Excepción desde 2026-12-05: el tablero del Ajustador en
// lib/api/ajustador.ts — mismas filas para todos los lectores
// autenticados (las propuestas no son sensibles, el GET no filtra por
// usuario), solo el admin escribe; cada mutación invalida el prefijo
// /api/ajustes y el panel recarga tras guardar. La decisión del
// 2026-11-18 de no memoizarlo queda cubierta por esa invalidación,
// como en las demás listas gestionadas por el admin. El backend SÍ
// lo marca Cache-Control private max-age=60 (cache_control.py).
// Excepción desde 2026-12-05: los borradores de copy en
// lib/api/crear.ts — mismos para todos los lectores no vinculados
// (el vinculado recibe 403), solo el admin genera o borra; ambas
// mutaciones invalidan el prefijo /api/crear/copies. El backend SÍ
// los marca Cache-Control private max-age=60 (cache_control.py).
// Excepción desde 2026-12-07: el diario de revelaciones y las
// emociones de Espacio en lib/api/espacio.ts — mismas filas para
// todos los lectores admin (prueba ve listas vacías por la Decisión 6
// del 2026-11-02: son datos personales del dueño), solo el admin
// escribe; cada mutación invalida su prefijo (/api/espacio/revelations
// o /api/espacio/emotions). El backend SÍ las marca Cache-Control
// private max-age=60 (cache_control.py), así que cada lista solo vive
// en el navegador del dueño, nunca en una caché compartida.
// Excepción desde 2026-12-09: los alumnos de un curso en
// lib/api/academy.ts — GET exige require_admin, misma lista para todos
// los lectores admin, solo el admin inscribe/edita/borra; cada
// mutación de matrícula invalida el prefijo /api/academy/courses/
// (con barra final, así que no toca el catálogo de cursos). El backend
// SÍ los marca Cache-Control private max-age=60 (cache_control.py,
// regla de prefijo como las tareas de Desarrollo).
// Excepción desde 2026-12-12: las notas y tareas de Business en
// lib/api/business.ts — el router exige el módulo "business" (solo
// admins leen), mismas filas para todo lector admin, solo el admin
// escribe; crear/editar invalidan la lista de su área y borrar
// invalida las cuatro áreas de su tipo, sin tocar BI ni citas. El
// backend SÍ las marca Cache-Control private max-age=60
// (cache_control.py, regla por segmentos de área).
// Excepción desde 2026-12-13: el historial de búsquedas de Tendencias
// en lib/api/tendencias.ts — lectura por usuario (cada quien ve solo
// su historial), así que el backend NO le pone Cache-Control (como
// /api/users) y solo aplica este memo; el memo se vacía al cambiar el
// token, así que ningún historial sobrevive a un cambio de sesión, e
// investigar una palabra clave invalida el prefijo porque escribe una
// fila nueva.
// Excepción desde 2026-12-14: el historial de auditorías web en
// lib/api/auditor.ts — lectura por usuario para quien no es admin (el
// admin ve todas), así que el backend NO le pone Cache-Control (como
// Tendencias) y solo aplica este memo; el memo se vacía al cambiar el
// token, y auditar una página invalida el prefijo porque escribe una
// fila nueva. Una auditoría de otra persona puede tardar hasta 60 s
// en aparecer en la vista del admin, el mismo margen ya aceptado en
// las demás listas.
// Excepción desde 2026-12-15: los vínculos usuario↔cliente del portal
// en lib/api/portal.ts — GET exige require_admin, mismas filas para
// todo lector admin, solo el admin crea o borra vínculos; ambas
// mutaciones invalidan el prefijo
// /api/business/marketing/portal/vinculos. El backend NO le pone
// Cache-Control a propósito (como /api/users: la lista lleva correos
// de clientes) y solo aplica este memo, que se vacía al cambiar el
// token. Las demás lecturas del portal NO se memoizan: son por
// cliente vinculado (o vista previa con ?contact_id=).
// Excepción desde 2026-12-16: el perfil propio en lib/api/perfil.ts
// — lectura por usuario (cada quien ve solo su perfil), así que el
// backend NO le pone Cache-Control (como Tendencias) y solo aplica
// este memo; el memo se vacía al cambiar el token, así que ningún
// perfil sobrevive a un cambio de sesión, y guardar el perfil
// invalida el prefijo /api/profile/me. La nota inicial de "nunca
// perfil" queda cubierta por esa invalidación y por el vaciado al
// cambiar el token, como en Tendencias y Auditor. getUserProfile
// (perfil de terceros) NO se memoiza.
// Excepción desde 2026-12-18: las campañas de marketing en
// lib/api/marketing.ts — el GET filtra por lector (el vinculado solo
// ve sus campañas, D-01), así que el backend NO le pone
// Cache-Control a propósito (como /api/users) y solo aplica este
// memo, que se vacía al cambiar el token; solo el admin escribe y
// cada mutación invalida el prefijo
// /api/business/marketing/campanas. Las campañas del portal
// (/portal/campanas) NO se memoizan: son por cliente vinculado.
// Excepción desde 2026-12-19: las lecciones del asistente IA en
// lib/api/system.ts — el GET corre el ciclo de aprendizaje y arma el
// resumen en el servidor en cada llamada, y el panel lo pide en cada
// montaje; el resumen es el mismo para todo lector autenticado, el
// backend NO le pone Cache-Control (como Tendencias) y solo aplica
// este memo, que se vacía al cambiar el token; preguntar al asistente
// (aiAsk) invalida el prefijo porque crea una explicación nueva que
// las lecciones resuelven.
// Excepción desde 2026-12-20: las ideas y el calendario de contenido
// en lib/api/contenido.ts — ambos GET filtran por lector vinculado
// (D-01), así que el backend NO les pone Cache-Control a propósito
// (como las campañas de marketing) y solo aplica este memo, que se
// vacía al cambiar el token; solo el admin escribe y cada mutación
// invalida su prefijo (/ideas o /calendario, que cubre todos los
// filtros y rangos guardados). Las plantillas de contenido no se
// memoizan en este lote.
// Excepción desde 2026-12-21: la lista y el detalle de briefs de
// marca en lib/api/contenido.ts — ambos GET exigen require_admin,
// mismas filas para todo lector admin, solo el admin escribe; el
// backend NO les pone Cache-Control y solo aplica este memo, que se
// vacía al cambiar el token. Guardar un brief invalida el prefijo
// /briefs; las mutaciones de contactos del CRM también lo invalidan
// (la lista muestra nombres y progreso por contacto) y guardar el
// brief desde el portal también (misma fila), como las facturas
// invalidan BI.
// Excepción desde 2026-12-23: los comentarios de Inicio en
// lib/api/inicio.ts — mismas filas para todo lector autenticado,
// abrir/cerrar el hilo re-pedía la lista en cada apertura; el
// backend NO les pone Cache-Control y solo aplica este memo, que se
// vacía al cambiar el token. Crear o borrar un comentario invalida
// el prefijo /api/inicio/posts/ (con barra final, no toca la lista
// de posts); un comentario de otra persona puede tardar hasta 60 s
// en verse, el mismo margen ya aceptado en las demás listas.
// Talento y
// Planillas devuelven [] para prueba y la lista completa para admin,
// pero el memo vive en el navegador de una sola sesión y se vacía al
// cambiar el token, así que una lista no sobrevive a un cambio de rol.
// Los errores NO se guardan: un fallo deja la entrada libre para reintentar. Cada
// mutación (crear/editar/borrar curso o clase) invalida su prefijo, así que la lista tras guardar nunca
// muestra datos viejos más de lo que tarda el refetch. Además, desde
// 2026-11-23 el memo se vacía entero al cambiar el token (login,
// logout o 401; lib/api/client.ts): defensa en profundidad para que
// ningún catálogo sobreviva a un cambio de sesión.
export interface CatalogMemo {
  get<T>(key: string, fetcher: () => Promise<T>): Promise<T>;
  invalidate(keyPrefix: string): void;
  /** Vacía toda la caché (2026-11-23): al cambiar el token (login,
   * logout o 401) ningún catálogo del usuario anterior debe sobrevivir
   * al siguiente; los fetches en vuelo no se guardan por la generación. */
  clear(): void;
}

export const CATALOG_MEMO_TTL_MS = 60_000;

export function createCatalogMemo(ttlMs: number = CATALOG_MEMO_TTL_MS): CatalogMemo {
  const cache = new Map<string, { at: number; data: unknown }>();
  const inflight = new Map<string, Promise<unknown>>();
  // Generación global: si una mutación invalida mientras un fetch está
  // en vuelo, su resultado ya es viejo y no debe guardarse en caché.
  let generation = 0;

  return {
    async get<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
      const hit = cache.get(key);
      if (hit && Date.now() - hit.at < ttlMs) return hit.data as T;
      const pending = inflight.get(key);
      if (pending) return pending as Promise<T>;
      const genAtStart = generation;
      const p = fetcher().then(
        (data) => {
          if (genAtStart === generation) cache.set(key, { at: Date.now(), data });
          inflight.delete(key);
          return data;
        },
        (err) => {
          inflight.delete(key);
          throw err;
        },
      );
      inflight.set(key, p);
      return p;
    },

    invalidate(keyPrefix: string) {
      generation += 1;
      for (const key of [...cache.keys()]) {
        if (key.startsWith(keyPrefix)) cache.delete(key);
      }
    },

    clear() {
      generation += 1;
      cache.clear();
    },
  };
}

/** Instancia compartida por los módulos de catálogo (academy, clases). */
export const catalogMemo = createCatalogMemo();
