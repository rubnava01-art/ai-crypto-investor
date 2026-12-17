"""In-memory sliding-window rate limiter (single worker, Phase 1 assumption).

Fase 2 (M3): heavy endpoints that were unlimited are now limited PER
USER (not per IP): strategy evaluation, tendencias research and the
market endpoints. Per-user keys survive NAT/proxy sharing and cannot be
dodged by rotating IPs.

Real IP behind the Render proxy — DOCUMENTED LIMITATION, not silently
"fixed": this service never trusts X-Forwarded-For (any client can
forge it, which would let an attacker both evade IP limits and get
other users' IPs blocked). Behind Render, request.client.host may
collapse to a shared proxy IP, so the IP-based login/register/challenge
limiters are only a second layer: the real gates are the per-user
limiters here and the per-account login lockout below. Trusting the
proxy header would require an allow-list of Render's egress IPs in
front of the app (uvicorn --proxy-headers with trusted hosts), which
is a deployment change, not a code guess.
"""
import json
import time
from collections import defaultdict, deque

from fastapi import HTTPException, status

from app.models.tables import LoginLockoutRow


def too_many_requests(detail: str, retry_after_s: int = 60) -> HTTPException:
    """429 con cabecera Retry-After (M-1, corrida 2026-11-14).

    El cliente necesita saber cuánto esperar antes de reintentar; un
    429 sin la cabecera no dice si son segundos o minutos.
    `retry_after_s` es la ventana del limiter que dispara el 429
    (60 s en todos los limiters por usuario; el lockout de login,
    300 s, ya lleva su propia cabecera y no usa este helper).
    """
    return HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail=detail,
        headers={"Retry-After": str(retry_after_s)},
    )


class RateLimiter:
    def __init__(self, max_requests: int, window_seconds: int):
        self.max_requests = max_requests
        self.window = window_seconds
        self._hits: dict[str, deque] = defaultdict(deque)

    def _prune(self, key: str) -> deque:
        now = time.monotonic()
        q = self._hits[key]
        while q and now - q[0] > self.window:
            q.popleft()
        return q

    def peek(self, key: str) -> bool:
        """True si `allow` aceptaría, SIN consumir presupuesto. Para
        chequear varios limiters a la vez y consumir solo si todos
        aceptan (endurecimiento chat 2026-12-12)."""
        return len(self._prune(key)) < self.max_requests

    def record(self, key: str) -> None:
        """Consume un cupo sin chequear (tras peeks de varios limiters)."""
        self._prune(key).append(time.monotonic())

    def allow(self, key: str) -> bool:
        if not self.peek(key):
            return False
        self.record(key)
        return True

    def clear(self) -> None:
        """Vaciar todos los contadores (solo para tests: la suite comparte
        un único proceso y un test de ráfaga no debe bloquear los demás)."""
        self._hits.clear()


login_limiter = RateLimiter(max_requests=10, window_seconds=60)

# Fase 1 mejoras-v1, tarea 2: el registro tenía el mismo presupuesto
# que el login (10/min por IP compartido): una ráfaga de logins
# bloqueaba registrarse y viceversa. Presupuesto propio, mismo tope
# (10/min por IP): separarlo es la mejora — un tope menor (5/min)
# rompía la ráfaga legítima de registro de la suite. El reenvío de
# verificación también va aparte (5/min).
register_limiter = RateLimiter(max_requests=10, window_seconds=60)
resend_limiter = RateLimiter(max_requests=5, window_seconds=60)

# Perfil invitado (corrida 2026-11-23, mejoras óptimas, Fase 1):
# limiters propios por IP — un invitado no tiene user.id, así que la
# clave es la IP (con la limitación documentada arriba: tras el proxy
# de Render la IP puede colapsar; por eso los umbrales son bajos y el
# invitado solo llega a lecturas públicas + chat de solo lectura).
# Emisión de token 3/min, chat 5/min, resto de lecturas 30/min.
guest_issue_limiter = RateLimiter(max_requests=3, window_seconds=60)
guest_chat_limiter = RateLimiter(max_requests=5, window_seconds=60)
guest_read_limiter = RateLimiter(max_requests=30, window_seconds=60)

# Mercado público (corrección P0-1, 2026-11-23): /api/public/market/*
# sirve solo datos públicos de mercado a cualquier principal
# autenticado (incluido invitado). Límite propio por IP, 30/min,
# separado del de lecturas de invitado para no mezclar presupuestos.
public_market_limiter = RateLimiter(max_requests=30, window_seconds=60)

# Trabajo pesado por usuario (corrida 3 agentes): backtest y auditoría web
# eran ilimitados y accesibles al rol prueba; un bucle bastaba para agotar
# el pool de hilos del tier gratuito. Límites generosos para no romper el
# uso normal; la suite los verifica.
backtest_limiter = RateLimiter(max_requests=30, window_seconds=60)
auditor_limiter = RateLimiter(max_requests=60, window_seconds=60)

# Fase 2 (M3): endpoints pesados sin límite, ahora por USUARIO. Generosos
# (60/min) porque el uso normal es de un solo dueño; el objetivo es
# frenar bucles, no al usuario.
strategy_limiter = RateLimiter(max_requests=60, window_seconds=60)
tendencias_limiter = RateLimiter(max_requests=60, window_seconds=60)
market_limiter = RateLimiter(max_requests=60, window_seconds=60)

# Corrida 2026-11-10 (M-1, Agente 3): Correos no tenía límite ni en
# escrituras ni en lecturas; un bucle con cuerpos de 20 KB llenaba la
# BD sin freno. 30/min por usuario, como backtest (generoso para el uso
# normal de un solo dueño).
correos_limiter = RateLimiter(max_requests=30, window_seconds=60)

# Servicios + Calculadora (2026-11-25): formulario público de /contacto.
# Sin auth, así que el límite es por IP (misma limitación documentada
# arriba sobre el proxy de Render: segunda capa, umbral bajo). 5/hora:
# un humano real rara vez escribe dos veces en una hora; un bot que
# rellena el formulario se frena sin bloquear al dueño.
contacto_limiter = RateLimiter(max_requests=5, window_seconds=3600)
# Endurecimiento del chat autónomo (auditoría Nukitch 2026-12-12):
# topes propios para las ESCRITURAS de visitante (crear lead y
# solicitar cita), además del 5/min de chat. Un visitante honesto
# crea 1-2 leads y 1-2 solicitudes; los topes frenan spam de leads
# falsos y slot-squatting sin tocar el flujo normal. Clave: IP para
# invitados (con la limitación documentada arriba), user.id para
# autenticados; la identidad (email/teléfono reclamado) tiene su
# propio tope diario.
guest_lead_ip_limiter = RateLimiter(max_requests=5, window_seconds=3600)
guest_lead_ip_day_limiter = RateLimiter(max_requests=15, window_seconds=86400)
guest_lead_identity_limiter = RateLimiter(max_requests=3, window_seconds=86400)
guest_cita_ip_limiter = RateLimiter(max_requests=5, window_seconds=3600)
guest_cita_ip_day_limiter = RateLimiter(max_requests=15, window_seconds=86400)


class LoginLockout:
    """Per-account backoff after failed logins (M3).

    After MAX_FAILURES consecutive failures inside WINDOW_SECONDS, the
    account is locked for LOCKOUT_SECONDS. A success resets the
    counter. Threshold 10 (not 3-5): with 4-char minimum passwords the
    IP limiter (10/min) already throttles distributed guessing, and a
    lower threshold would lock the owner out on ordinary typos.

    Nukitch 2026-12-03 (N2): el estado vive TAMBIÉN en la tabla
    `login_lockouts` cuando el llamador pasa una sesión `db` (el
    login la pasa). La memoria sola se evaporaba en cada reinicio
    del tier gratuito; la BD sobrevive al cold start. La memoria
    sigue siendo la vía rápida y el respaldo: si la tabla no existe
    (migración pendiente) o la BD falla, el bloqueo en memoria sigue
    vigente y nada rompe. Las marcas de la BD usan tiempo de pared
    (epoch) porque el reloj monotónico se reinicia con el proceso;
    la memoria sigue usando monotónico. `locked` es verdadero si
    CUALQUIERA de las dos vías dice bloqueado. `clear()` sin sesión
    vacía además la tabla con su propia sesión (best-effort): los
    tests llaman a clear() sin `db` y un bloqueo persistido no debe
    sobrevivirle.
    """

    MAX_FAILURES = 10
    WINDOW_SECONDS = 15 * 60
    LOCKOUT_SECONDS = 5 * 60

    def __init__(self) -> None:
        self._failures: dict[str, list[float]] = defaultdict(list)
        self._locked_until: dict[str, float] = {}

    # ---------------------------------------------------------- memoria --
    def _mem_locked(self, username: str) -> bool:
        until = self._locked_until.get(username)
        if until is None:
            return False
        if time.monotonic() >= until:
            del self._locked_until[username]
            self._failures.pop(username, None)
            return False
        return True

    # --------------------------------------------------------------- BD --
    @staticmethod
    def _db_row(db, username: str):
        """Fila de bloqueo o None. None TAMBIÉN si la tabla no existe
        (migración pendiente) o la BD falla: el llamador cae a memoria."""
        try:
            return (
                db.query(LoginLockoutRow)
                .filter(LoginLockoutRow.username == username)
                .first()
            )
        except Exception:  # noqa: BLE001 - respaldo a memoria
            db.rollback()
            return None

    @staticmethod
    def _db_failures(row: LoginLockoutRow) -> list:
        try:
            fails = json.loads(row.failures_json or "[]")
            return [float(t) for t in fails] if isinstance(fails, list) else []
        except (ValueError, TypeError):
            return []

    @staticmethod
    def _db_delete_all(db) -> None:
        db.query(LoginLockoutRow).delete()
        db.commit()

    # ---------------------------------------------------------- interfaz --
    def clear(self, db=None) -> None:
        self._failures.clear()
        self._locked_until.clear()
        if db is None:
            try:
                from app.database import SessionLocal

                _db = SessionLocal()
                try:
                    self._db_delete_all(_db)
                finally:
                    _db.close()
            except Exception:  # noqa: BLE001 - sin tabla/BD: nada que borrar
                pass
            return
        try:
            self._db_delete_all(db)
        except Exception:  # noqa: BLE001 - respaldo: la memoria ya está vacía
            db.rollback()

    def locked(self, username: str, db=None) -> bool:
        if self._mem_locked(username):
            return True
        if db is None:
            return False
        row = self._db_row(db, username)
        if row is None or row.locked_until is None:
            return False
        return time.time() < row.locked_until

    def record_failure(self, username: str, db=None) -> None:
        now_m = time.monotonic()
        hits = [t for t in self._failures[username] if now_m - t <= self.WINDOW_SECONDS]
        hits.append(now_m)
        self._failures[username] = hits
        if len(hits) >= self.MAX_FAILURES:
            self._locked_until[username] = now_m + self.LOCKOUT_SECONDS
        if db is None:
            return
        try:
            row = self._db_row(db, username)
            now = time.time()
            if row is None:
                row = LoginLockoutRow(
                    username=username, failures_json="[]", locked_until=None
                )
                db.add(row)
            fails = [t for t in self._db_failures(row) if now - t <= self.WINDOW_SECONDS]
            fails.append(now)
            row.failures_json = json.dumps(fails)
            if len(fails) >= self.MAX_FAILURES:
                row.locked_until = now + self.LOCKOUT_SECONDS
            db.commit()
        except Exception:  # noqa: BLE001 - la memoria ya lo tiene
            db.rollback()

    def record_success(self, username: str, db=None) -> None:
        self._failures.pop(username, None)
        self._locked_until.pop(username, None)
        if db is None:
            return
        try:
            row = self._db_row(db, username)
            if row is not None:
                db.delete(row)
                db.commit()
        except Exception:  # noqa: BLE001 - la memoria ya está limpia
            db.rollback()

    def clear_user(self, username: str, db=None) -> None:
        """Limpia fallos y bloqueo de UNA cuenta (memoria + BD).

        Lo usa la recuperación del dueño por entorno: tras resetear
        la clave del admin, un bloqueo por intentos fallidos no debe
        seguir dejándolo fuera con la clave nueva ya correcta."""
        self.record_success(username, db)


login_lockout = LoginLockout()
