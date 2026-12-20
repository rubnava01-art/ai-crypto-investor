"""User management — administrators only. This is the master user control:
approve/reject pending accounts, change roles, set or reset passwords,
and delete users.

Roles (Acceso, 2026-10-26):
- super_admin: everything an admin can do, plus granting/revoking super
  admin status and managing other super admins' accounts. Only a super
  admin can create one, promote to one, or touch one's account.
- admin (is_admin=True): full control — users, settings, scanner, modes,
  kill switch, orders, exchange connections.
- prueba (is_admin=False): view everything and run tests (backtests,
  strategy evaluation, AI assistant) but cannot change any control.

Status (cuentas por aprobar, 2026-10-30, decisión del dueño):
- pending: account created by public registration, not yet approved by
  an admin. It cannot log in (login returns 403) and sees nothing.
  Approving removes the pending row; rejecting deletes the account.
- active: everyone else — admin-created accounts and approved accounts.
  Old accounts have no pending row, so nothing changes for them.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.hardening import audit
from app.core.security import (
    check_password_bytes,
    hash_password,
    is_super_admin,
    require_admin,
    revoke_user_tokens,
)
from app.database import get_db
from app.models.tables import (
    AIExplanation,
    Appointment,
    AuditLog,
    BusinessCost,
    ChatMessage,
    Contact,
    ExchangeConnection,
    HomeComment,
    HomePost,
    IdempotencyKey,
    PendingActivation,
    SuperAdminGrant,
    TrendSearch,
    User,
    WebAudit,
    Suscripcion,
    EmailEnvio,
    EmailVerification,
)

router = APIRouter(prefix="/api/users", tags=["users"])


class UserOut(BaseModel):
    id: int
    username: str
    role: str  # "super_admin" | "admin" | "prueba"
    is_admin: bool
    is_super_admin: bool
    status: str = "active"  # "active" | "pending"
    # Plan elegido en la landing al registrarse (A2, 2026-11-13):
    # "esencial" | "crecimiento" | "total" | None. El admin lo ve en
    # Control de usuarios junto a la cuenta pendiente, antes de aprobar.
    requested_plan: str | None = None
    # Origen de captación UTM (2026-12-17): qué campaña trajo el
    # registro (p. ej. instagram/manychat). Solo lo ve el admin en
    # Control de usuarios; None = llegó sin UTM.
    utm_source: str | None = None
    utm_medium: str | None = None
    utm_campaign: str | None = None
    utm_content: str | None = None
    utm_term: str | None = None
    created_at: str | None = None
    # Correo y nombre visible del perfil (2026-12-20): el login acepta
    # el correo como identificador, así que el admin necesita verlo en
    # Control de usuarios para localizar la cuenta de quien escribe
    # por correo. Solo viajan en esta respuesta require_admin; son los
    # campos opcionales del perfil, nunca se inventan.
    email: str | None = None
    display_name: str | None = None
    # Cuenta de prueba/demo (2026-12-20, orden de Rubén: el admin ve
    # las pruebas marcadas, sin mezclarlas con cuentas reales). Es la
    # cuenta demo sembrada "prueba" — el ROL prueba es el rol normal
    # de cualquier usuario sin admin y NO marca prueba por sí solo.
    es_cuenta_prueba: bool = False


class UserSuscripcionOut(BaseModel):
    estado: str  # estado efectivo (con fecha aplicada)
    plan: str
    acceso_activo: bool


class UserContactoOut(BaseModel):
    id: int
    name: str
    email: str | None = None


class UserCursoOut(BaseModel):
    course_title: str
    purchased: bool
    delivered: bool


class UserDetailOut(UserOut):
    """Perfil completo para el admin (2026-12-20): lo que el panel ya
    expone en otros módulos admin (módulos del perfil, suscripción,
    contacto vinculado y sus cursos), reunido en una sola vista. Sin
    contraseñas, tokens ni datos sensibles nuevos."""

    modulos: list[str] = []
    es_cliente_vinculado: bool = False
    suscripcion: UserSuscripcionOut | None = None
    contacto: UserContactoOut | None = None
    cursos: list[UserCursoOut] = []


def _password_byte_cap(v: str | None) -> str | None:
    """bcrypt cap (B2): reject passwords past 72 UTF-8 bytes. The
    minimum for SETTING a password is 12 (decisión de Rubén 2026-11-02);
    login keeps no minimum so existing accounts still sign in."""
    if v is None:
        return v
    try:
        check_password_bytes(v)
    except ValueError as e:
        raise ValueError(str(e)) from e
    return v


class CreateUserRequest(BaseModel):
    username: str = Field(min_length=3, max_length=64)
    password: str = Field(min_length=12, max_length=128)
    role: str = "prueba"  # "super_admin" | "admin" | "prueba"

    @field_validator("password")
    @classmethod
    def _password_bytes(cls, v: str) -> str:
        return _password_byte_cap(v)  # type: ignore[return-value]


class UpdateUserRequest(BaseModel):
    # Renombrar (2026-11-21): el admin puede corregir el nombre de
    # usuario; es único y revoca los tokens (el token lleva el nombre
    # en `sub`). Ninguno de estos campos cambia el plan elegido.
    username: str | None = Field(default=None, min_length=3, max_length=64)
    role: str | None = None  # "super_admin" | "admin" | "prueba"
    password: str | None = Field(default=None, min_length=12, max_length=128)

    @field_validator("password")
    @classmethod
    def _password_bytes(cls, v: str | None) -> str | None:
        return _password_byte_cap(v)


def _out(
    u: User,
    db: Session,
    super_flag: bool | None = None,
    pending: bool | None = None,
) -> UserOut:
    if super_flag is None:
        super_flag = is_super_admin(u, db)
    if pending is None:
        pending = (
            db.query(PendingActivation)
            .filter(PendingActivation.user_id == u.id)
            .first()
            is not None
        )
    return UserOut(
        id=u.id,
        username=u.username,
        role="super_admin" if super_flag else ("admin" if u.is_admin else "prueba"),
        is_admin=u.is_admin,
        is_super_admin=super_flag,
        status="pending" if pending else "active",
        requested_plan=u.requested_plan,
        utm_source=u.utm_source,
        utm_medium=u.utm_medium,
        utm_campaign=u.utm_campaign,
        utm_content=u.utm_content,
        utm_term=u.utm_term,
        created_at=u.created_at.isoformat() if u.created_at else None,
        email=u.email,
        display_name=u.display_name,
        es_cuenta_prueba=u.username.strip().lower() == "prueba",
    )


def _set_super(db: Session, user: User, grant: bool) -> None:
    row = (
        db.query(SuperAdminGrant)
        .filter(SuperAdminGrant.user_id == user.id)
        .first()
    )
    if grant and row is None:
        db.add(SuperAdminGrant(user_id=user.id))
    elif not grant and row is not None:
        db.delete(row)


def _detach_user_references(db: Session, user: User) -> None:
    """Desvincula al usuario de todas las tablas que lo referencian
    (bug de borrado, 2026-11-21): sin esto, DELETE /api/users/{id}
    devolvía 409 en Postgres para cualquier usuario con acciones
    auditadas — AuditLog.user_id (y las demás FK a users sin ondelete)
    bloquea el borrado. El historial se PRESERVA: las filas quedan con
    user_id NULL (actor anónimo), nunca se borran filas de auditoría
    ni de contenido ajenas; solo se borran las conexiones de exchange,
    que son metadatos propios del usuario. Las FK del modelo llevan el
    mismo ondelete, pero esta limpieza explícita hace que el borrado
    funcione en cualquier BD (SQLite no aplica las cascadas de la BD)
    y en BD creadas antes de la migración Alembic."""
    db.query(AuditLog).filter(AuditLog.user_id == user.id).update(
        {AuditLog.user_id: None}
    )
    db.query(IdempotencyKey).filter(IdempotencyKey.user_id == user.id).update(
        {IdempotencyKey.user_id: None}
    )
    db.query(AIExplanation).filter(AIExplanation.user_id == user.id).update(
        {AIExplanation.user_id: None}
    )
    db.query(Contact).filter(Contact.user_id == user.id).update(
        {Contact.user_id: None}
    )
    db.query(ChatMessage).filter(ChatMessage.user_id == user.id).update(
        {ChatMessage.user_id: None}
    )
    db.query(TrendSearch).filter(TrendSearch.user_id == user.id).update(
        {TrendSearch.user_id: None}
    )
    db.query(WebAudit).filter(WebAudit.user_id == user.id).update(
        {WebAudit.user_id: None}
    )
    db.query(Appointment).filter(
        Appointment.created_by_user_id == user.id
    ).update({Appointment.created_by_user_id: None})
    db.query(BusinessCost).filter(
        BusinessCost.created_by_user_id == user.id
    ).update({BusinessCost.created_by_user_id: None})
    # B9 (corrida seguridad 2026-11-23): posts y comentarios de Inicio
    # referencian al autor por author_id (FK ondelete SET NULL en el
    # modelo, pero SQLite no aplica cascadas de BD): sin esto el
    # borrado fallaba en Postgres para autores de posts/comentarios.
    # El contenido se PRESERVA con autor anónimo (NULL), nunca se borra.
    db.query(HomePost).filter(HomePost.author_id == user.id).update(
        {HomePost.author_id: None}
    )
    db.query(HomeComment).filter(HomeComment.author_id == user.id).update(
        {HomeComment.author_id: None}
    )
    # Conexiones de exchange: metadatos propios del usuario, se borran.
    db.query(ExchangeConnection).filter(
        ExchangeConnection.user_id == user.id
    ).delete(synchronize_session=False)
    # Suscripción y tokens de verificación: filas propias del usuario.
    # Sin borrarlas, una fila huérfana de suscripción (UNIQUE user_id)
    # rompe el registro de una cuenta nueva que reutilice el id, y un
    # token huérfano podría verificar a la cuenta equivocada
    # (activación inmediata 2026-12-16: toda cuenta nace con fila de
    # suscripción de prueba).
    db.query(Suscripcion).filter(
        Suscripcion.user_id == user.id
    ).delete(synchronize_session=False)
    db.query(EmailVerification).filter(
        EmailVerification.user_id == user.id
    ).delete(synchronize_session=False)
    # Registro de envíos (dedupe diario por usuario): también propio;
    # huérfano bloquearía la bienvenida de una cuenta que reutilice
    # el id.
    db.query(EmailEnvio).filter(
        EmailEnvio.user_id == user.id
    ).delete(synchronize_session=False)


def _role_to_admin(role: str) -> bool:
    r = (role or "").strip().lower()
    if r in ("admin", "administrator", "administrador"):
        return True
    if r in ("prueba", "viewer", "test", "user", "usuario"):
        return False
    raise HTTPException(status_code=422, detail="role must be 'admin' or 'prueba'")


@router.get("", response_model=list[UserOut])
def list_users(
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(User).order_by(User.id).offset(offset).limit(limit).all()
    # Un solo SELECT de grants y otro de pendientes (antes: uno por usuario).
    grant_ids = (
        {
            g.user_id
            for g in db.query(SuperAdminGrant)
            .filter(SuperAdminGrant.user_id.in_([u.id for u in rows]))
            .all()
        }
        if rows
        else set()
    )
    pending_ids = (
        {
            p.user_id
            for p in db.query(PendingActivation)
            .filter(PendingActivation.user_id.in_([u.id for u in rows]))
            .all()
        }
        if rows
        else set()
    )
    return [
        _out(u, db, super_flag=(u.id in grant_ids), pending=(u.id in pending_ids))
        for u in rows
    ]


@router.get("/{user_id}", response_model=UserDetailOut)
def get_user_detail(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Perfil completo de un usuario para el admin (2026-12-20).

    Reúne lo que el panel ya expone por separado: módulos que le
    tocan a su perfil (perfiles.modulos_para), su suscripción con
    estado efectivo, el contacto CRM vinculado si lo hay y los
    cursos comprados/entregados de ese contacto. Solo admin; nunca
    viajan contraseñas ni tokens.
    """
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    from app.core.perfiles import es_cliente_vinculado, modulos_para
    from app.models.tables import Contact, Course, CourseEnrollment

    base = _out(user, db)
    sub = db.query(Suscripcion).filter(Suscripcion.user_id == user.id).first()
    suscripcion = None
    if sub is not None:
        from app.api.suscripciones import estado_efectivo, tiene_acceso

        suscripcion = UserSuscripcionOut(
            estado=estado_efectivo(sub),
            plan=sub.plan,
            acceso_activo=tiene_acceso(sub),
        )
    contacto = None
    cursos: list[UserCursoOut] = []
    contact = db.query(Contact).filter(Contact.user_id == user.id).first()
    if contact is not None:
        contacto = UserContactoOut(
            id=contact.id, name=contact.name, email=contact.email
        )
        rows = (
            db.query(CourseEnrollment, Course)
            .join(Course, Course.id == CourseEnrollment.course_id)
            .filter(CourseEnrollment.contact_id == contact.id)
            .order_by(Course.sort_order.asc(), Course.id.asc())
            .all()
        )
        cursos = [
            UserCursoOut(
                course_title=course.title,
                purchased=enrollment.purchased,
                delivered=enrollment.delivered,
            )
            for enrollment, course in rows
        ]
    return UserDetailOut(
        **base.model_dump(),
        modulos=sorted(modulos_para(user, db)),
        es_cliente_vinculado=es_cliente_vinculado(db, user),
        suscripcion=suscripcion,
        contacto=contacto,
        cursos=cursos,
    )


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: CreateUserRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    username = payload.username.strip()
    # Nukitch 2026-12-18: unicidad sin distinguir mayúsculas, en
    # línea con el login (func.lower) y con el registro público.
    if (
        db.query(User)
        .filter(func.lower(User.username) == username.lower())
        .first()
        is not None
    ):
        raise HTTPException(status_code=409, detail="Username already exists")
    want_super = (payload.role or "").strip().lower() == "super_admin"
    if want_super and not is_super_admin(admin, db):
        raise HTTPException(
            status_code=403, detail="Only a super admin can create a super admin"
        )
    user = User(
        username=username,
        password_hash=hash_password(payload.password),
        is_admin=True if want_super else _role_to_admin(payload.role),
    )
    db.add(user)
    db.flush()
    if want_super:
        _set_super(db, user, True)
    db.commit()
    db.refresh(user)
    # Auditoría (M2): quién creó a quién, con qué rol. Sin contraseñas.
    audit(db, admin, "users.create", "user", str(user.id),
          details={"username": user.username, "role": payload.role})
    return _out(user, db)


@router.patch("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: UpdateUserRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    caller_super = is_super_admin(admin, db)
    target_super = is_super_admin(user, db)
    was_admin = user.is_admin
    if target_super and not caller_super:
        raise HTTPException(
            status_code=403, detail="Only a super admin can change a super admin's account"
        )
    role_changed = False
    role_effective_changed = False
    username_changed = False
    old_username = user.username
    if payload.username is not None:
        new_username = payload.username.strip()
        if new_username != user.username:
            # Nukitch 2026-12-18: choque sin distinguir mayúsculas y
            # excluyendo la propia fila (renombrar «Maria» a «maria»
            # es el mismo usuario, no un duplicado).
            clash = (
                db.query(User)
                .filter(
                    func.lower(User.username) == new_username.lower(),
                    User.id != user.id,
                )
                .first()
            )
            if clash is not None:
                raise HTTPException(
                    status_code=409, detail="Username already exists"
                )
            # El nombre va en el `sub` del token: renombrar revoca las
            # sesiones del usuario, igual que cambiar su clave.
            user.username = new_username
            username_changed = True
    if payload.role is not None:
        want_super = payload.role.strip().lower() == "super_admin"
        if want_super and not caller_super:
            raise HTTPException(
                status_code=403, detail="Only a super admin can grant super admin status"
            )
        if user.id == admin.id and target_super and not want_super:
            raise HTTPException(
                status_code=400, detail="You cannot remove your own super admin status"
            )
        role_changed = True
        if want_super:
            # Promoción a super admin: también revoca tokens viejos
            # (D12, NEST 2026-11-17): un token pre-promoción no debe
            # seguir valiendo con el rol nuevo.
            if not target_super:
                role_effective_changed = True
            user.is_admin = True
            _set_super(db, user, True)
        else:
            new_admin = _role_to_admin(payload.role)
            if user.id == admin.id and not new_admin:
                raise HTTPException(status_code=400, detail="You cannot remove your own admin role")
            if user.is_admin and not new_admin:
                admins = db.query(User).filter(User.is_admin.is_(True)).count()
                if admins <= 1:
                    raise HTTPException(status_code=400, detail="Cannot demote the last admin")
            # Perder super, o pasar de admin a prueba, es una degradación;
            # pasar de prueba a admin es una promoción: cualquier cambio
            # efectivo de rol revoca los tokens viejos (B1 + D12).
            if target_super or (was_admin != new_admin):
                role_effective_changed = True
            _set_super(db, user, False)
            user.is_admin = new_admin
    password_changed = bool(payload.password)
    if payload.password:
        user.password_hash = hash_password(payload.password)
    if password_changed or role_effective_changed or username_changed:
        revoke_user_tokens(user)
    db.commit()
    db.refresh(user)
    # Auditoría (M2): cambio de rol y/o reseteo de contraseña. El valor
    # de la contraseña nunca se registra, solo el hecho del cambio.
    if role_changed or password_changed or username_changed:
        audit(db, admin, "users.update", "user", str(user.id),
              details={"username": user.username,
                       "old_username": old_username if username_changed else None,
                       "role_changed": role_changed,
                       "password_changed": password_changed,
                       "username_changed": username_changed})
    return _out(user, db)


@router.post("/{user_id}/approve", response_model=UserOut)
def approve_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Approve a pending account: it can log in from now on. Any admin
    can approve (user management is admin-level); super admin exclusivity
    applies only to super admin accounts, and pending accounts are never
    super admins when created."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    row = (
        db.query(PendingActivation)
        .filter(PendingActivation.user_id == user.id)
        .first()
    )
    if row is None:
        raise HTTPException(
            status_code=409, detail="User is not pending activation"
        )
    db.delete(row)
    db.commit()
    db.refresh(user)
    audit(db, admin, "users.approve", "user", str(user.id),
          details={"username": user.username})
    # Fase 8 mejoras-v1, tarea 4: bienvenida tras la aprobación (no
    # antes). Solo si tiene correo; queda encolada en la cola stub —
    # PENDIENTE de proveedor, ningún correo sale real. Una vez al día.
    from app.core import correos_fase8

    correos_fase8.encolar_bienvenida(db, user)
    return _out(user, db)


@router.post("/{user_id}/reject", status_code=status.HTTP_204_NO_CONTENT)
def reject_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Reject a pending account: the account is deleted, it never entered.
    Refused for admin/super accounts (a pending account should never be
    one, but an admin could have promoted it before rejecting)."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    row = (
        db.query(PendingActivation)
        .filter(PendingActivation.user_id == user.id)
        .first()
    )
    if row is None:
        raise HTTPException(
            status_code=409, detail="User is not pending activation"
        )
    if user.is_admin or is_super_admin(user, db):
        raise HTTPException(
            status_code=400,
            detail="Cannot reject an admin account; demote it first",
        )
    # Auditoría ANTES de borrar (después ya no hay fila que referenciar).
    audit(db, admin, "users.reject", "user", str(user.id),
          details={"username": user.username})
    _detach_user_references(db, user)
    db.delete(row)
    db.delete(user)
    db.commit()
    return None


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own account")
    if is_super_admin(user, db):
        if not is_super_admin(admin, db):
            raise HTTPException(
                status_code=403, detail="Only a super admin can delete a super admin"
            )
        if db.query(SuperAdminGrant).count() <= 1:
            raise HTTPException(status_code=400, detail="Cannot delete the last super admin")
    if user.is_admin:
        admins = db.query(User).filter(User.is_admin.is_(True)).count()
        if admins <= 1:
            raise HTTPException(status_code=400, detail="Cannot delete the last admin")
    # Auditoría ANTES de borrar (después ya no hay fila que referenciar).
    audit(db, admin, "users.delete", "user", str(user.id),
          details={"username": user.username})
    _detach_user_references(db, user)
    _set_super(db, user, False)  # explicit: SQLite may not enforce the FK cascade
    pending = (
        db.query(PendingActivation)
        .filter(PendingActivation.user_id == user.id)
        .first()
    )
    if pending is not None:
        db.delete(pending)
    db.delete(user)
    db.commit()
    return None
