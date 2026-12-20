"""Academia — Grow Business Platform, Fase 2 (módulo Estudiar).

Catalog of Rubén's REAL digital products, seeded from documented records
(MEMORY.md + academia-campaign): the 6 Hotmart ebooks at $19.99, the Pack
Creador Completo at $59.99 and the $400 Academy (PayPal/Square). No URL or
price is invented here.

Permissions follow the platform RBAC:
- any authenticated user (admin or "prueba") can READ the catalog;
- the per-course student lists are ADMIN-ONLY since 2026-11-23
  (resuelve la pregunta abierta 6 del informe de seguridad: el
  listado de alumnos expone datos de clientes);
- only admins can edit courses and register/update/delete deliveries
  (require_admin -> 403 for prueba).

Delivery tracking links the Academy to the CRM: an enrollment ties one
CRM contact to one course, with purchased/delivered flags + timestamps.
"""
import base64
import logging
from decimal import Decimal, InvalidOperation
from pathlib import Path

from fastapi import APIRouter, Depends, Query, HTTPException, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.security import (
    Guest,
    Principal,
    get_current_user,
    guest_read_guard,
    require_admin,
)
from app.database import get_db
from app.models.tables import Contact, Course, CourseEnrollment, User, utcnow

router = APIRouter(prefix="/api/academy", tags=["academy"])

KINDS = ("ebook", "pack", "academia", "guia", "diplomado")

# Diplomado de Inteligencia Artificial (2026-12-14, orden de Rubén):
# valor módico/simbólico para especialistas. EL PRECIO VIVE AQUÍ, en
# un solo lugar: cambiar esta constante (o editar el curso como admin
# vía PUT /courses/{id}) es todo lo que hace falta. El contenido del
# diplomado (módulos y lecciones) vive en el frontend
# (lib/diplomado.ts); el backend solo aporta el producto del catálogo
# y el registro de alumnos/compras existente. La compra se paga en
# el checkout de Square (DIPLOMADO_SQUARE_URL, link de Rubén
# 2026-12-16); tras el pago el admin registra la compra como
# enrollment y activa el acceso, igual que con el resto.
# El certificado es de FINALIZACIÓN de Grow Business Platform: no es
# un título acreditado ni oficial.
DIPLOMADO_SLUG = "diplomado-inteligencia-artificial"
DIPLOMADO_PRICE_USD = "49.99"
DIPLOMADO_SQUARE_URL = "https://square.link/u/ij3U3liY"

# --- Real PDF files (Fase 2.5) --------------------------------------------
# The actual PDFs live in the repo at backend/app/assets/pdfs/ and are served
# ONLY through the authenticated download endpoint below (never static).
# Map: course slug -> PDF filename inside PDF_DIR.
PDF_DIR = Path(__file__).resolve().parent.parent / "assets" / "pdfs"
PDF_FILES: dict[str, str] = {
    "manual-ia-emprendedores": "manual-ia-emprendedores.pdf",
    "manual-claude": "manual-claude.pdf",
    "manual-marketing-2027": "manual-marketing-2027.pdf",
    "whatsapp-vende": "whatsapp-vende.pdf",
    "sistema-contenido-ia": "sistema-contenido-ia.pdf",
    "marca-personal-rentable": "marca-personal-rentable.pdf",
    # Free guide (Nov 2026): not an "ebook" kind on purpose — EBOOK_SLUGS
    # feeds the Pack, which is exactly the 6 manuals, so a new kind keeps
    # the Pack at 6 downloads.
    "guia-comandos-prompts-visuales": "guia-comandos-prompts-visuales-chatgpt.pdf",
    # The $400 Academy delivers its complete-course PDF.
    "academia-habilidades-negocio": "academia-curso-completo.pdf",
    # The Pack has no single file: it is the 6 ebook PDFs (see downloads).
}
PACK_SLUG = "pack-creador-completo"

logger = logging.getLogger(__name__)


def ensure_pdf_file(filename: str) -> Path | None:
    """Return the PDF path, materializing it from its .b64 sibling if needed.

    The deploy pipeline (GitHub push-files) only accepts UTF-8 text, so the
    repo ALSO ships each PDF as base64 text (``<name>.pdf.b64``) next to the
    binary. On hosts where the binary itself did not survive the deploy
    (e.g. Render), decode the .b64 into the real .pdf on first use.
    Idempotent, and never raises: on any failure it logs and returns None so
    the caller answers its usual 404.
    """
    path = PDF_DIR / filename
    if path.is_file():
        return path
    b64_path = PDF_DIR / f"{filename}.b64"
    if not b64_path.is_file():
        return None
    try:
        data = base64.b64decode(b64_path.read_text(encoding="ascii"))
        path.write_bytes(data)
        logger.info("Materialized PDF %s from its base64 source", filename)
    except Exception:  # defensive: a corrupt .b64 must not break downloads
        logger.exception("Failed to materialize PDF %s from base64", filename)
        return None
    return path if path.is_file() else None

# --- Real catalog (documented 2026-10-07 / academia-campaign) --------------
# (slug, title, description, price_usd, kind, buy_url, delivery_note)
CATALOG: list[tuple[str, str, str, str, str, str, str]] = [
    (
        "manual-ia-emprendedores",
        "Manual de IA para Emprendedores",
        "Manual práctico de inteligencia artificial aplicada a emprender, por Rubén.",
        "19.99",
        "ebook",
        "https://go.hotmart.com/B107872670I",
        "Entrega digital vía Hotmart tras el pago.",
    ),
    (
        "manual-claude",
        "Manual de Muse",
        "Guía práctica para trabajar con Muse en el día a día, por Rubén.",
        "19.99",
        "ebook",
        "https://go.hotmart.com/H107872686Y",
        "Entrega digital vía Hotmart tras el pago.",
    ),
    (
        "manual-marketing-2027",
        "Manual de Marketing 2027",
        "Manual de marketing con la mirada puesta en 2027, por Rubén.",
        "19.99",
        "ebook",
        "https://go.hotmart.com/B107872713S",
        "Entrega digital vía Hotmart tras el pago.",
    ),
    (
        "whatsapp-vende",
        "WhatsApp Vende",
        "Manual para vender por WhatsApp, paso a paso, por Rubén.",
        "19.99",
        "ebook",
        "https://go.hotmart.com/R107890527U",
        "Entrega digital vía Hotmart tras el pago.",
    ),
    (
        "sistema-contenido-ia",
        "Sistema de Contenido con IA",
        "Sistema para crear contenido con ayuda de la inteligencia artificial, por Rubén.",
        "19.99",
        "ebook",
        "https://go.hotmart.com/H107890643K",
        "Entrega digital vía Hotmart tras el pago.",
    ),
    (
        "marca-personal-rentable",
        "Marca Personal Rentable",
        "Manual para construir una marca personal rentable, por Rubén.",
        "19.99",
        "ebook",
        "https://go.hotmart.com/W107890679J",
        "Entrega digital vía Hotmart tras el pago.",
    ),
    (
        # Free guide, Nov 2026 (title + subtitle verified from the PDF
        # itself; no price / no buy link provided — free direct download).
        "guia-comandos-prompts-visuales",
        "Guía de Comandos y Prompts Visuales",
        "Biblioteca práctica para crear anuncios, fotografías, infografías, "
        "contenido para redes sociales y diseños comerciales con ChatGPT.",
        "0.00",
        "guia",
        "",
        "Guía gratuita: descarga directa en la plataforma, sin costo.",
    ),
    (
        "pack-creador-completo",
        "Pack Creador Completo",
        "Los 6 manuales de Rubén en un solo pack (PDF).",
        "59.99",
        "pack",
        "https://go.hotmart.com/D107932748G",
        "Entrega digital vía Hotmart tras el pago (los 6 PDFs).",
    ),
    (
        "academia-habilidades-negocio",
        "Academia de Habilidades de Negocio",
        "La academia completa de habilidades de negocio de Rubén: los 6 manuales "
        "en PDF más el PDF del curso completo.",
        "400.00",
        "academia",
        "https://py.pl/DmZD4WMDLU2VkraMHHo4kg",
        "Pago por PayPal (https://py.pl/DmZD4WMDLU2VkraMHHo4kg) o Square "
        "(https://square.link/u/ewarbJoj). Entrega manual el mismo día: el "
        "comprador envía su comprobante por WhatsApp/DM y recibe los 6 PDFs "
        "+ el PDF del curso completo.",
    ),
    (
        # Diplomado de IA (2026-12-14): 6 módulos, 24 lecciones con
        # videos verificados y certificado de finalización (no es un
        # título acreditado). Precio en DIPLOMADO_PRICE_USD (arriba).
        DIPLOMADO_SLUG,
        "Diplomado de Inteligencia Artificial",
        "Formación práctica en IA para especialistas y emprendedores: "
        "fundamentos, machine learning, deep learning, LLMs e IA "
        "generativa, agentes y automatización, ética y proyecto final. "
        "6 módulos, 24 lecciones con videos y certificado de "
        "finalización de Grow Business Platform (no es un título "
        "acreditado).",
        DIPLOMADO_PRICE_USD,
        "diplomado",
        DIPLOMADO_SQUARE_URL,
        "Pago seguro con Square (tarjeta, Google Pay o Cash App "
        "Pay). Tras tu pago activamos tu acceso: conserva tu recibo "
        "de Square. El temario y las lecciones viven en Estudiar > "
        "Diplomado IA; el certificado es de finalización, no un "
        "título acreditado.",
    ),
]


# Ebook slugs in catalog order (the Pack is exactly these 6 PDFs).
EBOOK_SLUGS = [entry[0] for entry in CATALOG if entry[4] == "ebook"]


def seed_academy_catalog(db: Session) -> None:
    """Insert any catalog item that is missing (idempotent by slug).

    B2 (2026-12-02): una sola consulta con solo la columna slug, en
    vez de cargar todas las filas completas (.all() + set en Python).
    (Un exists() por candidato serían N consultas, peor que una sola.)

    Diplomado (2026-12-16): su fila además sincroniza
    buy_url/delivery_note desde el catálogo en cada arranque:
    producción ya tenía la fila de la era de solicitud de orden y
    el checkout de Square debe llegarle sin edición manual. Solo
    esos dos campos; el precio queda como lo deje el admin.
    """
    existing = {row[0] for row in db.query(Course.slug).all()}
    added = False
    for i, (slug, title, desc, price, kind, url, note) in enumerate(CATALOG):
        if slug in existing:
            if slug == DIPLOMADO_SLUG:
                row = db.query(Course).filter(Course.slug == slug).one()
                if row.buy_url != url or row.delivery_note != note:
                    row.buy_url = url
                    row.delivery_note = note
                    added = True
            continue
        db.add(
            Course(
                slug=slug,
                title=title,
                description=desc,
                price_usd=Decimal(price),
                kind=kind,
                buy_url=url,
                delivery_note=note,
                sort_order=i,
            )
        )
        added = True
    if added:
        db.commit()


# ---------------------------------------------------------------- schemas --

class CourseDownload(BaseModel):
    course_id: int
    title: str
    filename: str


class CourseOut(BaseModel):
    id: int
    slug: str
    title: str
    description: str
    price_usd: str  # money stays a string end-to-end
    kind: str
    buy_url: str
    delivery_note: str
    sort_order: int
    # F4-5 (corrida 2026-11-24, A3 H-24): el nº de alumnos solo lo ve
    # el admin; para invitado/prueba el campo llega como null (no como
    # 0: 0 sería un dato falso, null es "no lo ves").
    students_count: int | None = None
    # Acceso al contenido (2026-12-20, orden de Rubén: "como Admin
    # quiero ver todo siempre"): el admin tiene acceso completo a todo
    # el catálogo sin compra ni activación, y ese bypass es explícito
    # en la respuesta para que la UI lo muestre como vista de
    # administrador. Hoy la descarga de PDF exige sesión registrada
    # (ver download_course_pdf); el gating por compra real sigue
    # pendiente de decisión — cuando exista, el admin seguirá con
    # has_access=True por esta misma regla.
    has_access: bool = False
    access_via: str = "guest"  # admin | registered | guest
    downloads: list[CourseDownload] = []
    created_at: str | None = None
    updated_at: str | None = None


class CourseLite(BaseModel):
    """Versión corta de un curso para incluidos/relacionados (2026-12-14)."""

    id: int
    slug: str
    title: str
    price_usd: str
    kind: str


class CourseDetailOut(CourseOut):
    # Potencia Academia (2026-12-14): qué incluye el producto y qué
    # otros cursos reales se relacionan, todo calculado del catálogo
    # real (sin datos inventados). El ahorro del Pack se calcula con
    # los precios reales en BD: suma de los 6 ebooks − precio del Pack;
    # null cuando no hay ahorro que mostrar (nunca un número falso).
    includes: list[CourseLite] = []
    related: list[CourseLite] = []
    separate_total_usd: str | None = None
    savings_usd: str | None = None


class CourseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = None
    price_usd: str | None = None
    kind: str | None = None
    buy_url: str | None = Field(default=None, max_length=512)
    delivery_note: str | None = None


class EnrollmentOut(BaseModel):
    id: int
    contact_id: int
    course_id: int
    contact_name: str
    contact_email: str
    course_title: str
    purchased: bool
    delivered: bool
    purchased_at: str | None = None
    delivered_at: str | None = None
    notes: str
    created_at: str | None = None
    updated_at: str | None = None


class EnrollmentCreate(BaseModel):
    contact_id: int
    course_id: int
    purchased: bool = True
    delivered: bool = False
    notes: str = ""


class EnrollmentUpdate(BaseModel):
    purchased: bool | None = None
    delivered: bool | None = None
    notes: str | None = None


# ---------------------------------------------------------------- helpers --

def _downloads_for(
    db: Session, c: Course, ebooks_by_slug: dict[str, Course] | None = None
) -> list[CourseDownload]:
    """PDFs downloadable from this catalog entry.

    Ebooks and the Academy map to their own single PDF. The Pack maps to
    the 6 ebook PDFs it contains (each downloaded via its own course id).
    `ebooks_by_slug` (optimización 2026-12-11): el listado precarga los
    6 ebooks con UNA consulta IN; sin él, el Pack hacía 6 consultas
    slug a slug en cada GET /courses.
    """
    if c.slug == PACK_SLUG:
        if ebooks_by_slug is None:
            ebooks_by_slug = {
                ec.slug: ec
                for ec in db.query(Course)
                .filter(Course.slug.in_(EBOOK_SLUGS))
                .all()
            }
        out: list[CourseDownload] = []
        for slug in EBOOK_SLUGS:
            ec = ebooks_by_slug.get(slug)
            if ec is not None and slug in PDF_FILES:
                out.append(
                    CourseDownload(
                        course_id=ec.id, title=ec.title, filename=PDF_FILES[slug]
                    )
                )
        return out
    filename = PDF_FILES.get(c.slug)
    if filename:
        return [CourseDownload(course_id=c.id, title=c.title, filename=filename)]
    return []


_SIN_PRECALCULO = object()


def _acceso_curso(user: Principal) -> tuple[bool, str]:
    """Acceso al contenido de un curso para este principal.

    Admin (2026-12-20): acceso completo siempre, sin compra ni
    activación — el bypass vive aquí para que cualquier gating por
    compra futuro lo herede sin tocar cada ruta. Cuenta registrada:
    acceso según la regla vigente de descarga (sesión registrada).
    Invitado: sin acceso al contenido (solo ve el catálogo).
    """
    if isinstance(user, User) and user.is_admin:
        return True, "admin"
    if isinstance(user, User):
        return True, "registered"
    return False, "guest"


def _course_out(
    db: Session,
    c: Course,
    include_students: bool = False,
    *,
    students_count=_SIN_PRECALCULO,
    downloads: list[CourseDownload] | None = None,
    acceso: tuple[bool, str] = (False, "guest"),
) -> CourseOut:
    # Optimización 2026-12-11: el listado pasa el conteo precalculado
    # con un GROUP BY para todo el catálogo; sin él, cada curso hacía
    # su propia consulta COUNT (N+1: 16 consultas para 9 cursos).
    if students_count is _SIN_PRECALCULO:
        count = (
            (
                db.query(CourseEnrollment)
                .filter(CourseEnrollment.course_id == c.id)
                .count()
            )
            if include_students
            else None
        )
    else:
        count = students_count
    return CourseOut(
        id=c.id,
        slug=c.slug,
        title=c.title,
        description=c.description or "",
        price_usd=str(c.price_usd),
        kind=c.kind,
        buy_url=c.buy_url or "",
        delivery_note=c.delivery_note or "",
        sort_order=c.sort_order,
        students_count=count,
        has_access=acceso[0],
        access_via=acceso[1],
        downloads=downloads if downloads is not None else _downloads_for(db, c),
        created_at=c.created_at.isoformat() if c.created_at else None,
        updated_at=c.updated_at.isoformat() if c.updated_at else None,
    )


def _enrollment_out(db: Session, e: CourseEnrollment) -> EnrollmentOut:
    contact = db.get(Contact, e.contact_id)
    course = db.get(Course, e.course_id)
    return EnrollmentOut(
        id=e.id,
        contact_id=e.contact_id,
        course_id=e.course_id,
        contact_name=contact.name if contact else "",
        contact_email=(contact.email or "") if contact else "",
        course_title=course.title if course else "",
        purchased=e.purchased,
        delivered=e.delivered,
        purchased_at=e.purchased_at.isoformat() if e.purchased_at else None,
        delivered_at=e.delivered_at.isoformat() if e.delivered_at else None,
        notes=e.notes or "",
        created_at=e.created_at.isoformat() if e.created_at else None,
        updated_at=e.updated_at.isoformat() if e.updated_at else None,
    )


def _parse_price(value: str) -> Decimal:
    try:
        price = Decimal(str(value).strip())
    except (InvalidOperation, ValueError):
        raise HTTPException(status_code=422, detail="price_usd must be a number") from None
    if price < 0:
        raise HTTPException(status_code=422, detail="price_usd cannot be negative")
    return price


def _check_kind(value: str) -> str:
    v = (value or "").strip().lower()
    if v not in KINDS:
        raise HTTPException(
            status_code=422, detail=f"kind must be one of: {', '.join(KINDS)}"
        )
    return v


# --------------------------------------------------------------- endpoints --

# Potencia Academia (2026-12-14): el catálogo deja de ser "todo o nada".
# Filtros y orden en servidor para que el catálogo escale sin traer
# todo al cliente: tipo (kind), texto (q sobre título/descripción/slug),
# solo gratis y orden por catálogo/precio/título. Valores inválidos ->
# 422 (mismo criterio que _check_kind en la edición).
SORTS = ("catalogo", "precio_asc", "precio_desc", "titulo")


def _lite(c: Course) -> CourseLite:
    return CourseLite(
        id=c.id, slug=c.slug, title=c.title, price_usd=str(c.price_usd), kind=c.kind
    )


@router.get("/courses", response_model=list[CourseOut])
def list_courses(
    # Fase 1 (2026-11-23): catálogo abierto a invitado (solo lectura;
    # alumnos y escrituras siguen cerrados).
    user: Principal = Depends(guest_read_guard),
    kind: str | None = Query(None),
    q: str | None = Query(None, max_length=120),
    free_only: bool = Query(False),
    sort: str = Query("catalogo"),
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    # Llamadas directas (tests de conteo de consultas) no resuelven los
    # defaults Query(...): se normalizan a sus valores por defecto.
    if not isinstance(sort, str):
        sort = "catalogo"
    if not isinstance(kind, (str, type(None))):
        kind = None
    if not isinstance(q, (str, type(None))):
        q = None
    if not isinstance(free_only, bool):
        free_only = False
    if sort not in SORTS:
        raise HTTPException(
            status_code=422, detail=f"sort must be one of: {', '.join(SORTS)}"
        )
    query = db.query(Course)
    if kind is not None:
        query = query.filter(Course.kind == _check_kind(kind))
    if free_only:
        query = query.filter(Course.price_usd == 0)
    if q and q.strip():
        term = f"%{q.strip().lower()}%"
        query = query.filter(
            func.lower(Course.title).like(term)
            | func.lower(Course.description).like(term)
            | func.lower(Course.slug).like(term)
        )
    if sort == "precio_asc":
        query = query.order_by(Course.price_usd.asc(), Course.id.asc())
    elif sort == "precio_desc":
        query = query.order_by(Course.price_usd.desc(), Course.id.asc())
    elif sort == "titulo":
        query = query.order_by(func.lower(Course.title).asc(), Course.id.asc())
    else:
        query = query.order_by(Course.sort_order.asc(), Course.id.asc())
    courses = query.offset(offset).limit(limit).all()
    # F4-5: students_count solo para admin (invitado/prueba -> null).
    es_admin = isinstance(user, User) and bool(user.is_admin)
    # Optimización 2026-12-11: conteos con UN GROUP BY y ebooks del
    # Pack con UNA consulta IN, en vez de N+1 (admin 16 -> 3 consultas
    # con 9 cursos; invitado 7 -> 2). Mismos datos, menos viajes a BD.
    counts: dict[int, int] = {}
    if es_admin and courses:
        counts = dict(
            db.query(CourseEnrollment.course_id, func.count(CourseEnrollment.id))
            .filter(CourseEnrollment.course_id.in_([c.id for c in courses]))
            .group_by(CourseEnrollment.course_id)
            .all()
        )
    ebooks_by_slug: dict[str, Course] | None = None
    if any(c.slug == PACK_SLUG for c in courses):
        ebooks_by_slug = {
            ec.slug: ec
            for ec in db.query(Course).filter(Course.slug.in_(EBOOK_SLUGS)).all()
        }
    # PDF solo con sesión (orden de Rubén, 2026-12-17): el invitado
    # ve el catálogo pero no los metadatos de descarga — el archivo
    # exige cuenta registrada (ver download_course_pdf), así que
    # ofrecerle el botón sería un callejón sin salida.
    es_invitado = isinstance(user, Guest)
    acceso = _acceso_curso(user)
    return [
        _course_out(
            db,
            c,
            include_students=es_admin,
            students_count=counts.get(c.id, 0) if es_admin else None,
            downloads=[] if es_invitado else _downloads_for(db, c, ebooks_by_slug),
            acceso=acceso,
        )
        for c in courses
    ]


@router.get("/courses/{course_id}", response_model=CourseDetailOut)
def course_detail(
    course_id: int,
    user: Principal = Depends(guest_read_guard),
    db: Session = Depends(get_db),
):
    """Detalle con potencia comercial real (2026-12-14).

    - includes: lo que el producto contiene según el catálogo real.
      El Pack incluye los 6 ebooks; la Academia incluye los 6 manuales
      (su PDF del curso completo ya va en `downloads`). Un ebook o la
      guía no incluyen otros cursos: lista vacía, sin inventar.
    - related: hasta 3 cursos reales, primero los del mismo tipo y
      luego el resto del catálogo, en orden de catálogo; nunca él mismo.
    - separate_total_usd / savings_usd (solo Pack): suma real de los
      precios de los 6 ebooks y la diferencia contra el precio del
      Pack, calculados de la BD en cada petición; null si no hay
      ahorro positivo que mostrar.
    students_count sigue la misma regla F4-5: solo admin.
    """
    course = db.get(Course, course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    es_admin = isinstance(user, User) and bool(user.is_admin)
    # PDF solo con sesión (2026-12-17): sin metadatos de descarga
    # para el invitado, igual que en el listado.
    base = _course_out(
        db,
        course,
        include_students=es_admin,
        downloads=[] if isinstance(user, Guest) else None,
        acceso=_acceso_curso(user),
    )

    ebooks = (
        db.query(Course)
        .filter(Course.slug.in_(EBOOK_SLUGS))
        .order_by(Course.sort_order.asc(), Course.id.asc())
        .all()
    )
    includes: list[CourseLite] = []
    separate_total: str | None = None
    savings: str | None = None
    if course.slug == PACK_SLUG:
        includes = [_lite(ec) for ec in ebooks]
        total = sum((Decimal(str(ec.price_usd)) for ec in ebooks), Decimal("0"))
        diff = total - Decimal(str(course.price_usd))
        if diff > 0:
            separate_total = str(total)
            savings = str(diff)
    elif course.kind == "academia":
        includes = [_lite(ec) for ec in ebooks]

    others = (
        db.query(Course)
        .filter(Course.id != course.id)
        .order_by(Course.sort_order.asc(), Course.id.asc())
        .all()
    )
    related = [_lite(c) for c in others if c.kind == course.kind][:3]
    if len(related) < 3:
        related += [_lite(c) for c in others if c.kind != course.kind][: 3 - len(related)]

    return CourseDetailOut(
        **base.model_dump(),
        includes=includes,
        related=related,
        separate_total_usd=separate_total,
        savings_usd=savings,
    )


@router.get("/courses/{course_id}/download")
def download_course_pdf(
    course_id: int,
    # PDF solo con sesión (orden de Rubén, 2026-12-17): TODOS los
    # PDF —también la guía gratuita— exigen cuenta registrada.
    # get_current_user resuelve un User real: sin token o con token
    # de invitado responde 401. Antes (Fase 1, 2026-11-23) el
    # invitado podía bajar la guía gratuita; esa puerta se cierra
    # para que el tráfico de Instagram/ManyChat se registre (y su
    # UTM quede guardado) antes de descargar.
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Serve the course's real PDF — solo con sesión registrada.

    Sin token la respuesta es 401 y como invitado 403, para
    cualquier PDF, gratuito o de pago. Límite conocido (decisión de producto
    PENDIENTE de Rubén): cualquier cuenta registrada puede descargar
    los PDF de pago; el gating por compra real (Hotmart/PayPal/
    Square) no existe hoy porque la entrega se verifica a mano con
    el comprobante. El flujo del Diplomado (pago Square + acceso
    activado con el recibo) no cambia: no tiene PDF único.
    """
    course = db.get(Course, course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    filename = PDF_FILES.get(course.slug)
    if not filename:
        raise HTTPException(
            status_code=404,
            detail="Este producto no tiene un PDF único; descarga los PDFs desde cada ebook.",
        )
    path = ensure_pdf_file(filename)
    if path is None:
        raise HTTPException(status_code=404, detail="PDF file not available")
    return FileResponse(
        path,
        media_type="application/pdf",
        filename=filename,
        # Contenido tras sesión: nunca cacheable por intermediarios.
        headers={"Cache-Control": "private, no-store"},
    )


@router.put("/courses/{course_id}", response_model=CourseOut)
def update_course(
    course_id: int,
    payload: CourseUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    course = db.get(Course, course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    if payload.title is not None:
        course.title = payload.title.strip()
    if payload.description is not None:
        course.description = payload.description
    if payload.price_usd is not None:
        course.price_usd = _parse_price(payload.price_usd)
    if payload.kind is not None:
        course.kind = _check_kind(payload.kind)
    if payload.buy_url is not None:
        course.buy_url = payload.buy_url.strip()
    if payload.delivery_note is not None:
        course.delivery_note = payload.delivery_note
    db.commit()
    db.refresh(course)
    # A4 (2026-11-26): el Asistente cachea el índice de biblioteca;
    # un curso editado invalida esa caché.
    from app.api.asistente import invalidar_cache_biblioteca

    invalidar_cache_biblioteca()
    return _course_out(db, course, include_students=True, acceso=_acceso_curso(admin))


@router.get("/courses/{course_id}/students", response_model=list[EnrollmentOut])
def list_students(
    course_id: int,
    # Corrida 2026-11-23, Agente 2: listado de alumnos solo-admin
    # (pregunta 6 del informe de seguridad). Antes cualquier usuario
    # autenticado lo leía y el test B6 exigía 200 para prueba.
    admin: User = Depends(require_admin),
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    course = db.get(Course, course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    rows = (
        db.query(CourseEnrollment)
        .filter(CourseEnrollment.course_id == course_id)
        .order_by(CourseEnrollment.id.desc())
        .offset(offset).limit(limit).all()
    )
    return [_enrollment_out(db, e) for e in rows]


@router.post(
    "/enrollments", response_model=EnrollmentOut, status_code=status.HTTP_201_CREATED
)
def create_enrollment(
    payload: EnrollmentCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    contact = db.get(Contact, payload.contact_id)
    if contact is None:
        raise HTTPException(status_code=404, detail="Contact not found")
    course = db.get(Course, payload.course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    existing = (
        db.query(CourseEnrollment)
        .filter(
            CourseEnrollment.contact_id == payload.contact_id,
            CourseEnrollment.course_id == payload.course_id,
        )
        .first()
    )
    if existing is not None:
        raise HTTPException(
            status_code=409,
            detail="Ese contacto ya está registrado en este curso.",
        )
    now = utcnow()
    enrollment = CourseEnrollment(
        contact_id=payload.contact_id,
        course_id=payload.course_id,
        purchased=payload.purchased,
        delivered=payload.delivered,
        purchased_at=now if payload.purchased else None,
        delivered_at=now if payload.delivered else None,
        notes=payload.notes,
    )
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    return _enrollment_out(db, enrollment)


@router.patch("/enrollments/{enrollment_id}", response_model=EnrollmentOut)
def update_enrollment(
    enrollment_id: int,
    payload: EnrollmentUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    enrollment = db.get(CourseEnrollment, enrollment_id)
    if enrollment is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    now = utcnow()
    if payload.purchased is not None and payload.purchased != enrollment.purchased:
        enrollment.purchased = payload.purchased
        enrollment.purchased_at = now if payload.purchased else None
    if payload.delivered is not None and payload.delivered != enrollment.delivered:
        enrollment.delivered = payload.delivered
        enrollment.delivered_at = now if payload.delivered else None
    if payload.notes is not None:
        enrollment.notes = payload.notes
    db.commit()
    db.refresh(enrollment)
    return _enrollment_out(db, enrollment)


@router.delete("/enrollments/{enrollment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_enrollment(
    enrollment_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    enrollment = db.get(CourseEnrollment, enrollment_id)
    if enrollment is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    db.delete(enrollment)
    db.commit()
    return None
