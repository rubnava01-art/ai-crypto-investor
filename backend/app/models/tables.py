"""SQLAlchemy models. All timestamps are UTC. All money uses Numeric (Decimal)."""
import datetime as dt
from decimal import Decimal

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


class User(Base):
    __tablename__ = "users"
    # F2 (corrección Fase 1 mejoras-v1): el correo es único entre
    # cuentas (Postgres y SQLite permiten varios NULL: las cuentas sin
    # correo no chocan). La unicidad en la BD es el respaldo de la
    # comprobación previa del registro/cambio de correo; sin ella dos
    # cuentas podían registrar/verificar el mismo correo.
    __table_args__ = (UniqueConstraint("email", name="uq_users_email"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # Credential version (Fase 2, B1): every issued token carries this
    # value ("tv"). Bumping it — on password change or role downgrade —
    # invalidates all tokens issued before the bump. New accounts start
    # at 0; the column arrives via Alembic migration, never create_all
    # alone, on existing databases.
    token_version: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    # Perfil editable (paquete 2026-10-28): nombre, correo, dirección y
    # foto. Todo opcional y vacío al inicio — nunca se inventa contenido.
    # La foto es un data URL (base64, máx. ~500KB) guardado en la DB para
    # que sobreviva a los reinicios del tier gratuito de Render (sin disco).
    display_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    avatar_data_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Perfil rediseño 2026-11-17 (tarjeta de red): bio, ubicación,
    # negocio (handle + descripción) y habilidades. Todo opcional y
    # vacío al inicio — nunca se inventa contenido.
    bio: Mapped[str | None] = mapped_column(String(280), nullable=True)
    location: Mapped[str | None] = mapped_column(String(120), nullable=True)
    business_handle: Mapped[str | None] = mapped_column(String(64), nullable=True)
    business_description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    skills: Mapped[list | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    # Plan elegido al registrarse (2026-11-13, A2): la tarjeta de plan
    # de la landing enlaza a /login?mode=register&plan=<clave> y el
    # registro guarda la elección para que el admin la vea en Control
    # de usuarios antes de aprobar. Nullable: las cuentas viejas y los
    # registros sin plan no tienen nada que guardar. Valores canónicos:
    # "esencial" | "crecimiento" | "total" (claves de t.planes /
    # PLAN_CARD_IDS sin el prefijo "plan-"). Llega por migración
    # Alembic, nunca solo con create_all, en BD existentes.
    requested_plan: Mapped[str | None] = mapped_column(String(32), nullable=True)
    # 2FA TOTP (Fase 1 mejoras-v1, tarea 3): obligatorio para admin y
    # super admin una vez activado. El secreto se guarda en claro en
    # la BD (sin cifrado en reposo: riesgo conocido, ver two_factor.py);
    # los códigos de recuperación se guardan solo como SHA-256.
    totp_secret: Mapped[str | None] = mapped_column(String(64), nullable=True)
    totp_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    totp_recovery_codes: Mapped[list | None] = mapped_column(JSON, nullable=True)
    # el usuario confirmó su correo con el token. Solo importa cuando
    # `email` tiene valor: las cuentas sin correo (todas las viejas y
    # los registros sin correo) no pasan por verificación. Los admin
    # están exentos del bloqueo de login (son operadores de confianza).
    email_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # Aceptación de Términos y Privacidad (Fase 2 mejoras-v1, tarea 1):
    # fecha en que el usuario aceptó los textos legales al registrarse.
    # NULL en cuentas viejas (registradas antes de existir el checkbox)
    # y en cuentas creadas por un admin desde Control de usuarios.
    # Llega por migración Alembic, nunca solo con create_all, en BD
    # existentes.
    terms_accepted_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    # Último inicio de sesión correcto (Fase 8 mejoras-v1, tarea 4):
    # lo estampa el login al emitir el token. NULL = nunca ha entrado
    # (cuenta aprobada pero sin primer acceso). Sirve para detectar
    # inactividad y ofrecer reactivación; nunca se usa para bloquear.
    # Llega por migración Alembic, nunca solo con create_all, en BD
    # existentes.
    last_login_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    # Origen de captación UTM (preparación Instagram/ManyChat,
    # 2026-12-17): los parámetros utm_* de la URL con la que la
    # persona llegó (first-touch en el navegador) se guardan SOLO al
    # crear la cuenta, para que el admin sepa qué campaña trajo cada
    # registro. NULL = llegó sin UTM (cuentas viejas y registros
    # directos). Nunca se pisan en registros duplicados ni se usan
    # para bloquear nada. Llegan por migración Alembic, nunca solo
    # con create_all, en BD existentes.
    utm_source: Mapped[str | None] = mapped_column(String(120), nullable=True)
    utm_medium: Mapped[str | None] = mapped_column(String(120), nullable=True)
    utm_campaign: Mapped[str | None] = mapped_column(String(120), nullable=True)
    utm_content: Mapped[str | None] = mapped_column(String(120), nullable=True)
    utm_term: Mapped[str | None] = mapped_column(String(120), nullable=True)


class LoginLockoutRow(Base):
    """Estado persistente del bloqueo de login por cuenta (Nukitch
    2026-12-03, N2).

    El bloqueo en memoria se vaciaba en cada reinicio del tier
    gratuito (cold start), así que un atacante tenía 10 intentos
    nuevos por arranque. Esta tabla lo sobrevive: `failures_json` es
    la lista de instantes (epoch, segundos) de los fallos dentro de
    la ventana y `locked_until` el instante (epoch) hasta el que la
    cuenta está bloqueada, o NULL si no lo está. La fila se borra al
    acertar la contraseña (record_success) y no guarda contraseñas
    ni hashes. Llega por migración Alembic, nunca solo con
    create_all, en BD existentes.
    """

    __tablename__ = "login_lockouts"

    username: Mapped[str] = mapped_column(String(64), primary_key=True)
    failures_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    locked_until: Mapped[float | None] = mapped_column(Float, nullable=True)


class EmailVerification(Base):
    """Token de verificación de correo (Fase 1 mejoras-v1, tarea 1).

    Un token por emisión; el token en claro NUNCA se guarda, solo su
    SHA-256. TTL 24 h, un solo uso: verificar lo borra. Reenviar
    invalida los anteriores (se borran las filas del usuario antes de
    crear la nueva). La fila se borra en cascada con el usuario.
    """

    __tablename__ = "email_verifications"
    __table_args__ = (Index("ix_email_verifications_user_id", "user_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    expires_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class SuperAdminGrant(Base):
    """Marks a user as super admin — the tier above admin (Acceso, 2026-10-26).

    Kept as a separate table (not a column on users) so existing databases
    need no migration: create_all adds it, and the seed grants it to the
    owner admin account. A super admin passes every admin gate and, in
    addition, is the only tier that can grant/revoke super admin status
    or touch another super admin's account.
    """

    __tablename__ = "super_admin_grants"

    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    granted_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class PendingActivation(Base):
    """Cuentas nuevas por aprobar (Acceso, 2026-10-30, decisión del dueño).

    El registro público crea la cuenta en estado pendiente: puede existir,
    pero NO puede iniciar sesión ni ver nada hasta que un administrador la
    apruebe (o la rechace, lo que la borra). Así nadie que se registre por
    su cuenta accede al CRM, las facturas o los alumnos.

    Igual que SuperAdminGrant, es una tabla aparte y no una columna en
    users, así las bases existentes no necesitan migración: create_all la
    crea al arrancar. Las cuentas creadas por un admin desde el panel de
    usuarios nacen activas (el admin ya las aprobó al crearlas) y nunca
    tienen fila aquí; las cuentas viejas tampoco, así que nada cambia
    para ellas.
    """

    __tablename__ = "pending_activations"

    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class ExchangeConnection(Base):
    """Phase 1: stores metadata only. Real API secrets are NEVER stored in Phase 1.

    From Phase 5/8: api_key material must live in an external secrets manager
    (or env), encrypted at rest, with no-withdrawal permissions + IP whitelist.
    """

    __tablename__ = "exchange_connections"

    # Conexiones propias del usuario: se borran con él (CASCADE). Las
    # claves reales nunca se guardan aquí (solo metadatos).
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    exchange: Mapped[str] = mapped_column(String(32), nullable=False)  # coinbase|kraken
    label: Mapped[str] = mapped_column(String(64), nullable=False)
    permissions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    ip_whitelist: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class MarketCandle(Base):
    __tablename__ = "market_candles"
    __table_args__ = (
        UniqueConstraint("symbol", "timeframe", "open_time_utc", name="uq_candle"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    symbol: Mapped[str] = mapped_column(String(16), nullable=False)  # e.g. BTC/USD
    timeframe: Mapped[str] = mapped_column(String(8), nullable=False)  # e.g. 1h
    open_time_utc: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    open: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    high: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    low: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    close: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    volume: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    source: Mapped[str] = mapped_column(String(32), nullable=False)  # coinbase|kraken|demo


class StrategyVersion(Base):
    __tablename__ = "strategy_versions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    version: Mapped[str] = mapped_column(String(16), nullable=False)
    config_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="draft", nullable=False
    )  # draft|active|archived
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Signal(Base):
    __tablename__ = "signals"
    __table_args__ = (Index("ix_signals_created_at", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    strategy_version_id: Mapped[int] = mapped_column(
        ForeignKey("strategy_versions.id"), nullable=True
    )
    symbol: Mapped[str] = mapped_column(String(16), nullable=False)
    side: Mapped[str] = mapped_column(String(8), nullable=False)  # buy|sell|hold
    entry_price: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=True)
    target_price: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=True)
    invalidation_price: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=True)
    reason: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="generated", nullable=False
    )  # generated|approved|rejected|executed|expired|demo
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class RiskDecision(Base):
    __tablename__ = "risk_decisions"
    __table_args__ = (Index("ix_risk_decisions_signal_id", "signal_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    signal_id: Mapped[int] = mapped_column(ForeignKey("signals.id"), nullable=False)
    approved: Mapped[bool] = mapped_column(Boolean, nullable=False)
    reason: Mapped[str] = mapped_column(Text, default="", nullable=False)
    max_risk_usd: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    position_size: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=True)
    decided_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (
        Index("ix_orders_created_at", "created_at"),
        Index("ix_orders_mode_symbol_status", "mode", "symbol", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    client_order_id: Mapped[str] = mapped_column(
        String(64), unique=True, nullable=False
    )  # idempotency key / exchange client id
    signal_id: Mapped[int] = mapped_column(ForeignKey("signals.id"), nullable=True)
    symbol: Mapped[str] = mapped_column(String(16), nullable=False)
    side: Mapped[str] = mapped_column(String(8), nullable=False)  # buy|sell
    quantity: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    order_type: Mapped[str] = mapped_column(String(16), default="market", nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="pending", nullable=False
    )  # pending|approved|sent|executed|partial|cancelled|failed
    mode: Mapped[str] = mapped_column(
        String(16), default="simulation", nullable=False
    )  # simulation|paper|real
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    fills: Mapped[list["Fill"]] = relationship(back_populates="order")


class Fill(Base):
    __tablename__ = "fills"
    __table_args__ = (Index("ix_fills_order_id", "order_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"), nullable=False)
    price: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    quantity: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    fee: Mapped[Decimal] = mapped_column(
        Numeric(24, 10), default=Decimal("0"), nullable=False
    )
    filled_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    order: Mapped["Order"] = relationship(back_populates="fills")


class Trade(Base):
    __tablename__ = "trades"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"), nullable=True)
    symbol: Mapped[str] = mapped_column(String(16), nullable=False)
    side: Mapped[str] = mapped_column(String(8), nullable=False)
    entry_price: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=True)
    exit_price: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=True)
    pnl_net: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=True)
    opened_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    closed_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), nullable=True)


class PortfolioSnapshot(Base):
    __tablename__ = "portfolio_snapshots"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    equity_usd: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    available_usd: Mapped[Decimal] = mapped_column(Numeric(24, 10), nullable=False)
    realized_pnl_usd: Mapped[Decimal] = mapped_column(
        Numeric(24, 10), default=Decimal("0"), nullable=False
    )
    unrealized_pnl_usd: Mapped[Decimal] = mapped_column(
        Numeric(24, 10), default=Decimal("0"), nullable=False
    )
    max_drawdown_pct: Mapped[Decimal] = mapped_column(
        Numeric(10, 4), default=Decimal("0"), nullable=False
    )
    taken_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class SystemEvent(Base):
    __tablename__ = "system_events"
    __table_args__ = (Index("ix_system_events_created_at", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    level: Mapped[str] = mapped_column(String(8), nullable=False)  # info|warn|error
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_logs_user_id", "user_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # Actor que hizo la acción. SET NULL al borrar al usuario (bug
    # 2026-11-21: sin ondelete, borrar un usuario con acciones
    # auditadas devolvía 409 en Postgres): la fila de historial se
    # conserva, solo se anonimiza el actor. Nunca se borran filas
    # de auditoría al borrar un usuario.
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    entity: Mapped[str] = mapped_column(String(64), nullable=True)
    entity_id: Mapped[str] = mapped_column(String(64), nullable=True)
    details_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EventoAnalitica(Base):
    """Evento agregado de uso de la plataforma (Fase 8 mejoras-v1,
    tarea 3). Sin servicio externo, sin cookies de terceros.

    Solo tipo de evento y referencias, nunca contenido privado: ni
    preguntas del chat, ni datos de negocio, ni cuerpos de mensajes.
    Tipos canónicos: "registro" (al crear la cuenta), "primera_herramienta"
    (primer uso del Asistente por usuario), "uso_semanal" (un evento por
    usuario y semana ISO, agregado, no por mensaje) y "paso_a_pago"
    (al activar el admin una prueba o una suscripción de pago).

    La unicidad (tipo, user_id, referencia) hace que cada evento se
    registre una sola vez donde corresponde: "registro" y
    "primera_herramienta" usan referencia "" (una vez por usuario);
    "uso_semanal" usa la semana ISO ("2026-W48"); "paso_a_pago" usa
    la clave del plan (una vez por usuario y plan). La tabla nace
    vacía: no se inventan eventos pasados ni datos históricos.
    """

    __tablename__ = "eventos_analitica"
    __table_args__ = (
        UniqueConstraint(
            "tipo", "user_id", "referencia",
            name="uq_eventos_analitica_tipo_usuario_ref",
        ),
        Index("ix_eventos_analitica_tipo", "tipo"),
        Index("ix_eventos_analitica_creado_en", "creado_en"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    tipo: Mapped[str] = mapped_column(String(32), nullable=False)
    user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True
    )
    referencia: Mapped[str] = mapped_column(String(128), default="", nullable=False)
    creado_en: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EmailEnvio(Base):
    """Registro de correos del sistema ya encolados (Fase 8 mejoras-v1,
    tarea 4). No es un historial de envíos reales (no hay proveedor:
    todo queda en la cola stub PENDIENTE de envío): es la guarda de
    deduplicación — un mismo tipo de correo no se encola dos veces el
    mismo día para el mismo usuario (bienvenida tras aprobar,
    reactivación). La unicidad (user_id, tipo, fecha) lo impone en
    la BD; el cuerpo del correo NO se guarda aquí (queda en la cola
    en memoria de email_outbox hasta que haya proveedor).
    """

    __tablename__ = "email_envios"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "tipo", "fecha",
            name="uq_email_envios_usuario_tipo_fecha",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    tipo: Mapped[str] = mapped_column(String(32), nullable=False)
    fecha: Mapped[dt.date] = mapped_column(Date, nullable=False)
    creado_en: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class RuntimeSetting(Base):
    """Persisted runtime state (Fase 2, A3): kill switch, scanner and
    simulation mode survive free-tier sleep/restarts. Single-key rows:
    kill_switch ("true"/"false"), scanner_running ("true"/"false"),
    simulation_mode ("simulation"|"paper"|"real"). The in-memory
    RuntimeState mirrors these rows; startup restores from them."""

    __tablename__ = "runtime_settings"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    value: Mapped[str] = mapped_column(String(128), nullable=False)
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class RealCapCounter(Base):
    """Lock anchor + mirror for the $20 cumulative real-buy hard cap
    (Fase 2, A2). Exactly one row (id=1). execute_real() takes a row
    lock (SELECT ... FOR UPDATE) on it, recomputes the cap from Fill
    rows (the source of truth) and only then sends the order — so the
    check and the fill insert serialize. `total` mirrors that sum for
    observability; it is recomputed under the lock, never trusted."""

    __tablename__ = "real_cap_counters"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    total: Mapped[Decimal] = mapped_column(
        Numeric(24, 10), default=Decimal("0"), nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class IdempotencyKey(Base):
    """Infrastructure table (beyond the 12 spec tables): records request
    idempotency keys so retried requests return the original response.

    Scoped by (user_id, route, key) since Fase 2 (M4): the old global
    unique on `key` alone made two users (or two routes) collide on
    the same key. Rows older than 24h are pruned (see core/retention)."""

    __tablename__ = "idempotency_keys"
    __table_args__ = (
        UniqueConstraint("user_id", "route", "key", name="uq_idempotency_user_route_key"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    key: Mapped[str] = mapped_column(String(128), nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    route: Mapped[str] = mapped_column(String(128), nullable=False)
    response_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    status_code: Mapped[int] = mapped_column(Integer, default=200, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class AIExplanation(Base):
    """Every signal explanation the assistant gives, logged with the signal
    id so outcomes can later be recorded against it (learning loop)."""

    __tablename__ = "ai_explanations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    signal_id: Mapped[int | None] = mapped_column(
        ForeignKey("signals.id"), nullable=True
    )
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    question_excerpt: Mapped[str] = mapped_column(Text, default="", nullable=False)
    answer_excerpt: Mapped[str] = mapped_column(Text, default="", nullable=False)
    confidence: Mapped[Decimal | None] = mapped_column(
        Numeric(5, 2), nullable=True
    )  # 0-100, as expressed by the assistant
    outcome: Mapped[str | None] = mapped_column(
        String(16), nullable=True
    )  # win | loss | unknown
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    resolved_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class AILesson(Base):
    """Structured lessons learned when an explanation's outcome is known."""

    __tablename__ = "ai_lessons"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    signal_id: Mapped[int | None] = mapped_column(
        ForeignKey("signals.id"), nullable=True
    )
    claim: Mapped[str] = mapped_column(Text, nullable=False)
    outcome: Mapped[str] = mapped_column(String(16), nullable=False)  # win | loss
    lesson: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Contact(Base):
    """CRM contact (Grow Business Platform — Fase 1).

    The connective tissue between modules: leads and customers from the
    Academy (Estudiar), Cohley brand work, RIV Goods and manual entry.
    `source`: manual|academia|cohley|rivgoods|otro.
    `status`: nuevo|contactado|interesado|cliente|inactivo.
    """

    __tablename__ = "crm_contacts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    email: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    phone: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    # Vínculo usuario↔cliente (NEST 2026-11-17, D1/D2): el usuario
    # (prueba) que es este cliente en el portal. UNIQUE nullable:
    # 1 usuario ↔ 1 contacto como máximo; un contacto sin usuario es
    # un lead normal. Backfill NULL: el admin liga a mano, nunca se
    # empareja por email. Llega por migración Alembic.
    user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, unique=True, index=True
    )
    source: Mapped[str] = mapped_column(
        String(32), default="manual", nullable=False
    )  # manual|academia|cohley|rivgoods|otro
    tags: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="nuevo", nullable=False
    )  # nuevo|contactado|interesado|cliente|inactivo
    # Etapa de venta (Fase 5b mejoras-v1, tarea 1): embudo propio,
    # distinto del `status` general (que sigue existiendo: un cliente
    # puede estar en etapa "ganado" y estado "cliente", o "perdido" e
    # "inactivo"). nuevo|contactado|propuesta|negociacion|ganado|
    # perdido. Backfill "nuevo" para los contactos existentes: sin
    # historial inventado, el cambio queda registrado solo desde que
    # la etapa se mueve por la API (ver CrmStageHistory).
    stage: Mapped[str] = mapped_column(
        String(16), default="nuevo", nullable=False
    )
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class CrmStageHistory(Base):
    """Cambio de etapa de venta de un contacto (Fase 5b, tarea 1).

    Una fila por cambio real: `from_stage` es NULL solo en la fila
    inicial que se crea con el contacto (etapa con la que nace).
    Nunca se inventa historial para contactos anteriores: esos solo
    tienen filas desde que su etapa se mueve por la API. CASCADE al
    borrar el contacto.
    """

    __tablename__ = "crm_stage_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    contact_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("crm_contacts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    from_stage: Mapped[str | None] = mapped_column(String(16), nullable=True)
    to_stage: Mapped[str] = mapped_column(String(16), nullable=False)
    changed_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class CrmReminder(Base):
    """Recordatorio de seguimiento de un contacto (Fase 5b, tarea 1).

    Fecha + nota. El panel "Hoy" muestra los no hechos con fecha <=
    hoy (vencidos o de hoy). `done` lo marca el admin cuando el
    seguimiento ya se hizo; no se borra solo. CASCADE al borrar el
    contacto.
    """

    __tablename__ = "crm_reminders"

    # Corrida 2026-12-02 (B6, A2-8): filtro exacto del panel "Hoy"
    # (done + remind_date). Migración c20261202a01.
    __table_args__ = (
        Index("ix_crm_reminders_done_remind", "done", "remind_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    contact_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("crm_contacts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    remind_date: Mapped[dt.date] = mapped_column(Date, nullable=False)
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    done: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class CopyDraft(Base):
    """A generated social-media copy kept in the Crear module (Fase 3).

    `demo` records whether the text came from the local stub model (True)
    or a real configured AI provider (False) — the UI labels demo copies
    honestly instead of pretending they are real AI output.
    """

    __tablename__ = "copy_drafts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    topic: Mapped[str] = mapped_column(String(200), nullable=False)
    platform: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # instagram|threads|facebook
    tone: Mapped[str] = mapped_column(String(32), default="directo", nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class TrendNote(Base):
    """A trend/research note feeding the Crear module (Fase 3).

    Seeded ONLY with topics Rubén actually published on Threads
    (@rubenpromkt, vía @tecnologia) per threads-tecnologia/used-posts.txt;
    new notes are added manually/by research — never invented.
    """

    __tablename__ = "trend_notes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    source: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    published_on: Mapped[dt.date | None] = mapped_column(Date, nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Revelation(Base):
    """A personal revelation/reflection note in the Espacio module.

    Written by Rubén himself (meditation reflections, ideas, lessons) —
    never generated or invented by the system. Any authenticated user
    reads; only admins write/delete.
    """

    __tablename__ = "revelations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EmotionEntry(Base):
    """An emotion check-in in the Espacio module (manejo de emociones).

    Mirrors Revelation: written by Rubén himself (how he feels, intensity
    1-5, optional note) — never generated or invented by the system.
    Any authenticated user reads; only admins write/edit/delete.
    Covered by the Fase 2 baseline Alembic migration (like every other
    post-Phase-1 table); create_all is only a safety net, not the
    schema mechanism.
    """

    __tablename__ = "emotion_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    emotion: Mapped[str] = mapped_column(String(40), nullable=False)
    intensity: Mapped[int] = mapped_column(Integer, nullable=False)
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Invoice(Base):
    """An invoice generated in the Facturas module.

    Items are stored as JSON: [{description, qty, unit_price}]. Totals
    are computed from items + tax_rate; the backend never invents
    amounts — every line comes from the admin's form (or from the
    materials calculator, which the admin reviews before adding).
    `status`: borrador|enviada|pagada. v1 tracks invoices only; it does
    not charge cards or move money.
    """

    __tablename__ = "invoices"
    __table_args__ = (
        Index("ix_invoices_created_at", "created_at"),
        Index("ix_invoices_status", "status"),
        # Corrida 2026-12-02 (B6, A2-8): filtro exacto del panel "Hoy"
        # (status + due_date). La migración c20261202a01 lo crea en BD
        # existentes; aquí queda declarado para BD frescas (create_all).
        Index("ix_invoices_status_due", "status", "due_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    number: Mapped[str] = mapped_column(String(40), nullable=False)
    # Cliente del CRM (NEST 2026-11-17, D1): nullable, SET NULL al
    # borrar el contacto; la factura conserva su snapshot de
    # nombre/email. Backfill NULL. Llega por migración Alembic.
    contact_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("crm_contacts.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    client_name: Mapped[str] = mapped_column(String(200), nullable=False)
    client_email: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    client_phone: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    items: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    tax_rate: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal("0"), nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="borrador", nullable=False)
    # Fecha de vencimiento (Fase 4 mejoras-v1, tarea 7): opcional; el
    # panel "Hoy" clasifica la factura enviada como vencida (<= hoy),
    # por vencer (dentro de 7 días) o por cobrar (sin fecha).
    due_date: Mapped[dt.date | None] = mapped_column(Date, nullable=True)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EduClass(Base):
    """A class in the Estudiar module: recorded or live.

    `kind`: grabada (a recorded video: url points to the recording) or
    envivo (a scheduled live session: url points to the meeting room and
    scheduled_at is the start time). Classes are added by the admin only
    — the system never invents classes, links, or schedules. Lists start
    empty.
    """

    __tablename__ = "edu_classes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    kind: Mapped[str] = mapped_column(String(32), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    scheduled_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    duration_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EduProgress(Base):
    """Progreso de un usuario en una clase (Fase 5a, tarea 4).

    Una fila por (usuario, clase): `completed` marca la clase como
    terminada, con la fecha en que se marcó. Sin fila, la clase no está
    empezada; la fila se conserva al desmarcar (completed=False) para
    no perder el historial. Borrar el usuario o la clase borra su
    progreso (CASCADE). El porcentaje por curso (por kind: grabada /
    envivo) se calcula en el endpoint, no se guarda.
    """

    __tablename__ = "edu_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "class_id", name="uq_edu_progress_user_class"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    class_id: Mapped[int] = mapped_column(
        ForeignKey("edu_classes.id", ondelete="CASCADE"), nullable=False
    )
    completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EduQuizQuestion(Base):
    """Pregunta de quiz de una clase (Fase 5a, tarea 5).

    Las preguntas las crea SOLO el administrador y solo a partir del
    material real de la clase (su descripción, su enlace o un manual
    de la plataforma): `source` dice de dónde sale la respuesta y es
    obligatorio, para que ninguna pregunta nazca inventada. Sin
    preguntas, la clase no tiene quiz y la UI lo marca PENDIENTE.
    `options` es una lista JSON de 2-6 textos; `correct_index` es la
    posición de la correcta; `explanation` es la corrección breve que
    se muestra al responder.
    """

    __tablename__ = "edu_quiz_questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    class_id: Mapped[int] = mapped_column(
        ForeignKey("edu_classes.id", ondelete="CASCADE"), nullable=False
    )
    question: Mapped[str] = mapped_column(Text, nullable=False)
    options: Mapped[list] = mapped_column(JSON, nullable=False)
    correct_index: Mapped[int] = mapped_column(Integer, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, default="", nullable=False)
    source: Mapped[str] = mapped_column(String(300), nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EduQuizAttempt(Base):
    """Un intento de quiz de un usuario en una clase (Fase 5a, tarea 5).

    Solo guarda el resultado (aciertos/total y fecha): las respuestas
    concretas no se guardan. Borrar el usuario o la clase borra sus
    intentos (CASCADE).
    """

    __tablename__ = "edu_quiz_attempts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    class_id: Mapped[int] = mapped_column(
        ForeignKey("edu_classes.id", ondelete="CASCADE"), nullable=False
    )
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    total: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EmailTemplate(Base):
    """A reusable email template in the Correos module (HubSpot-style).

    Body supports personalization tokens replaced at compose time:
    {{nombre}}, {{negocio}}, {{telefono}}, {{email}}. Templates are
    written by the admin — never generated or invented by the system.
    """

    __tablename__ = "email_templates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    subject: Mapped[str] = mapped_column(String(300), default="", nullable=False)
    body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class EmailLog(Base):
    """A record of an email prepared (or sent) from the Correos module.

    v1 does NOT send mail from the server (no SMTP configured): the
    composer produces a ready email + a Gmail compose link, and the admin
    sends it from his own inbox. `status`: preparado (ready, not yet
    sent by the admin) or enviado (admin confirmed he sent it). The log
    is the contact's email timeline — the HubSpot-style activity record.
    """

    __tablename__ = "email_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    contact_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    contact_name: Mapped[str] = mapped_column(String(200), nullable=False)
    contact_email: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    template_name: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    subject: Mapped[str] = mapped_column(String(300), default="", nullable=False)
    body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="preparado", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class ContactMessage(Base):
    """Mensaje enviado desde el formulario público de /contacto.

    Servicios + Calculadora (2026-11-25): la página de contacto es
    pública, así que cualquiera puede escribir; solo el admin lee,
    marca el estado y borra (spam). `estado`: nuevo | leído |
    respondido. NO se guarda la IP (PII): el rate limit por IP vive
    solo en memoria (rate_limit.contacto_limiter) y nunca llega a la
    BD. `servicio`: camisetas | publicitario | marketing | otro.
    """

    __tablename__ = "contact_messages"
    __table_args__ = (Index("ix_contact_messages_created_at", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nombre: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(200), nullable=False)
    servicio: Mapped[str] = mapped_column(String(30), nullable=False)
    mensaje: Mapped[str] = mapped_column(Text, nullable=False)
    estado: Mapped[str] = mapped_column(String(32), default="nuevo", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Course(Base):
    """Academia catalog item (Grow Business Platform — Fase 2, módulo Estudiar).

    Seeded with Rubén's REAL catalog: the 6 Hotmart ebooks ($19.99), the
    Pack Creador Completo ($59.99) and the $400 Academy. Prices/URLs come
    from the documented records — never invented.
    `kind`: ebook|pack|academia.
    """

    __tablename__ = "academy_courses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    price_usd: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False
    )
    kind: Mapped[str] = mapped_column(
        String(16), default="ebook", nullable=False
    )  # ebook|pack|academia
    buy_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    delivery_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class CourseEnrollment(Base):
    """Delivery record: a CRM contact bought/received a course (Fase 2).

    One row per (contact, course). `purchased` = the sale happened;
    `delivered` = the content was actually handed over, with timestamps
    for both so the Academy fulfillment is auditable from the CRM.
    """

    __tablename__ = "academy_enrollments"
    __table_args__ = (
        UniqueConstraint("contact_id", "course_id", name="uq_enrollment_contact_course"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    contact_id: Mapped[int] = mapped_column(
        ForeignKey("crm_contacts.id"), nullable=False
    )
    course_id: Mapped[int] = mapped_column(
        ForeignKey("academy_courses.id"), nullable=False
    )
    purchased: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    delivered: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    purchased_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    delivered_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ReferralCampaign(Base):
    """Referral campaign (Grow Business Platform — módulo Referidos).

    A business (optionally an existing CRM contact) runs a campaign:
    existing customers share the campaign's share_code, and when a
    referred person becomes a new client the referral is tracked here.

    `reward_type`: fixed (a fixed amount, currency of the business) or
    percentage (a % of the referred client's first purchase).
    `status`: active|paused|ended.
    Rewards are TRACKED only (pending/confirmed/rewarded on the
    Referral row) — v1 processes no actual money movement.
    """

    __tablename__ = "referral_campaigns"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    business_contact_id: Mapped[int | None] = mapped_column(
        ForeignKey("crm_contacts.id"), nullable=True
    )
    share_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    reward_type: Mapped[str] = mapped_column(
        String(16), default="fixed", nullable=False
    )  # fixed|percentage
    reward_value: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0"), nullable=False
    )
    reward_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="active", nullable=False
    )  # active|paused|ended
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class Referral(Base):
    """One tracked referral inside a campaign.

    `code` is the referral code presented when the referred person was
    brought in — it defaults to the campaign's share_code and may be a
    referrer-specific code set by the admin.
    `status`: pending (referred, not yet a client) -> confirmed (became
    a client) -> rewarded (reward recorded as given). Forward-only.
    Dedup (Fase 2): one referral per (campaign, referred_contact) when
    a contact is given — enforced in the API + a partial unique index
    in the migration (empty contacts stay exempt, so several referrals
    without contact info remain possible).
    """

    __tablename__ = "referrals"
    __table_args__ = (Index("ix_referrals_campaign_id", "campaign_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    campaign_id: Mapped[int] = mapped_column(
        ForeignKey("referral_campaigns.id"), nullable=False
    )
    referrer_name: Mapped[str] = mapped_column(String(128), nullable=False)
    referrer_contact: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    referred_name: Mapped[str] = mapped_column(String(128), nullable=False)
    referred_contact: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    code: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="pending", nullable=False
    )  # pending|confirmed|rewarded
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class BusinessNote(Base):
    """A note inside one Business area (Grow Business Platform — módulo Business).

    Notes are scoped per area and never mixed: each row belongs to
    exactly one area (marketing|ventas|legal|administrativo) and the
    API only ever lists or creates notes inside the requested area.
    """

    __tablename__ = "business_notes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    area: Mapped[str] = mapped_column(String(32), nullable=False)
    title: Mapped[str] = mapped_column(String(256), nullable=False)
    body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class BusinessTask(Base):
    """A task inside one Business area (Grow Business Platform — módulo Business).

    Same per-area scoping as BusinessNote. `done` toggles without
    deleting the row so completed work stays visible in its area.
    """

    __tablename__ = "business_tasks"

    # Corrida 2026-12-02 (B6, A2-8): filtro exacto del panel "Hoy"
    # (done + due_date). Migración c20261202a01.
    __table_args__ = (
        Index("ix_business_tasks_done_due", "done", "due_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    area: Mapped[str] = mapped_column(String(32), nullable=False)
    title: Mapped[str] = mapped_column(String(256), nullable=False)
    done: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # Fecha de vencimiento (Fase 4 mejoras-v1, tarea 7): opcional; el
    # panel "Hoy" cuenta la tarea como urgente si no está hecha y vence
    # hoy o ya venció. NULL = sin fecha (no es urgente por fecha).
    due_date: Mapped[dt.date | None] = mapped_column(Date, nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ChatMessage(Base):
    """A message in the Chat en vivo module (paquete 2026-10-28).

    Any authenticated user (admin or prueba) can read and post; only
    admins delete (moderation). The panel polls every ~5s — near-real-time
    without WebSocket infra, which the free tier does not support well.
    `author_label` snapshots the author's display name at post time so
    history stays readable if the profile changes later. No seed
    messages: the chat starts empty.
    """

    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    author_username: Mapped[str] = mapped_column(String(64), nullable=False)
    author_label: Mapped[str] = mapped_column(String(100), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Recommendation(Base):
    """An admin-managed recommendation (módulo Recomendaciones, 2026-10-28).

    Recommends Estudiar courses and Crear tools: `category` is
    curso|herramienta, `url` points at the course/tool. Starts EMPTY —
    the system never invents recommendations. Admin CRUD, prueba
    read-only.
    """

    __tablename__ = "recommendations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    category: Mapped[str] = mapped_column(
        String(16), default="curso", nullable=False
    )  # curso|herramienta
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class DigitalProject(Base):
    """A business digital-adaptation project (módulo Desarrollo digital).

    Linked to an existing CRM contact (the company being adapted).
    `stage`: diagnostico|propuesta|desarrollo|entrega, forward in
    practice but editable back by the admin. `notes` holds the
    adaptation plan / meeting notes. Starts EMPTY. Admin CRUD, prueba
    read-only.
    """

    __tablename__ = "digital_projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    contact_id: Mapped[int | None] = mapped_column(
        ForeignKey("crm_contacts.id"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    stage: Mapped[str] = mapped_column(
        String(32), default="diagnostico", nullable=False
    )  # diagnostico|propuesta|desarrollo|entrega
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class DigitalTask(Base):
    """A task inside a digital-adaptation project (Desarrollo digital)."""

    __tablename__ = "digital_tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    project_id: Mapped[int] = mapped_column(
        ForeignKey("digital_projects.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(256), nullable=False)
    done: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class TrendSearch(Base):
    """A keyword a user researched in the Tendencias module.

    User-scoped history only (keyword + date) — no volumes, no trend
    scores, nothing invented. The research itself comes from live Google
    autocomplete suggestions (see tendencias.py); this table only
    remembers what the user already searched.
    """

    __tablename__ = "trend_searches"
    __table_args__ = (Index("ix_trend_searches_user_id", "user_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    keyword: Mapped[str] = mapped_column(String(100), nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class WebAudit(Base):
    """A single-page web audit from the Auditor module.

    Only what was actually fetched and measured is stored: HTTP status,
    final URL, redirect count, TTFB, total time, size, HTTPS flag, the
    SEO checklist (as JSON) and the transparent score (% of checks
    passed). No crawl, no sitemap check, no Core Web Vitals — the UI
    says so explicitly.
    """

    __tablename__ = "web_audits"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    url: Mapped[str] = mapped_column(String(2048), nullable=False)
    final_url: Mapped[str] = mapped_column(String(2048), nullable=False)
    status: Mapped[int] = mapped_column(Integer, nullable=False)
    redirect_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    ttfb_ms: Mapped[float] = mapped_column(nullable=False)
    total_ms: Mapped[float] = mapped_column(nullable=False)
    size_kb: Mapped[float] = mapped_column(nullable=False)
    is_https: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    checks_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class ComplianceItem(Base):
    """A privacy / compliance task (módulo Privacidad, 2026-10-28).

    Centralizes the privacy, data-protection, accessibility and legal
    compliance work for the site in one section, grouped in the six
    categories Rubén defined: documentos legales, cookies y
    consentimiento, protección y gestión de datos, transparencia y
    prácticas comerciales, accesibilidad y contenido, e información del
    negocio. `status`: pendiente|en_proceso|completado. Admin CRUD,
    prueba read-only.

    Honest boundary: this is an INTERNAL task center. It does not
    publish legal texts and does not claim the site complies — the
    document items (privacy policy, terms, refunds, cookies) are tasks
    to draft and maintain those documents, with their links/text kept
    in `notes` by the admin.
    """

    __tablename__ = "compliance_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="pendiente", nullable=False
    )  # pendiente|en_proceso|completado
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

class HomePost(Base):
    """A platform news / update post (módulo Inicio, 2026-10-29).

    Admin-only publishing (news and platform updates); any
    authenticated user reads and comments. The list starts EMPTY —
    the system never invents news. Deleting a post deletes its
    comments (DB cascade + ORM cascade).
    """

    __tablename__ = "home_posts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    author_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )
    comments: Mapped[list["HomeComment"]] = relationship(
        "HomeComment",
        back_populates="post",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class HomeComment(Base):
    """A comment on a HomePost (módulo Inicio, 2026-10-29).

    Any authenticated user comments; a comment can be deleted by
    its own author or by an admin.
    """

    __tablename__ = "home_comments"
    __table_args__ = (Index("ix_home_comments_post_id", "post_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    post_id: Mapped[int] = mapped_column(
        ForeignKey("home_posts.id", ondelete="CASCADE"), nullable=False
    )
    author_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    body: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    post: Mapped["HomePost"] = relationship("HomePost", back_populates="comments")


class Empleado(Base):
    """Talento humano (2026-11-04): staff roster records only.

    No SSN, no bank-account fields — deliberately absent, never added.
    Admin CRUD; prueba sees an empty list (personal data, same pattern
    as Espacio revelations/emotions, decisión 6). Lists start EMPTY.
    """

    __tablename__ = "empleados"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    puesto: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    contacto: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    fecha_ingreso: Mapped[dt.date | None] = mapped_column(Date, nullable=True)
    estado: Mapped[str] = mapped_column(String(16), default="activo", nullable=False)
    notas: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class Riesgo(Base):
    """Gestión de riesgos (2026-11-04): risk register records only.

    Admin writes; any authenticated user may read (read-only for prueba).
    Lists start EMPTY.
    """

    __tablename__ = "riesgos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    riesgo: Mapped[str] = mapped_column(String(200), nullable=False)
    descripcion: Mapped[str] = mapped_column(Text, default="", nullable=False)
    probabilidad: Mapped[str] = mapped_column(String(16), default="media", nullable=False)
    impacto: Mapped[str] = mapped_column(String(16), default="medio", nullable=False)
    mitigacion: Mapped[str] = mapped_column(Text, default="", nullable=False)
    responsable: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    estado: Mapped[str] = mapped_column(String(16), default="abierto", nullable=False)
    # Fecha de revisión (Fase 5b mejoras-v1, tarea 4): cuándo hay que
    # revisar este riesgo. NULL = sin fecha fijada (no se inventa una).
    fecha_revision: Mapped[dt.date | None] = mapped_column(Date, nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class Planilla(Base):
    """Planillas (2026-11-04): payroll RECORDS only.

    No payments, no money movement, no tax computation anywhere: monto
    is a stored record amount only, empleado_nombre is a display
    snapshot stored at creation. Admin CRUD; prueba sees an empty list
    (sensitive data, same pattern as Espacio). Lists start EMPTY.
    """

    __tablename__ = "planillas"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    periodo: Mapped[str] = mapped_column(String(32), nullable=False)
    empleado_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("empleados.id", ondelete="SET NULL"), nullable=True
    )
    empleado_nombre: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    monto: Mapped[Decimal] = mapped_column(
        Numeric(24, 2), default=Decimal("0"), nullable=False
    )
    estado: Mapped[str] = mapped_column(String(16), default="pendiente", nullable=False)
    notas: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class InventoryItem(Base):
    """An inventory item (módulo Inventario, 2026-10-29).

    Simple stock control for the business side of the platform:
    quantity on hand, unit, unit price and a minimum-stock threshold
    (quantity <= min_stock flags the item as low stock). The list
    starts EMPTY — the system never invents stock. Admin CRUD,
    prueba read-only.
    """

    __tablename__ = "inventory_items"

    # Corrida 2026-12-02 (B6, A2-8): filtro exacto del panel "Hoy"
    # (stock bajo: min_stock + quantity). Migración c20261202a01.
    __table_args__ = (
        Index("ix_inventory_items_min_qty", "min_stock", "quantity"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    sku: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    unit: Mapped[str] = mapped_column(String(16), default="pieza", nullable=False)
    unit_price: Mapped[Decimal] = mapped_column(
        Numeric(24, 2), default=Decimal("0"), nullable=False
    )
    min_stock: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class InventoryMovement(Base):
    """Historial de movimientos de stock (Fase 5b mejoras-v1, tarea 3).

    Una fila por cambio real de cantidad: creación con stock inicial
    (entrada), ajuste por PUT (ajuste) y movimiento explícito por
    POST /movimientos (entrada/venta/ajuste). `cantidad_delta` lleva
    signo (negativo en ventas y salidas); `cantidad_final` es el stock
    tras el movimiento, para leer el historial sin reconstruirlo.
    `motivo` es texto libre del admin ("Venta mostrador", "Compra a
    proveedor"...). Sin movimientos no hay historial inventado: un
    producto sin cambios no tiene filas. CASCADE al borrar el producto.
    """

    __tablename__ = "inventory_movements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    item_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("inventory_items.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tipo: Mapped[str] = mapped_column(String(16), nullable=False)  # entrada|venta|ajuste
    cantidad_delta: Mapped[int] = mapped_column(Integer, nullable=False)
    cantidad_final: Mapped[int] = mapped_column(Integer, nullable=False)
    motivo: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Ajuste(Base):
    """Ajustador (2026-11-05): proposed tweaks per section.

    Proposals only — a row is never "done work" by itself; estado moves
    propuesta -> en_curso -> aplicada only when the work is verified.
    The board lists the 24 optimizable sections (all routes except
    /ajustador itself) and assigns each one an agent of the 3-agent
    system. Lists start EMPTY; no seeded proposals.
    """

    __tablename__ = "ajustes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    seccion: Mapped[str] = mapped_column(String(64), nullable=False)
    agente: Mapped[str] = mapped_column(String(32), default="agente1", nullable=False)
    propuesta: Mapped[str] = mapped_column(Text, nullable=False)
    estado: Mapped[str] = mapped_column(String(16), default="propuesta", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class VideoEducativo(Base):
    """Videos de YouTube en Estudiar (2026-11-05).

    Admin-managed list: url + title only. The platform never fetches
    video metadata and never invents thumbnails; the frontend embeds
    the privacy-enhanced player (youtube-nocookie). Lists start EMPTY.
    """

    __tablename__ = "videos_educativos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    added_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


# ---------------------------------------------------------------------------
# NEST — 4 módulos dentro de Negocio > Marketing (2026-11-17, plan conjunto)
# Tablas nuevas: create_all las crea al arrancar; la migración
# 7df4aeb666c6 también las crea (guardada) para que el esquema migrado
# desde cero sea idéntico a los modelos (test_fase2_backend lo exige).
# Listas vacías al inicio; dinero con Numeric/Decimal, nunca float.
# ---------------------------------------------------------------------------


class Appointment(Base):
    """Una cita con un cliente (Marketing + Citas).

    `contact_id` FK nullable SET NULL + snapshot `client_name` (el
    nombre sobrevive al borrado del contacto). `status`:
    pendiente|confirmada|completada|cancelada, máquina forward-only
    en la API (nunca reabrir completada/cancelada).
    """

    __tablename__ = "appointments"
    __table_args__ = (
        Index("ix_appointments_contact_id", "contact_id"),
        Index("ix_appointments_starts_at", "starts_at"),
        Index("ix_appointments_status_starts_at", "status", "starts_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    contact_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("crm_contacts.id", ondelete="SET NULL"),
        nullable=True,
    )
    client_name: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    service_type: Mapped[str] = mapped_column(String(128), nullable=False)
    starts_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    duration_min: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="pendiente", nullable=False
    )  # pendiente|confirmada|completada|cancelada
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_by_user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class MarketingCampaign(Base):
    """Campaña de publicidad (Marketing + Citas). Distinta de
    ReferralCampaign (referidos): esta sí tiene canal, presupuesto,
    gasto y fechas. `status`:
    borrador|activa|pausada|finalizada."""

    __tablename__ = "marketing_campaigns"
    __table_args__ = (
        Index("ix_marketing_campaigns_contact_id", "contact_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    channel: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # instagram|threads|facebook|google|otro
    status: Mapped[str] = mapped_column(
        String(16), default="borrador", nullable=False
    )  # borrador|activa|pausada|finalizada
    budget: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    spend: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0"), nullable=False
    )
    contact_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("crm_contacts.id", ondelete="SET NULL"),
        nullable=True,
    )
    starts_on: Mapped[dt.date | None] = mapped_column(Date, nullable=True)
    ends_on: Mapped[dt.date | None] = mapped_column(Date, nullable=True)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ContentIdea(Base):
    """Idea del banco de ideas (Nest Content Engine). `source`:
    manual|tendencia|cliente. `status`:
    idea|en_produccion|descartada."""

    __tablename__ = "content_ideas"
    __table_args__ = (
        Index("ix_content_ideas_contact_id", "contact_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    source: Mapped[str] = mapped_column(
        String(16), default="manual", nullable=False
    )  # manual|tendencia|cliente
    status: Mapped[str] = mapped_column(
        String(16), default="idea", nullable=False
    )  # idea|en_produccion|descartada
    trend_note_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("trend_notes.id", ondelete="SET NULL"),
        nullable=True,
    )
    contact_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("crm_contacts.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ContentTemplate(Base):
    """Plantilla de contenido por REGLAS (Nest Content Engine).

    El cuerpo usa solo las variables {{tema}} {{negocio}} {{llamada}};
    la generación por plantilla sustituye por texto, nunca llama al
    modelo de IA y se etiqueta "Plantilla (reglas), no IA".
    """

    __tablename__ = "content_templates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    platform: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # instagram|threads|facebook
    tone: Mapped[str] = mapped_column(String(32), default="directo", nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    max_chars: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ContentItem(Base):
    """Elemento del calendario de contenido (Nest Content Engine).
    `status`: borrador|programado|publicado (publicado solo desde
    borrador|programado, sin retroceso)."""

    __tablename__ = "content_items"
    __table_args__ = (
        Index("ix_content_items_scheduled_at", "scheduled_at"),
        Index("ix_content_items_status_scheduled_at", "status", "scheduled_at"),
        Index("ix_content_items_contact_id", "contact_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    scheduled_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    platform: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # instagram|threads|facebook
    status: Mapped[str] = mapped_column(
        String(16), default="borrador", nullable=False
    )  # borrador|programado|publicado
    idea_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("content_ideas.id", ondelete="SET NULL"),
        nullable=True,
    )
    copy_draft_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("copy_drafts.id", ondelete="SET NULL"),
        nullable=True,
    )
    template_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("content_templates.id", ondelete="SET NULL"),
        nullable=True,
    )
    contact_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("crm_contacts.id", ondelete="SET NULL"),
        nullable=True,
    )
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class BusinessCost(Base):
    """Costo del negocio (Nest Business Intelligence). `category`:
    publicidad|herramientas|servicios|otro. La rentabilidad es
    ventas pagadas − costos; sin costos, rentabilidad es "sin datos",
    nunca ventas."""

    __tablename__ = "business_costs"
    __table_args__ = (
        Index("ix_business_costs_date", "date"),
        Index("ix_business_costs_date_category", "date", "category"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    date: Mapped[dt.date] = mapped_column(Date, nullable=False)
    category: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # publicidad|herramientas|servicios|otro
    concept: Mapped[str] = mapped_column(String(200), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_by_user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class BrandBrief(Base):
    """Test exprés para Brief de Marca (NEST 2026-11-17).

    Una fila por contacto del CRM: las 8 respuestas del test, texto
    libre, vacías al inicio. `contact_id` UNIQUE: un contacto tiene
    como máximo un brief. El brief alimenta la generación de contenido
    (personalidad Q2, cliente ideal Q3, valores Q5) como contexto
    visible; nunca se inventan respuestas ni resúmenes.
    """

    __tablename__ = "brand_briefs"
    __table_args__ = (
        Index("ix_brand_briefs_contact_id", "contact_id"),
        UniqueConstraint("contact_id", name="uq_brand_briefs_contact_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    contact_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("crm_contacts.id", ondelete="CASCADE"),
        nullable=False,
    )
    q1: Mapped[str] = mapped_column(Text, default="", nullable=False)
    q2: Mapped[str] = mapped_column(Text, default="", nullable=False)
    q3: Mapped[str] = mapped_column(Text, default="", nullable=False)
    q4: Mapped[str] = mapped_column(Text, default="", nullable=False)
    q5: Mapped[str] = mapped_column(Text, default="", nullable=False)
    q6: Mapped[str] = mapped_column(Text, default="", nullable=False)
    q7: Mapped[str] = mapped_column(Text, default="", nullable=False)
    q8: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class PreguntaSinRespuesta(Base):
    """Bandeja "Preguntas por enseñar" (corrida 2026-11-23, Agente 2).

    Cada pregunta del Asistente sin match interno, sin ayuda y sin
    fuente en Internet se registra/incrementa aquí para que el admin
    la enseñe con una regla. `estado`: pendiente|resuelta|descartada.
    Tablas NUEVAS: create_all las crea solas al arrancar; no se toca
    ninguna columna existente.
    """

    __tablename__ = "preguntas_sin_respuesta"
    __table_args__ = (
        Index("ix_preguntas_estado_ultima", "estado", "ultima_vez"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    pregunta: Mapped[str] = mapped_column(String(1000), nullable=False)
    veces: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    primera_vez: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    ultima_vez: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )
    estado: Mapped[str] = mapped_column(
        String(16), default="pendiente", nullable=False
    )  # pendiente|resuelta|descartada


class ReglaAsistente(Base):
    """Regla enseñada por el admin al Asistente (corrida 2026-11-23,
    Agente 2). El chat consulta las reglas ACTIVAS por coincidencia de
    subcadena normalizada (sin tildes, minúsculas) ANTES que las
    intenciones internas. Solo el admin las crea/aprueba (desde la
    bandeja o borrándolas); nada se auto-escribe.
    """

    __tablename__ = "reglas_asistente"
    __table_args__ = (
        Index("ix_reglas_asistente_activo", "activo"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    patron: Mapped[str] = mapped_column(String(1000), nullable=False)
    respuesta: Mapped[str] = mapped_column(Text, nullable=False)
    modulo: Mapped[str | None] = mapped_column(String(64), nullable=True)
    ruta: Mapped[str | None] = mapped_column(String(128), nullable=True)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    creado_por: Mapped[str | None] = mapped_column(String(64), nullable=True)
    creado_en: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class AsistenteUsoDiario(Base):
    """Contador de mensajes del Asistente por usuario y día (Fase 6
    mejoras-v1, tarea 1).

    Una fila por (usuario, fecha UTC): `mensajes` cuenta cada mensaje
    aceptado en POST /api/asistente/chat (incluidos los que caen en
    "no sé", en consejo personalizado o en solo-lectura; el 429 por
    límite NO se cuenta y el replay idempotente tampoco, porque no
    es un mensaje nuevo). Al cambiar de día UTC la fila es otra y el
    contador vuelve a cero: no hay borrado, el reinicio es por fecha.
    El invitado no tiene fila (sin user_id): su tope sigue siendo el
    limiter por minuto (5/min por IP), no un límite diario.
    """

    __tablename__ = "asistente_uso_diario"
    __table_args__ = (
        UniqueConstraint("user_id", "fecha", name="uq_asistente_uso_user_fecha"),
        Index("ix_asistente_uso_fecha", "fecha"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    fecha: Mapped[dt.date] = mapped_column(Date, nullable=False)
    mensajes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    actualizado_en: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class AsistenteFeedback(Base):
    """Voto útil / no útil sobre una respuesta del Asistente
    (Fase 6 mejoras-v1, tarea 3).

    QUÉ SE GUARDA (minimización de datos, documentado): solo la
    pregunta del usuario (truncada a 1000 caracteres, como en la
    bandeja), el voto ("util" | "no_util"), el usuario (NULL si es
    invitado) y la fecha. NO se guarda la respuesta del asistente ni
    el contenido completo de la conversación: para saber qué falló
    basta la pregunta + el voto + la fecha. Un "no_util" además
    re-registra la pregunta en `preguntas_sin_respuesta` (bandeja del
    admin), para que se pueda enseñar una regla; el invitado no entra
    en la bandeja (misma regla que las preguntas "no sé": un anónimo
    podría llenarla de spam), pero su voto sí queda aquí.
    """

    __tablename__ = "asistente_feedback"
    __table_args__ = (
        Index("ix_asistente_feedback_voto_fecha", "voto", "creado_en"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    pregunta: Mapped[str] = mapped_column(String(1000), nullable=False)
    voto: Mapped[str] = mapped_column(String(8), nullable=False)  # util|no_util
    creado_en: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Suscripcion(Base):
    """Suscripción de un usuario a un plan de pago (Fase 7 mejoras-v1).

    PREPARAR, NO ACTIVAR: no hay pago en línea ni cobro real. La
    suscripción la crea/activa el ADMINISTRADOR a mano (no hay
    pasarela conectada: ver app/pagos_proveedor.py, todo PENDIENTE).
    Una fila por usuario (user_id único): el plan vigente es esa
    fila; sin fila no hay suscripción (el usuario es prueba).

    Plan (canónico aquí): "esencial" | "crecimiento" |
    "negocio_total". El alias histórico "total" (User.requested_plan
    y PLAN_CARD_IDS, elegido al registrarse) significa lo mismo que
    "negocio_total" y se normaliza al entrar (ver
    app/api/suscripciones.py::normalizar_plan). Precios únicos:
    Esencial $19/mes, Crecimiento $49/mes, Negocio Total $99/mes,
    14 días de prueba gratis.

    Estados:
    - "prueba_activa": prueba gratuita de 14 días en curso; acceso
      hasta prueba_fin.
    - "activa": suscripción pagada vigente; acceso hasta
      renovacion_en.
    - "cancelada": el usuario (o el admin) la canceló, pero CONSERVA
      el acceso hasta acceso_hasta (= fin del periodo pagado o de la
      prueba, lo que aplique). No borra datos. Pasado acceso_hasta
      el acceso efectivo termina (estado efectivo "vencida").
    - "vencida": periodo terminado sin renovación; sin acceso.
    - "en_pausa": pausada por el admin; sin acceso mientras dure.
    El estado EFECTIVO (con fecha) lo calcula
    estado_efectivo_suscripcion(): una "cancelada" con acceso_hasta
    pasado y una "prueba_activa"/"activa" con su fin pasado se leen
    como "vencida" sin reescribir la fila.

    proveedor / proveedor_suscripcion_id: NULL siempre por ahora
    (sin pasarela). Cuando se conecte PayPal o Stripe, aquí irá el
    id de la suscripción en el proveedor; nunca claves.
    """

    __tablename__ = "suscripciones"
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_suscripciones_user_id"),
        Index("ix_suscripciones_prueba_fin", "prueba_fin"),
        Index("ix_suscripciones_estado", "estado"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    plan: Mapped[str] = mapped_column(String(32), nullable=False)
    estado: Mapped[str] = mapped_column(String(32), nullable=False)
    prueba_inicio: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    prueba_fin: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    renovacion_en: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    cancelada_en: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    acceso_hasta: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    proveedor: Mapped[str | None] = mapped_column(String(32), nullable=True)
    proveedor_suscripcion_id: Mapped[str | None] = mapped_column(
        String(128), nullable=True
    )
    creado_en: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    actualizado_en: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class StoreProduct(Base):
    """Producto de la Tienda (2026-12-03).

    Storefront publishing, NOT internal stock control: do NOT reuse
    InventoryItem for this. InventoryItem lacks category, type
    (producto/servicio), images, status/draft, slug, SEO fields,
    external URL and servicio link, and it is tied to stock movements
    + the "Hoy" low-stock index; mixing storefront publishing with
    internal stock control would pollute both.

    `type`: producto|servicio. `status`: activo|borrador — the public
    storefront only ever lists activo. `stock` is NULL for digital
    products and services (no stock control); `price_cents` is NULL
    for services (price on request / propuesta). `external_url` is
    the buy link (Hotmart / Square) for digital products; services
    link to /contacto via `servicio` (camisetas|publicitario|
    marketing) instead. `images` is a JSON list of http(s) URLs
    (max 10); `main_image` is the first display image.
    Seeded ONLY with Rubén's verified real offers (see
    app/api/tienda.py SEED_PRODUCTS); everything else starts empty.
    """

    __tablename__ = "store_products"
    __table_args__ = (
        UniqueConstraint("slug", name="uq_store_products_slug"),
        Index("ix_store_products_status", "status"),
        Index("ix_store_products_category", "category"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    type: Mapped[str] = mapped_column(
        String(16), default="producto", nullable=False
    )  # producto|servicio
    price_cents: Mapped[int | None] = mapped_column(Integer, nullable=True)
    currency: Mapped[str] = mapped_column(String(3), default="USD", nullable=False)
    sku: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    stock: Mapped[int | None] = mapped_column(Integer, nullable=True)
    available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    category: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    images: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    main_image: Mapped[str | None] = mapped_column(String(500), nullable=True)
    status: Mapped[str] = mapped_column(
        String(16), default="activo", nullable=False
    )  # activo|borrador
    seo_title: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    seo_description: Mapped[str] = mapped_column(String(300), default="", nullable=False)
    external_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    servicio: Mapped[str | None] = mapped_column(
        String(32), nullable=True
    )  # camisetas|publicitario|marketing (solo type=servicio)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class CertificateRecord(Base):
    """Certificado de finalización emitido (2026-12-21, orden de Rubén).

    Registro verificable de cada certificado real: al completar un
    curso con acceso real, la plataforma emite un ID público único
    (GROW-IA-2026-XXXXXX) y lo guarda aquí. La página pública
    /verificar consulta este registro por el ID (sin exponer correos
    ni IDs internos). La vista previa de administrador NO crea filas:
    solo la emisión real. Un admin puede revocar (status="revocado")
    con fecha y autor registrados; la verificación pública refleja el
    estado al momento de consultar.
    """

    __tablename__ = "certificados_emitidos"
    __table_args__ = (
        UniqueConstraint("public_id", name="uq_certificados_public_id"),
        Index("ix_certificados_user_course", "user_id", "course_slug"),
        Index("ix_certificados_status", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    public_id: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    holder_name: Mapped[str] = mapped_column(String(120), nullable=False)
    course_slug: Mapped[str] = mapped_column(String(120), nullable=False)
    course_title: Mapped[str] = mapped_column(String(200), nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="vigente", nullable=False
    )  # vigente|revocado
    issued_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    revoked_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    revoked_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class CourseProgress(Base):
    """Progreso de curso en servidor (2026-12-22, arreglo Nukitch).

    Una fila por (usuario, curso, lección). La emisión del certificado
    verificable valida contra estas filas, nunca contra lesson_ids o
    banderas que envíe el cliente. `course_slug`: "diplomado-ia" o
    "academia:<slug>" (en Academia la única lección es "finalizado":
    el contenido vive fuera de la plataforma y la fila registra la
    atestación con fecha en el servidor). La muestra gratuita
    (MUESTRA2026) no crea filas: no da progreso ni certificado.
    """

    __tablename__ = "curso_progreso"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "course_slug", "lesson_id",
            name="uq_curso_progreso_user_course_lesson",
        ),
        Index("ix_curso_progreso_user_course", "user_id", "course_slug"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    course_slug: Mapped[str] = mapped_column(String(120), nullable=False)
    lesson_id: Mapped[str] = mapped_column(String(80), nullable=False)
    completed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    completed_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )
