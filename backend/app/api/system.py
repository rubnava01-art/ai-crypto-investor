"""System status endpoints. /api/health is public; /api/system/* need auth.

Fase 3 (M14): health and system status used to disagree — health said
"live" when the real flag was on while system_status hardcoded
mode="demo", exchange_connected=False, data_source="DEMO" always. Now
both derive from the same facts: mode follows the real-trading flag,
exchange_connected follows the read-only adapter configuration (no
network call), and health carries the build git_sha + timestamp so a
stale Render deploy is visible instead of guessed.
"""
import datetime as dt
import os
import threading
import time

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import database
from app.config import build_git_sha, build_timestamp_utc, settings
from app.core.security import get_current_user, require_admin
from app.core.state import state
from app.database import get_db
from app.exchange import adapter
from app.models.tables import User
from app.schemas.api import HealthResponse, SystemStatus, utc_now_iso

router = APIRouter(tags=["system"])


def _alembic_head() -> str:
    """Revisión cabeza de Alembic según los archivos de migración
    (sin tocar la BD). "unknown" si no hay una única cabeza."""
    try:
        from alembic.config import Config
        from alembic.script import ScriptDirectory

        backend_dir = os.path.dirname(
            os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        )
        cfg = Config()
        cfg.set_main_option(
            "script_location", os.path.join(backend_dir, "alembic")
        )
        heads = ScriptDirectory.from_config(cfg).get_heads()
        return heads[0] if len(heads) == 1 else "unknown"
    except Exception:
        return "unknown"


# Corrida 2026-12-02 (B1, A2-6): la cabeza de Alembic solo cambia con
# un deploy, nunca en runtime: se calcula UNA vez al arrancar (import
# del módulo) y se reutiliza en cada sondeo, en vez de parsear los
# archivos de migración desde disco en cada petición a /api/health.
ALEMBIC_HEAD = _alembic_head()


_DB_STATUS_CACHE_TTL_S = 30.0
_db_status_cache: tuple[int, str, float, tuple[str, str]] | None = None
_db_status_cache_lock = threading.Lock()


def _probe_db_status_and_migrations(head: str) -> tuple[str, str]:
    """Sondea BD + migraciones con una sola consulta en el camino feliz.

    Antes se hacía SELECT 1, se listaban todas las tablas con el
    inspector y luego se leía alembic_version. Ahora la lectura de la
    versión prueba también la conexión; solo si esa tabla no existe o
    la consulta falla se hace un SELECT 1 de reserva para distinguir
    «BD caída» de «migraciones desconocidas».
    """
    try:
        with database.engine.connect() as conn:
            if head == "unknown":
                conn.execute(text("SELECT 1"))
                return "ok", "desconocido"
            row = conn.execute(
                text("SELECT version_num FROM alembic_version LIMIT 1")
            ).fetchone()
            if row is None:
                return "ok", "desconocido"
            return "ok", "al_dia" if row[0] == head else "pendientes"
    except Exception:
        try:
            with database.engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            return "ok", "desconocido"
        except Exception:
            return "error", "desconocido"


def clear_db_status_cache() -> None:
    """Vacía el memo de salud de BD (pruebas)."""
    global _db_status_cache
    with _db_status_cache_lock:
        _db_status_cache = None


def _db_status_and_migrations(head: str) -> tuple[str, str]:
    """Salud de BD memoizada 30 s solo cuando la BD responde.

    El keep-warm y los monitores pueden sondear /api/health muy seguido;
    reutilizar un «ok» reciente evita abrir conexión y consultar en
    cada golpe. Un error nunca se cachea: la recuperación se detecta
    en la siguiente petición.
    """
    global _db_status_cache
    now = time.monotonic()
    # La identidad del engine forma parte de la clave: si el proceso
    # cambia de engine (pruebas o reconfiguración), un «ok» anterior
    # nunca debe tapar el estado del engine nuevo.
    engine_id = id(database.engine)
    with _db_status_cache_lock:
        if _db_status_cache is not None:
            cached_engine_id, cached_head, expires_at, cached_status = _db_status_cache
            if cached_engine_id == engine_id and cached_head == head and now < expires_at:
                return cached_status
    status = _probe_db_status_and_migrations(head)
    if status[0] == "ok":
        with _db_status_cache_lock:
            _db_status_cache = (
                engine_id,
                head,
                time.monotonic() + _DB_STATUS_CACHE_TTL_S,
                status,
            )
    return status


@router.get("/api/health", response_model=HealthResponse)
def health():
    # La forma de la respuesta NO cambia (B1): mismos campos.
    database_status, migraciones = _db_status_and_migrations(ALEMBIC_HEAD)
    return HealthResponse(
        version=settings.app_version,
        mode="live" if settings.real_trading_enabled else "demo",
        timestamp_utc=utc_now_iso(),
        git_sha=build_git_sha(),
        built_utc=build_timestamp_utc(),
        database=database_status,
        alembic_head=ALEMBIC_HEAD,
        migraciones=migraciones,
    )


@router.get("/api/system/status", response_model=SystemStatus)
def system_status(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    live = bool(settings.real_trading_enabled)
    return SystemStatus(
        mode="live" if live else "demo",
        exchange_connected=adapter.is_configured(),
        scanner_running=state.scanner_running,
        simulation_mode=state.simulation_mode,  # type: ignore[arg-type]
        kill_switch=state.kill_switch,
        data_source="LIVE" if live else "DEMO",
        # Fase 5 (2026-11-23, P2-2): última ingesta REAL, no now().
        # Máxima open_time de las velas guardadas; si aún no hay
        # velas, último evento de scanner; si tampoco hay, None
        # ("sin ingesta todavía") en vez de una hora inventada.
        last_update_utc=_last_ingest_utc(db),
    )


def _last_ingest_utc(db: Session | None) -> str | None:
    """Última ingesta real de mercado (o None si nunca hubo).

    Si `db` no es una sesión real (llamada directa sin sesión, p.
    ej. desde otro handler), abre una propia con SessionLocal.
    """
    from sqlalchemy import func

    from app.models.tables import MarketCandle, SystemEvent

    if db is None or not isinstance(db, Session):
        own = database.SessionLocal()
        try:
            return _last_ingest_utc(own)
        finally:
            own.close()
    ultima_vela = db.query(func.max(MarketCandle.open_time_utc)).scalar()
    if ultima_vela is not None:
        value = ultima_vela
    else:
        ultimo_scanner = (
            db.query(func.max(SystemEvent.created_at))
            .filter(SystemEvent.category == "scanner")
            .scalar()
        )
        value = ultimo_scanner
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=dt.timezone.utc)
    return value.isoformat()


@router.get("/api/system/metrics")
def system_metrics(user: User = Depends(require_admin)):
    # B6 (corrida seguridad 2026-11-23): contadores y latencias
    # internas, solo admin. Sin llamador no-admin en el frontend.
    from app.core.metrics import snapshot

    return snapshot()
