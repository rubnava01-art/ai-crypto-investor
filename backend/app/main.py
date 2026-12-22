"""Grow Business Platform — Phase 1 API skeleton (+ Phase 2 market data)."""
import asyncio
import datetime as dt
import logging
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from app.config import (
    assert_production_admin_not_default,
    assert_production_secrets,
    build_git_sha,
    settings,
    validate_cors_origins,
)

logger = logging.getLogger("ai-crypto-investor")
from app.core.security import hash_password
from app.core.state import state
from app.data import ingest
from app.database import Base, SessionLocal, engine
from app.models.tables import Signal, StrategyVersion, SystemEvent, User


def seed_demo_data() -> None:
    """Create tables and seed the admin user + DEMO content (Phase 1 only).

    Corrida 2026-12-02 (B2, A2-3): en producción Alembic es la fuente
    de esquema y create_all NO corre al arrancar; solo queda como red
    de seguridad en tests/dev (environment != "production").
    """
    if settings.environment != "production":
        Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            pwd_hash = settings.admin_password_hash or hash_password("admin")
            db.add(
                User(
                    username=settings.admin_username,
                    password_hash=pwd_hash,
                    is_admin=True,
                )
            )
        # Super admin tier (Acceso, 2026-10-26): the owner admin account
        # holds the top tier. Runs on every startup (not only on empty DB)
        # so existing databases gain it without a migration.
        from app.models.tables import SuperAdminGrant

        owner = db.query(User).filter(User.username == settings.admin_username).first()
        if owner is not None and (
            db.query(SuperAdminGrant)
            .filter(SuperAdminGrant.user_id == owner.id)
            .first()
            is None
        ):
            db.add(SuperAdminGrant(user_id=owner.id))
            db.commit()
        # Recuperación del dueño (2026-12-17): reseteo de la clave del
        # admin por variables de entorno, una vez por nonce. Solo quien
        # controla el entorno (Render) puede dispararlo; el nonce
        # aplicado queda registrado como hash en SystemEvent para que
        # un reinicio no lo repita. Revoca tokens y limpia el bloqueo
        # de login: la clave nueva entra de inmediato.
        reset_password = getattr(settings, "admin_reset_password", "") or ""
        reset_nonce = getattr(settings, "admin_reset_nonce", "") or ""
        if owner is not None and reset_password and reset_nonce:
            import hashlib as _hashlib

            from app.core.rate_limit import login_lockout
            from app.core.security import revoke_user_tokens

            nonce_hash = _hashlib.sha256(
                reset_nonce.encode("utf-8")
            ).hexdigest()
            applied = (
                db.query(SystemEvent)
                .filter(
                    SystemEvent.category == "admin_password_reset",
                    SystemEvent.message == nonce_hash,
                )
                .first()
            )
            if applied is None:
                if len(reset_password) < 12:
                    logger.error(
                        "ADMIN_RESET_PASSWORD ignorado: debe tener al menos 12 caracteres."
                    )
                else:
                    owner.password_hash = hash_password(reset_password)
                    revoke_user_tokens(owner)
                    db.add(
                        SystemEvent(
                            level="warning",
                            category="admin_password_reset",
                            message=nonce_hash,
                        )
                    )
                    db.commit()
                    login_lockout.clear_user(owner.username.lower(), db)
                    logger.warning(
                        "Clave del admin restablecida por ADMIN_RESET_NONCE (una vez por nonce)."
                    )
        # Demo read-only "prueba" account (view + tests only, no controls).
        # Decisión de Rubén 2026-11-02: la siembra ocurre SOLO con el flag
        # explícito SEED_DEMO_ACCOUNTS=true Y fuera de producción. En
        # producción nunca se crea. Una fila "prueba" que ya exista en la
        # base NO se borra aquí: borrarla es destructivo y necesita su
        # palabra aparte; solo se deja de sembrar.
        if settings.seed_demo_accounts and settings.environment != "production":
            if db.query(User).filter(User.username == "prueba").first() is None:
                db.add(
                    User(
                        username="prueba",
                        password_hash=hash_password("prueba"),
                        is_admin=False,
                    )
                )
        sv = db.query(StrategyVersion).order_by(StrategyVersion.id).first()
        if sv is None:
            sv = StrategyVersion(
                name="trend-momentum",
                version="0.1.0",
                config_json={
                    "timeframe": "1h",
                    "symbols": ["BTC/USD", "ETH/USD"],
                    "max_trades_per_day": 3,
                },
                status="draft",
                notes="DEMO skeleton — real strategy logic arrives in Phase 3.",
            )
            db.add(sv)
            db.flush()  # populate sv.id (never assume it is 1: the sequence may
            # have advanced after a rolled-back insert, e.g. on Postgres)
        if db.query(Signal).count() == 0:
            now = dt.datetime.now(dt.timezone.utc)
            db.add_all(
                [
                    Signal(
                        strategy_version_id=sv.id,
                        symbol="BTC/USD",
                        side="hold",
                        reason="DEMO: waiting for real market data (Phase 2).",
                        status="demo",
                        created_at=now,
                    ),
                    Signal(
                        strategy_version_id=sv.id,
                        symbol="ETH/USD",
                        side="hold",
                        reason="DEMO: waiting for real market data (Phase 2).",
                        status="demo",
                        created_at=now,
                    ),
                ]
            )
        if db.query(SystemEvent).count() == 0:
            db.add(
                SystemEvent(
                    level="info",
                    category="system",
                    message="Phase 1 skeleton initialized. All data shown is DEMO.",
                )
            )
        # Grow Business Platform — Fase 2: seed the REAL Academia catalog
        # (Hotmart ebooks + Pack + Academy) into the Estudiar module.
        from app.api.academy import seed_academy_catalog

        seed_academy_catalog(db)
        # Grow Business Platform — Fase 3: seed the trends panel with the
        # topics Rubén actually published on Threads (vía @tecnologia).
        from app.api.crear import seed_trend_notes

        seed_trend_notes(db)
        # Módulo Privacidad (2026-10-28): seed the compliance checklist
        # Rubén defined (20 items in 6 categories) when empty.
        from app.api.privacidad import seed_privacidad_items

        seed_privacidad_items(db)
        # Tienda (2026-12-03): seed the REAL offers only (Hotmart ebooks
        # + Pack + Academia + 3 servicios), idempotent by slug; the
        # PayPal link of the Academia is excluded (403 to automated
        # checks Dec 2-3) — Square only. See app/api/tienda.py.
        from app.api.tienda import seed_store_products

        seed_store_products(db)
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Fail closed en producción antes de sembrar nada (corrida 3 agentes).
    assert_production_secrets()
    # Nukitch 2026-12-03 (A3-4): la contraseña ALMACENADA del admin
    # tampoco puede ser la de fábrica en producción. Se comprueba
    # ANTES del seed (BD ya sembrada en dev y promovida) y se repite
    # DESPUÉS del seed (BD vacía sembrada desde ADMIN_PASSWORD_HASH:
    # si ese hash fuese el de "admin", el primer chequeo no lo vería).
    # En dev/tests es no-op.
    _guard_db = SessionLocal()
    try:
        _admin = (
            _guard_db.query(User)
            .filter(User.username == settings.admin_username)
            .first()
        )
        assert_production_admin_not_default(
            _admin.password_hash if _admin is not None else None
        )
    finally:
        _guard_db.close()
    # Entrada de prueba rápida (2026-11-24): el warm-up se lanza LO
    # PRIMERO del lifespan, antes del seed (no toca la BD): cada
    # milisegundo que el fetch a Kraken corre durante el arranque es
    # un milisegundo menos que espera el primer invitado que se une
    # al vuelo con single-flight. Best-effort y en segundo plano, no
    # bloquea el arranque. Desactivable con WARMUP_PUBLIC_MARKET=false
    # (los tests lo desactivan).
    warmup_task = None
    if settings.warmup_public_market:
        warmup_task = asyncio.create_task(_warm_public_market_cache())
    # B2 (2026-12-02): medir cuánto tarda el seed + restore en cada
    # arranque (antes no había ninguna marca temporal de este tramo).
    _lifespan_t0 = time.monotonic()
    seed_demo_data()
    # Nukitch 2026-12-03 (A3-4, segunda pasada): ver comentario junto
    # a assert_production_secrets() arriba — cubre la BD vacía que el
    # seed acaba de poblar desde ADMIN_PASSWORD_HASH.
    _guard_db = SessionLocal()
    try:
        _admin = (
            _guard_db.query(User)
            .filter(User.username == settings.admin_username)
            .first()
        )
        assert_production_admin_not_default(
            _admin.password_hash if _admin is not None else None
        )
    finally:
        _guard_db.close()
    # Fase 2/3: restore persisted runtime state + reconcile crash
    # leftovers BEFORE the scanner loop starts, so the loop never runs
    # on reset (in-memory) state. Never breaks boot: a failure here is
    # logged, not fatal — the app must still serve (the old behavior
    # was "reset state", which is the safe fallback).
    db = SessionLocal()
    try:
        from app.core.runtime import reconcile_stale_pending_orders, restore_runtime_state

        summary = restore_runtime_state(db)
        stale = reconcile_stale_pending_orders(db)
        logger.info(
            "build git_sha=%s runtime=%s stale_pending_reconciled=%s",
            build_git_sha(),
            summary,
            stale,
        )
    except Exception:  # noqa: BLE001 - boot must not die on restore
        logger.exception("runtime restore/reconciliation failed; using in-memory state")
    finally:
        db.close()
    logger.info(
        "lifespan seed+restore took %.2fs",
        time.monotonic() - _lifespan_t0,
    )
    task = asyncio.create_task(_scanner_loop())
    # Precalentar la caché de mercado público en segundo plano, sin
    # bloquear el arranque (la tarea se creó al inicio del lifespan).
    # El primer invitado pagaba el fetch frío a Kraken (ticker ~2,5-3,6 s,
    # prices ~4,7-5 s); el warm-up hace exactamente ese mismo fetch
    # real una vez al arrancar, así que si el invitado llega después
    # encuentra la caché caliente (~2 ms). Si llega durante el warm-up,
    # el single-flight de app.api.market lo une al fetch en vuelo en
    # vez de lanzar otro. Best-effort: si el exchange falla, la caché
    # queda vacía y el primer invitado sigue el camino normal (fetch
    # síncrono o 503/stale, como hoy). No se inventa ningún dato y no
    # toca el escáner.
    yield
    task.cancel()
    if warmup_task is not None:
        warmup_task.cancel()


async def _warm_public_market_cache() -> None:
    """Precalienta ticker + prices públicos tras el arranque.

    En hilos aparte (los fetch son síncronos) y en paralelo entre sí:
    ticker ~2,5 s y prices ~4,7 s en serie tardaban ~7 s; en paralelo
    el warm-up completo queda en ~5 s. Llama a los propios endpoints
    públicos con un principal invitado interno: la caché se llena
    exactamente como con una petición real (mismo TTL, mismos datos).
    """
    try:
        await asyncio.gather(
            asyncio.to_thread(_warm_ticker_sync),
            asyncio.to_thread(_warm_prices_sync),
            return_exceptions=True,
        )
    except Exception:  # noqa: BLE001 - best-effort, nunca rompe el arranque
        logger.exception("public market warm-up failed; first guest warms the cache")


def _warm_ticker_sync() -> None:
    from app.api import public_market
    from app.core.security import Guest

    try:
        public_market.get_public_ticker(
            symbol="BTC/USD",
            exchange="kraken",
            principal=Guest(guest_id="warmup"),
        )
    except Exception:  # noqa: BLE001 - best-effort
        logger.warning("public market warm-up: ticker BTC/USD failed")


def _warm_prices_sync() -> None:
    from app.api import public_market
    from app.core.security import Guest

    try:
        public_market.get_public_prices(exchange="kraken", principal=Guest(guest_id="warmup"))
    except Exception:  # noqa: BLE001 - best-effort
        logger.warning("public market warm-up: prices failed")


async def _scanner_loop() -> None:
    """Phase 2: while the scanner flag is on, ingest 1h candles every 60s.

    Runs in-process (single worker assumption, declared in README).
    """
    await asyncio.sleep(5)  # let the app finish starting
    while True:
        try:
            # Retention (Fase 3, M5): at most once a day, best-effort,
            # independent of the scanner flag — growth tables prune even
            # when the scanner is off.
            try:
                from app.core.retention import maybe_daily_prune

                _ret_db = SessionLocal()
                try:
                    maybe_daily_prune(_ret_db)
                finally:
                    _ret_db.close()
            except Exception:  # noqa: BLE001 - retention never kills the loop
                pass
            if state.scanner_running:
                db = SessionLocal()
                try:
                    for symbol in ("BTC/USD", "ETH/USD"):
                        try:
                            ingest.ingest_ohlcv(db, "kraken", symbol, "1h", limit=100)
                        except Exception as e:  # noqa: BLE001 - never kill the loop
                            db.add(
                                SystemEvent(
                                    level="warn",
                                    category="scanner",
                                    message=f"ingest failed for {symbol}: {type(e).__name__}",
                                )
                            )
                            db.commit()
                    # Continuous paper trading (Phase 4)
                    if state.simulation_mode == "paper":
                        try:
                            from app.paper import trader as paper_trader

                            summary = paper_trader.paper_cycle(db)
                            if summary["opened"] or summary["closed"]:
                                db.add(
                                    SystemEvent(
                                        level="info",
                                        category="paper",
                                        message=f"paper cycle: opened={summary['opened']} closed={summary['closed']}",
                                    )
                                )
                                db.commit()
                        except Exception as e:  # noqa: BLE001
                            db.rollback()
                            db.add(
                                SystemEvent(
                                    level="error",
                                    category="paper",
                                    message=f"paper cycle failed: {type(e).__name__}",
                                )
                            )
                            db.commit()
                finally:
                    db.close()
        except Exception:  # noqa: BLE001 - loop must survive
            pass
        await asyncio.sleep(60)


def create_app() -> FastAPI:
    from app.ai import api as ai_api
    from app.api import academy, acceso, certificados, progreso_cursos, analitica, auditoria, ajustador, analizador, asistente, auth, auditor, backtest, bi, business, chat, clases, contacto, contenido, correos, crear, crm, dashboard, desarrollo, empresa_usa, espacio, grants_usa, asesoria_deudas, diplomado_muestra, exchange, facturas, inicio, inventario, market, marketing, misc, portfolio, portal, privacidad, profile, public_market, recomendaciones, referrals, signals, strategy, suscripciones, system, talento_riesgos_planillas, tendencias, tienda, two_factor, users, mis_datos

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        lifespan=lifespan,
    )

    # Handlers globales (corrida 3 agentes): un IntegrityError ya no es un
    # 500 crudo sino un 409 explicable, y cualquier otro fallo inesperado
    # devuelve un 500 con ID de correlación sin filtrar trazas al cliente.
    # Las HTTPException existentes no se ven afectadas (su handler propio
    # tiene prioridad en Starlette).
    @app.exception_handler(IntegrityError)
    async def integrity_error_handler(request, exc):
        return JSONResponse(
            status_code=409,
            content={
                "detail": "La operación viola una regla de integridad de datos "
                "(registro relacionado o duplicado)."
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_error_handler(request, exc):
        error_id = uuid.uuid4().hex[:12]
        # Fase 8 mejoras-v1, tarea 2: registro centralizado mínimo de
        # errores 500 — ruta, método y marca temporal UTC explícita en
        # el mensaje (el formato del logger no garantiza fecha). Sin
        # datos personales: nunca se registran contraseñas, tokens ni
        # cuerpos de login/registro (aquí solo van método y ruta).
        # Dónde se consultan: logs del servidor (salida estándar; en
        # Render, pestaña Logs del servicio). La traza completa va al
        # log con logger.exception; al cliente solo llega error_id.
        logger.exception(
            "error 500 [%s] %s %s %s",
            error_id,
            dt.datetime.now(dt.timezone.utc).isoformat(),
            request.method,
            request.url.path,
        )
        return JSONResponse(
            status_code=500,
            content={"detail": "Error interno del servidor.", "error_id": error_id},
        )
    # Fail closed (Fase 3, M11): '*' + credentials must never serve.
    validate_cors_origins(settings.cors_origins)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        # Optimiza 2026-12-22: preflight cacheado 1 día (antes ~600 s
        # por defecto): menos OPTIONS en visitas repetidas.
        max_age=86400,
    )
    from app.core.hardening import SecurityHeadersMiddleware
    from app.core.metrics import MetricsMiddleware

    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(MetricsMiddleware)
    # M4 (2026-11-13): Cache-Control: private, max-age=60 ONLY on the
    # explicitly allowlisted near-static GETs (see
    # app/core/cache_control.py). No-store stays the default elsewhere.
    from app.core.cache_control import CacheControlMiddleware

    app.add_middleware(CacheControlMiddleware)
    # Added last = outermost: compresses every JSON response (typical
    # list/dashboard payloads shrink ~70-80% on the wire). Binary PDF
    # downloads are already compressed and stay untouched in practice.
    app.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=6)  # nivel 6: casi mismo tamaño, menos CPU que el 9 por defecto (2026-12-22)
    # Outermost of all (added last): global 120s request timeout (M16).
    from app.core.timeout import RequestTimeoutMiddleware

    app.add_middleware(RequestTimeoutMiddleware)
    app.include_router(auth.router)
    app.include_router(two_factor.router)
    app.include_router(acceso.router)
    app.include_router(auditoria.router)
    app.include_router(system.router)
    app.include_router(portfolio.router)
    app.include_router(signals.router)
    app.include_router(misc.strategies_router)
    app.include_router(misc.scanner_router)
    app.include_router(misc.simulation_router)
    app.include_router(misc.operations_router)
    app.include_router(misc.risk_router)
    app.include_router(misc.logs_router)
    app.include_router(market.router)
    # Corrección P0-1 (2026-11-23): mercado público de solo lectura para
    # invitado/prueba, junto al router de mercado (misma caché/servicio).
    app.include_router(public_market.router)
    app.include_router(strategy.router)
    app.include_router(backtest.router)
    app.include_router(exchange.router)
    app.include_router(users.router)
    app.include_router(crm.router)
    app.include_router(academy.router)
    app.include_router(empresa_usa.router)
    app.include_router(grants_usa.router)
    app.include_router(asesoria_deudas.router)
    app.include_router(diplomado_muestra.router)
    app.include_router(certificados.router)
    app.include_router(progreso_cursos.router)
    app.include_router(crear.router)
    app.include_router(referrals.router)
    app.include_router(business.router)
    # NEST 2026-11-17: 4 módulos dentro de Negocio > Marketing, paraguas
    # /api/business/marketing/* (plan conjunto §3). Registrados junto a
    # business.router; nada de rutas de nivel superior.
    app.include_router(marketing.router)
    app.include_router(portal.router)
    app.include_router(contenido.router)
    app.include_router(bi.router)
    app.include_router(espacio.router)
    app.include_router(facturas.router)
    app.include_router(clases.router)
    app.include_router(correos.router)
    app.include_router(contacto.router)
    app.include_router(dashboard.router)
    app.include_router(profile.router)
    app.include_router(chat.router)
    app.include_router(recomendaciones.router)
    app.include_router(desarrollo.router)
    app.include_router(tendencias.router)
    app.include_router(auditor.router)
    app.include_router(privacidad.router)
    app.include_router(mis_datos.router)
    app.include_router(inicio.router)
    app.include_router(inventario.router)
    app.include_router(tienda.router)
    app.include_router(talento_riesgos_planillas.talento_router)
    app.include_router(talento_riesgos_planillas.riesgos_router)
    app.include_router(talento_riesgos_planillas.planillas_router)
    app.include_router(ajustador.ajustes_router)
    app.include_router(ajustador.videos_router)
    app.include_router(analizador.router)
    app.include_router(asistente.router)
    app.include_router(suscripciones.router)
    app.include_router(analitica.router)
    app.include_router(ai_api.router)
    return app


app = create_app()
