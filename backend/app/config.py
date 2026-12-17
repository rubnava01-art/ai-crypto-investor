"""Application configuration. All secrets come from environment variables only."""
import os

import bcrypt
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Grow Business Platform"
    app_version: str = "0.1.0"
    environment: str = "development"  # development | production

    database_url: str = "sqlite:///./data/app.db"

    # Auth (Phase 1: single admin user seeded from env; real user management later)
    jwt_secret_key: str = "CHANGE-ME-IN-PRODUCTION-use-a-long-random-secret"
    jwt_expire_minutes: int = 60
    admin_username: str = "admin"
    # Set ADMIN_PASSWORD_HASH (bcrypt) in production. If unset, dev default is used.
    admin_password_hash: str = ""
    # Recuperación del dueño (2026-12-17): si el admin pierde su clave
    # no había ninguna vía de vuelta (solo un admin puede resetear
    # claves y el sembrado nunca sobrescribe la fila existente). Con
    # ADMIN_RESET_PASSWORD + ADMIN_RESET_NONCE definidos en el
    # entorno (Render), el arranque aplica el reseteo UNA vez por
    # nonce: fija la clave nueva, revoca tokens y limpia el bloqueo
    # de login del admin. Cambiar el nonce permite repetirlo; sin
    # nonce nuevo, reiniciar no vuelve a tocar la clave.
    admin_reset_password: str = ""
    admin_reset_nonce: str = ""

    # Trading modes. Real mode is HARD-DISABLED in Phase 1.
    real_trading_enabled: bool = False
    default_simulation_mode: str = "simulation"  # simulation | paper

    # Demo accounts + sandbox (decisiones de Rubén 2026-11-02, las 6).
    # seed_demo_accounts: siembra la cuenta demo "prueba" SOLO cuando es
    # True Y el entorno no es producción. Por defecto False: en
    # producción nunca se siembra, aunque la variable esté puesta.
    # allow_sandbox: el modo sandbox solo funciona cuando es True
    # (setup de staging explícito). En producción es 403 siempre.
    seed_demo_accounts: bool = False
    # Precalentamiento de mercado público (entrada de prueba rápida,
    # 2026-11-24): al arrancar, un fetch real de ticker+prices llena
    # la caché para que el primer invitado no pague el fetch frío a
    # Kraken (~2,5-5 s). Best-effort y en segundo plano. En tests se
    # desactiva (WARMUP_PUBLIC_MARKET=false en tests/conftest.py):
    # varios tests asumen la caché fría (p. ej. 503 con el exchange
    # caído) y un warm-up real los contaminaría.
    warmup_public_market: bool = True
    allow_sandbox: bool = False

    # Exchange API keys (Phase 5+). Read-only keys only: no withdrawal
    # permission + IP whitelist at the exchange. Never stored in the DB.
    kraken_api_key: str = ""
    kraken_api_secret: str = ""
    coinbase_api_key: str = ""
    coinbase_api_secret: str = ""

    # Risk defaults (server-enforced from Phase 3; pure math available now)
    initial_capital_usd: str = "20.00"
    max_risk_per_trade_pct: str = "1.0"
    max_daily_loss_usd: str = "0.40"
    max_trades_per_day: int = 3

    # URL pública de la web (Fase 1 mejoras-v1, tarea 1): base de los
    # enlaces de verificación de correo. Vacía = enlace relativo
    # (/verificar-correo?token=...); PENDIENTE: requiere al dueño
    # fijarla en producción junto con el proveedor de correo.
    public_base_url: str = ""

    # Email alerts (Phase 7). If unset, alerts are logged, not sent.
    alert_smtp_host: str = ""
    alert_smtp_port: int = 587
    alert_smtp_user: str = ""
    alert_smtp_password: str = ""
    alert_email_from: str = "alerts@localhost"
    alert_email_to: str = ""

    # CORS: comma-separated list of allowed frontend origins.
    # Default covers local dev and the Render production frontend.
    cors_origins: str = "http://localhost:3000,https://crypto-investor-web.onrender.com"

    # AI assistant model (Phase 7+). Default is the local stub (no network,
    # answers labeled DEMO). Set ai_provider=openai-compatible plus the
    # three vars below to use a real OpenAI-compatible endpoint. The key
    # never leaves the backend.
    ai_provider: str = "stub"  # stub | openai-compatible
    ai_api_url: str = ""
    ai_api_key: str = ""
    ai_model: str = ""


settings = Settings()


def build_git_sha() -> str:
    """Identify the deployed build (Fase 3, M14/quick-win #3): Render
    injects RENDER_GIT_COMMIT; GIT_SHA covers other hosts. Never a
    hardcoded SHA, never a .git read at runtime (the container has no
    .git): "unknown" when neither env var exists."""
    return (
        os.environ.get("GIT_SHA", "").strip()
        or os.environ.get("RENDER_GIT_COMMIT", "").strip()
        or "unknown"
    )


def build_timestamp_utc() -> str | None:
    """Build timestamp when the deploy pipeline provides one
    (BUILD_TIMESTAMP env); None otherwise — never invented."""
    value = os.environ.get("BUILD_TIMESTAMP", "").strip()
    return value or None


def validate_cors_origins(cors_origins: str) -> None:
    """Fail closed (Fase 3, M11): '*' combined with credentials makes
    Starlette reflect ANY origin with credentials attached — the API
    would be callable from any website with the user's token. Refuse
    to start in that configuration instead of serving it."""
    origins = [o.strip() for o in (cors_origins or "").split(",") if o.strip()]
    if "*" in origins:
        raise RuntimeError(
            "Refusing to start: CORS_ORIGINS contains '*' with "
            "allow_credentials=True. List explicit frontend origins."
        )


def assert_production_secrets(s: "Settings | None" = None) -> None:
    """Fail closed en producción: negarse a arrancar sin secretos reales.

    Solo se activa cuando environment == "production" o RENDER == "true"
    (Render inyecta RENDER=true en sus servicios). En local y en tests no
    hace nada. La comparación usa el valor por defecto del propio campo
    (Settings.model_fields), sin escribirlo en ningún informe.
    """
    st = s or settings
    if st.environment != "production" and os.environ.get("RENDER") != "true":
        return
    default_secret = Settings.model_fields["jwt_secret_key"].default
    if (
        st.jwt_secret_key == default_secret
        or len(st.jwt_secret_key) < 32
        or not st.admin_password_hash
    ):
        raise RuntimeError(
            "Refusing to start in production without real secrets: set "
            "JWT_SECRET_KEY (long, random) and ADMIN_PASSWORD_HASH (bcrypt) "
            "in the API service environment."
        )


def assert_production_admin_not_default(
    password_hash: str | None, s: "Settings | None" = None
) -> None:
    """Fail closed en producción: negarse a arrancar si la contraseña
    ALMACENADA del admin sigue siendo la de fábrica ("admin").

    Protocolo Nukitch 2026-12-03 (cierra el hueco A3-4 de la auditoría
    2026-12-02): assert_production_secrets() solo mira variables de
    entorno, no el hash guardado. Una BD sembrada en dev (admin/admin)
    y luego promovida a producción pasaba el arranque. Esta
    comprobación mira el hash real de la fila del admin.

    Solo se activa cuando environment == "production" o RENDER ==
    "true". En local y en tests no hace nada. `password_hash` es el
    hash bcrypt guardado (o None si no hay fila admin: nada que
    comprobar aquí; el seed de producción crea el admin desde
    ADMIN_PASSWORD_HASH, ya exigido por assert_production_secrets).
    Un hash con formato inválido no es el de fábrica: no se bloquea
    por eso (el login ya lo rechazaría). No cambia ninguna contraseña
    ni toca las credenciales demo.
    """
    st = s or settings
    if st.environment != "production" and os.environ.get("RENDER") != "true":
        return
    if not password_hash:
        return
    try:
        is_default = bcrypt.checkpw(b"admin", password_hash.encode("utf-8"))
    except (ValueError, TypeError):
        return
    if is_default:
        raise RuntimeError(
            "Refusing to start in production: the stored admin account "
            "still uses the default password. Change the admin password "
            "and restart."
        )
