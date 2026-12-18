"""Cache-Control for explicitly static/safe GET endpoints (M4, 2026-11-13).

Only the GET endpoints listed in _CACHEABLE_GET_PATHS get
`Cache-Control: private, max-age=60`. Everything else — dashboard,
all mutable endpoints, all user-specific reads — gets no cache
directive from this middleware (the client already sends
`cache: "no-store"` on its fetches, and no-store stays the default).

Why `private`: these responses are served to an authenticated user,
so they must never sit in a shared cache — only the user's own
browser/proxy may reuse them for 60 s. The lists are the same for
every reader (not per-user data), they just change rarely — the
invoices list carries client names/contact details, so `private`
(rather than a shared cache) is what keeps that safe.

- /api/academy/courses — academia catalog (seeded; only an admin edit
  changes it).
- /api/clases/classes — recorded/live classes registered by the admin.
- /api/inicio/posts — Inicio news feed (only changes when the admin
  posts; 60 s of staleness is acceptable for news).
- /api/recomendaciones — recommendations list (admin-curated).
- /api/videos — educational videos list (admin-curated; only an
  admin edit changes it).
- /api/correos/templates — email templates (admin-curated; only an
  admin edit changes them).
- /api/business/marketing/contenido/plantillas — content templates
  (admin-curated; only an admin edit changes them).
- /api/crear/trends — trend notes (admin-curated; only an admin
  create/delete changes them).
- /api/facturas/invoices — saved invoices list (2026-11-22; shared
  admin-managed list, the same rows for every reader — only linked
  readers are denied outright — and every in-app mutation
  create/status-change/delete invalidates the client memo, so the
  list after saving never shows stale rows; another admin's change
  in another tab can take up to 60 s to appear, the same trade-off
  already accepted for templates/trends).
- /api/talento, /api/riesgos, /api/planillas — Gestión lists
  (2026-11-24; same trade-off as invoices: shared admin-managed
  lists, every in-app mutation invalidates the client memo in
  lib/api/empresa.ts. Talento/Planillas return [] for prueba and the
  full list for admin — `private` keeps that per-browser, so one
  role's cached rows can never leak to another user; the client memo
  is also cleared on every token change.)
- /api/inventario/items — stock list (2026-11-25; same trade-off:
  same rows for every authenticated reader, only the admin writes,
  every in-app mutation invalidates the client memo in
  lib/api/inventario.ts).
- /api/desarrollo/projects — brand-development projects (2026-11-27;
  same trade-off: shared admin-managed list, only the admin writes,
  every in-app mutation invalidates the client memo in
  lib/api/desarrollo.ts). The per-project tasks list
  (/api/desarrollo/projects/{id}/tasks) is also cached since 2026-12-01
  via the prefix rule below: same rows for every reader, only the admin
  writes, and every task mutation invalidates the same client memo
  prefix, so the list after saving never shows stale rows.
- /api/business/marketing/bi/resumen, /ventas, /clientes, /costos —
  BI aggregates (2026-11-30; same trade-off: require_admin, same rows
  for every admin reader; every in-app cost mutation invalidates the
  client memo in lib/api/bi.ts, and every invoice mutation invalidates
  it too from lib/api/facturas.ts, since sales and summary depend on
  paid invoices. CRM contact changes can take up to 60 s to show in
  clientes — the same bound already accepted for the other lists.
  Query strings (range/filters) are part of the cache key, so each
  view has its own entry; the middleware matches request.url.path.)
- /api/referrals/campaigns — referral campaigns (2026-12-02; same
  trade-off: same rows for every non-linked reader, only the admin
  creates/edits/changes status, every in-app campaign mutation
  invalidates the client memo in lib/api/referidos.ts. Registering a
  referral or changing its status also changes the campaign counts,
  so those two mutations invalidate the same prefix. Query strings
  (status filter) are part of the cache key.)
- /api/dashboard/hoy — (2026-12-02, B9) the "Hoy" aggregate: same
  rows for the same user during the day, only the user's own
  mutations change it, and the 60 s staleness bound is already
  accepted for invoices/BI. NOT the full /api/dashboard (per-user
  aggregate with a wider surface) nor CRM.
- /api/referrals/campaigns/{id}/referrals — (2026-12-02, B9) the
  referrals of one campaign, same invalidation as campaigns (the
  client invalidates the "/api/referrals/campaigns" memo prefix on
  register/status change, see lib/api/referidos.ts). Parameterized,
  so it matches via _CACHEABLE_GET_PREFIXES, not the exact set.
- /api/business/marketing/citas — appointments agenda (2026-12-04;
  same trade-off: require_admin, same rows for every admin reader,
  only the admin writes via PATCH/DELETE and the shared POST, every
  in-app mutation invalidates the client memo in lib/api/marketing.ts.
  Query strings (status/from/to/contact_id) are part of the cache
  key, so each view has its own entry; the middleware matches
  request.url.path. The portal agenda (/portal/citas) is NOT cached:
  it is per linked client.)
- /api/privacidad/items — compliance checklist (2026-12-04; same
  trade-off: same rows for every authenticated reader — the GET does
  not filter per user — only the admin writes, every in-app mutation
  invalidates the client memo in lib/api/privacidad.ts.)
- /api/ajustes — Ajustador board (2026-12-05; same trade-off: same
  rows for every authenticated reader — proposals are not sensitive,
  the GET does not filter per user — only the admin writes, every
  in-app mutation invalidates the client memo in lib/api/ajustador.ts
  and the panel reloads after each save. The 2026-11-18 decision not
  to memoize the board ("it changes with every proposal") is now
  covered by that invalidation, like every other admin-managed list.)
- /api/crear/copies — copy drafts (2026-12-05; same trade-off:
  linked readers get 403, same rows for every other authenticated
  reader, only the admin generates (POST /copies/generate) or
  deletes; both mutations invalidate the client memo in
  lib/api/crear.ts.)
- /api/espacio/revelations, /api/espacio/emotions — journal and
  emotion check-ins (2026-12-07; same trade-off: same rows for every
  admin reader — prueba gets [] by Decisión 6, 2026-11-02, since
  these are the owner's personal data — only the admin writes, every
  in-app mutation invalidates the client memo in lib/api/espacio.ts
  and the panel reloads after each save. `private` keeps each list in
  the owner's own browser only, never in a shared cache.)
- /api/correos/logs — email send log (2026-12-11; same trade-off:
  same rows for every non-linked reader, only the admin creates,
  changes status or deletes, and every in-app mutation invalidates
  the client memo prefix in lib/api/correos.ts, so the log after
  saving never shows stale rows. Query strings (limit/offset) are
  part of the cache key.)
- /api/ai/status — provider/configured/demo flags (2026-12-17; same
  flags for every authenticated reader, no secret in the payload, and
  the server memo in app/ai/models.py already bounds model selection
  to one construction per minute unless configuration changes).
- /api/academy/courses/{course_id}/students — enrolments of one course
  (2026-12-09; same trade-off: require_admin, same rows for every
  admin reader, only the admin enrols/edits/removes, every in-app
  enrolment mutation invalidates the client memo prefix in
  lib/api/academy.ts, so the list after saving never shows stale
  rows. Query strings (limit/offset) are part of the cache key.)

- /api/business/{area}/notes and /api/business/{area}/tasks — Business
  notes and tasks per area (2026-12-12; same trade-off: the router
  requires the "business" module, so only admins read them, the rows
  are the same for every admin reader, only the admin writes, and
  every in-app mutation invalidates the client memo in
  lib/api/business.ts, so the list after saving never shows stale
  rows. The area segment is variable, so these go through the
  segment rule in _is_cacheable_get_path below, restricted to the
  four real areas so /api/business/marketing/* keeps its own rules.)

Deliberately NOT cached: /api/dashboard (per-user aggregate),
/api/market/prices and /api/market/ticker (live data with their own
server-side TTL + stale flag), any POST/PATCH/DELETE, and any
per-user or mutable read (CRM, correos, perfil, users).
"""
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

CACHE_CONTROL_VALUE = "private, max-age=60"

_CACHEABLE_GET_PATHS = frozenset(
    {
        "/api/academy/courses",
        "/api/clases/classes",
        "/api/inicio/posts",
        "/api/recomendaciones",
        "/api/videos",
        "/api/correos/templates",
        "/api/correos/logs",
        "/api/business/marketing/contenido/plantillas",
        "/api/crear/trends",
        "/api/facturas/invoices",
        "/api/talento",
        "/api/riesgos",
        "/api/planillas",
        "/api/inventario/items",
        "/api/desarrollo/projects",
        "/api/business/marketing/bi/resumen",
        "/api/business/marketing/bi/ventas",
        "/api/business/marketing/bi/clientes",
        "/api/business/marketing/bi/costos",
        "/api/referrals/campaigns",
        "/api/dashboard/hoy",
        "/api/business/marketing/citas",
        "/api/privacidad/items",
        "/api/ajustes",
        "/api/crear/copies",
        "/api/espacio/revelations",
        "/api/espacio/emotions",
        "/api/ai/status",
    }
)

# Parameterized GETs that get the same header (B9, 2026-12-02): each
# entry is (prefix, suffix); the middle segment is the resource id.
# Exact-path matching above cannot express them.
_CACHEABLE_GET_PREFIXES = (
    ("/api/referrals/campaigns/", "/referrals"),
    ("/api/desarrollo/projects/", "/tasks"),
    ("/api/academy/courses/", "/students"),
    # Detalle de curso (2026-12-17): la respuesta varía por principal
    # (el invitado no ve metadatos de descarga), así que es private,
    # nunca public. El sufijo vacío cubre /courses/{id}; la descarga
    # de PDF (/courses/{id}/download) se excluye en
    # _is_cacheable_get_path porque lleva su propio no-store.
    ("/api/academy/courses/", ""),
)

# Catálogo público de la Tienda (preparación Instagram/ManyChat,
# 2026-12-17): productos sin datos por usuario y sin auth — la misma
# respuesta para todo el mundo. Caché pública corta con
# stale-while-revalidate para absorber picos de tráfico sin pagar
# los ~0,8 s de la API en cada visita. El prefijo /api/tienda/products
# no alcanza a /api/tienda/admin/* (rutas distintas).
PUBLIC_CACHE_CONTROL_VALUE = "public, max-age=60, stale-while-revalidate=300"


def _is_public_catalog_path(path: str) -> bool:
    if path == "/api/tienda/products":
        return True
    if path.startswith("/api/tienda/products/"):
        slug = path[len("/api/tienda/products/"):]
        return bool(slug) and "/" not in slug
    return False


_BUSINESS_AREAS = frozenset({"marketing", "ventas", "legal", "administrativo"})


def _is_cacheable_get_path(path: str) -> bool:
    # La descarga de PDF lleva su propio `private, no-store`
    # (academy.py): el middleware nunca debe pisarlo.
    if path.endswith("/download"):
        return False
    if path in _CACHEABLE_GET_PATHS:
        return True
    if any(
        path.startswith(prefix) and path.endswith(suffix)
        and len(path) > len(prefix) + len(suffix)
        for prefix, suffix in _CACHEABLE_GET_PREFIXES
    ):
        return True
    # /api/business/{area}/notes|tasks (2026-12-12): the area segment
    # is restricted to the four real areas, so other /api/business/*
    # paths never match this rule.
    parts = path.split("/")
    return (
        len(parts) == 5
        and parts[1] == "api"
        and parts[2] == "business"
        and parts[3] in _BUSINESS_AREAS
        and parts[4] in ("notes", "tasks")
    )


class CacheControlMiddleware(BaseHTTPMiddleware):
    """Adds `Cache-Control: private, max-age=60` to 200 responses of
    the allowlisted GET endpoints only."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        if request.method == "GET" and response.status_code == 200:
            if _is_public_catalog_path(request.url.path):
                response.headers["Cache-Control"] = PUBLIC_CACHE_CONTROL_VALUE
            elif _is_cacheable_get_path(request.url.path):
                response.headers["Cache-Control"] = CACHE_CONTROL_VALUE
        return response

