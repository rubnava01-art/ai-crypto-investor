"""Tienda — storefront (2026-12-03).

Public storefront for Rubén's REAL offers only: the 6 Hotmart ebooks,
the Pack Creador Completo, the $400 Academia and his 3 services. No
invented products, prices, testimonials, sales counts or reviews.

Permissions:
- public list/detail: NO auth (like /api/contacto POST) — the
  storefront is meant to be read by anyone. Only status=activo rows
  are ever returned here.
- admin list/create/update/delete: require_admin -> 403 for prueba,
  mirroring inventario/academy.

The model is a NEW StoreProduct (see app/models/tables.py): InventoryItem
was NOT reused — it lacks category, type, images, status/draft, slug,
SEO fields, external URL and servicio link, and it is tied to stock
movements + the "Hoy" low-stock index; mixing storefront publishing
with internal stock control would pollute both.
"""
import re
import threading
import time
import unicodedata

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from decimal import Decimal

from app.api.academy import DIPLOMADO_PRICE_USD, DIPLOMADO_SLUG, DIPLOMADO_SQUARE_URL
from app.core.security import require_admin
from app.database import get_db
from app.models.tables import StoreProduct, User

router = APIRouter(prefix="/api/tienda", tags=["tienda"])

TYPES = ("producto", "servicio")
STATUSES = ("activo", "borrador")
SERVICIOS = ("camisetas", "publicitario", "marketing")
SLUG_RE = re.compile(r"^[a-z0-9-]+$")
URL_RE = re.compile(r"^https?://\S+$")
MAX_IMAGES = 10


def slugify(text: str) -> str:
    """ASCII slug from a name: 'Manual de IA' -> 'manual-de-ia'."""
    normalized = unicodedata.normalize("NFKD", text or "")
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")
    return slug or "producto"


def _unique_slug(db: Session, base: str, exclude_id: int | None = None) -> str:
    """First free slug: base, base-2, base-3, ..."""
    candidate = base
    suffix = 2
    while True:
        query = db.query(StoreProduct).filter(StoreProduct.slug == candidate)
        if exclude_id is not None:
            query = query.filter(StoreProduct.id != exclude_id)
        if query.first() is None:
            return candidate
        candidate = f"{base}-{suffix}"
        suffix += 1


def _check_slug_unique(db: Session, slug: str, exclude_id: int | None = None) -> None:
    query = db.query(StoreProduct).filter(StoreProduct.slug == slug)
    if exclude_id is not None:
        query = query.filter(StoreProduct.id != exclude_id)
    if query.first() is not None:
        raise HTTPException(status_code=409, detail="Slug already exists")


def _validate_slug_format(slug: str) -> str:
    slug = (slug or "").strip().lower()
    if not slug or not SLUG_RE.match(slug):
        raise HTTPException(
            status_code=422,
            detail="El slug solo puede contener letras minúsculas, números y guiones.",
        )
    return slug


def _validate_non_negative(value: int | None, label: str) -> None:
    if value is not None and value < 0:
        raise HTTPException(status_code=422, detail=f"{label} no puede ser negativo.")


def _validate_images(images: list | None) -> list:
    if images is None:
        return []
    if not isinstance(images, list):
        raise HTTPException(status_code=422, detail="images debe ser una lista de URLs.")
    if len(images) > MAX_IMAGES:
        raise HTTPException(
            status_code=422, detail=f"images admite como máximo {MAX_IMAGES} URLs."
        )
    for url in images:
        if not isinstance(url, str) or not URL_RE.match(url.strip()):
            raise HTTPException(
                status_code=422, detail="Cada imagen debe ser una URL http(s) válida."
            )
    return [u.strip() for u in images]


def _validate_enum(value: str, allowed: tuple[str, ...], label: str) -> str:
    v = (value or "").strip().lower()
    if v not in allowed:
        raise HTTPException(
            status_code=422, detail=f"{label} debe ser uno de: {', '.join(allowed)}."
        )
    return v


def _validate_servicio(value: str | None) -> str | None:
    if value is None:
        return None
    v = value.strip().lower()
    if v == "":
        return None
    if v not in SERVICIOS:
        raise HTTPException(
            status_code=422, detail="servicio debe ser uno de: " + ", ".join(SERVICIOS) + "."
        )
    return v


# ------------------------------------------------------------------ seed ---

# Real offers only (verified 2026-12-03; Hotmart/Square URLs returned
# HTTP 200). Descriptions are the platform's own verified copy
# (academy.py catalog / frontend Servicios band) — nothing invented.
# Academia: Square link ONLY. The PayPal link
# https://py.pl/DmZD4WMDLU2VkraMHHo4kg returned 403 to automated
# checks on Dec 2 and Dec 3 (bot-blocking; the $400 price was verified
# in October) so it is NOT used here.
# (slug, name, description, type, price_cents, category, external_url, servicio)
SEED_PRODUCTS: list[tuple[str, str, str, str, int | None, str, str | None, str | None]] = [
    (
        "manual-ia-para-emprendedores",
        "Manual de IA para Emprendedores",
        "Manual práctico de inteligencia artificial aplicada a emprender, por Rubén. Guía digital en PDF.",
        "producto", 1999, "Guías digitales",
        "https://go.hotmart.com/B107872670I", None,
    ),
    (
        "manual-de-claude",
        "Manual de Muse",
        "Guía práctica para trabajar con Muse en el día a día, por Rubén. Guía digital en PDF.",
        "producto", 1999, "Guías digitales",
        "https://go.hotmart.com/H107872686Y", None,
    ),
    (
        "manual-de-marketing-2027",
        "Manual de Marketing 2027",
        "Manual de marketing con la mirada puesta en 2027, por Rubén. Guía digital en PDF.",
        "producto", 1999, "Guías digitales",
        "https://go.hotmart.com/B107872713S", None,
    ),
    (
        "whatsapp-vende",
        "WhatsApp Vende",
        "Manual para vender por WhatsApp, paso a paso, por Rubén. Guía digital en PDF.",
        "producto", 1999, "Guías digitales",
        "https://go.hotmart.com/R107890527U", None,
    ),
    (
        "sistema-de-contenido-con-ia",
        "Sistema de Contenido con IA",
        "Sistema para crear contenido con ayuda de la inteligencia artificial, por Rubén. Guía digital en PDF.",
        "producto", 1999, "Guías digitales",
        "https://go.hotmart.com/H107890643K", None,
    ),
    (
        "marca-personal-rentable",
        "Marca Personal Rentable",
        "Manual para construir una marca personal rentable, por Rubén. Guía digital en PDF.",
        "producto", 1999, "Guías digitales",
        "https://go.hotmart.com/W107890679J", None,
    ),
    (
        "pack-creador-completo",
        "Pack Creador Completo",
        "Los 6 manuales de Rubén en un solo pack (PDF).",
        "producto", 5999, "Guías digitales",
        "https://go.hotmart.com/D107932748G", None,
    ),
    (
        "academia-de-negocios",
        "Academia de Negocios",
        "La academia completa de habilidades de negocio de Rubén: los 6 manuales en PDF más el PDF del curso completo.",
        "producto", 40000, "Academia",
        "https://square.link/u/ewarbJoj", None,
    ),
    # Diplomado de IA (2026-12-14): producto de la Academia; el precio
    # deriva de DIPLOMADO_PRICE_USD (academy.py, un solo lugar). Pago
    # en el checkout de Square (DIPLOMADO_SQUARE_URL, link de Rubén
    # 2026-12-16) como external_url; tras el pago el equipo activa el
    # acceso con el recibo del comprador.
    (
        "diplomado-inteligencia-artificial",
        "Diplomado de Inteligencia Artificial",
        "Formación práctica en IA: 6 módulos, 24 lecciones con videos y certificado de finalización de Grow Business Platform (no es un título acreditado). Pago seguro con Square; tras tu pago activamos tu acceso (conserva tu recibo). El temario y las lecciones viven en Estudiar > Diplomado IA.",
        "producto", int(Decimal(DIPLOMADO_PRICE_USD) * 100), "Academia",
        DIPLOMADO_SQUARE_URL, None,
    ),
    (
        "servicio-camisetas",
        "Camisetas",
        "Diseño de camisetas para tu negocio o evento: cuéntanos la idea y te preparamos una propuesta con mockup antes de imprimir.",
        "servicio", None, "Servicios",
        None, "camisetas",
    ),
    (
        "servicio-publicitario",
        "Material publicitario",
        "Material publicitario para dar a conocer tu negocio: dinos qué necesitas y te preparamos una propuesta.",
        "servicio", None, "Servicios",
        None, "publicitario",
    ),
    (
        "servicio-marketing",
        "Marketing digital",
        "Marketing digital para tu negocio: cuéntanos qué quieres lograr y te preparamos una propuesta.",
        "servicio", None, "Servicios",
        None, "marketing",
    ),
]


# Portadas de marca (2026-12-17): el frontend sirve una portada por
# slug (Diplomado: arte Canva en WebP; resto: SVG propio en
# /productos/<slug>.svg). La semilla fija main_image con la URL
# absoluta del sitio público para que el escaparate y la ficha la
# muestren sin edición manual; el validador de imágenes exige
# http(s), de ahí la URL completa.
COVER_BASE_URL = "https://crypto-investor-web.onrender.com"


def cover_url_for(slug: str) -> str:
    if slug == DIPLOMADO_SLUG:
        return f"{COVER_BASE_URL}/diplomado-cover.webp"
    return f"{COVER_BASE_URL}/productos/{slug}.svg"


def seed_store_products(db: Session) -> int:
    """Insert any seed product that is missing (idempotent by slug).

    Mechanism: startup seed function, following the repo precedent for
    real-offer catalog data — seed_academy_catalog (academy.py) and
    seed_trend_notes (crear.py) are both called from main.seed_demo_data
    on every startup, never an Alembic data migration (data migrations
    bake content into schema history and cannot re-run cleanly). The
    caller commits. Returns how many rows were added.
    """
    existing = {row[0] for row in db.query(StoreProduct.slug).all()}
    added = 0
    for slug, name, desc, ptype, price, category, url, servicio in SEED_PRODUCTS:
        if slug in existing:
            # Diplomado (2026-12-16): sincroniza el checkout de Square
            # y la descripción en la fila ya existente en producción
            # (nació sin external_url, era de solicitud de orden). El
            # precio no se toca: sigue derivando de la semilla al
            # insertar y del admin después.
            if slug == DIPLOMADO_SLUG:
                row = db.query(StoreProduct).filter(StoreProduct.slug == slug).one()
                if row.external_url != url or row.description != desc:
                    row.external_url = url
                    row.description = desc
                    added += 1
            # Portada (2026-12-17): las filas nacidas sin imagen
            # reciben su portada de marca; una imagen puesta por el
            # admin nunca se sobrescribe.
            row = db.query(StoreProduct).filter(StoreProduct.slug == slug).one()
            if not row.main_image:
                row.main_image = cover_url_for(slug)
                if not row.images:
                    row.images = [row.main_image]
                added += 1
            continue
        db.add(
            StoreProduct(
                slug=slug,
                name=name,
                description=desc,
                type=ptype,
                price_cents=price,
                currency="USD",
                sku="",
                stock=None,  # digital / servicio: sin control de stock
                available=True,
                category=category,
                images=[cover_url_for(slug)],
                main_image=cover_url_for(slug),
                status="activo",
                seo_title=name,
                seo_description=desc,
                external_url=url,
                servicio=servicio,
            )
        )
        added += 1
    if added:
        db.commit()
        clear_public_catalog_cache()
    return added


# --------------------------------------------------------------- schemas ---

class StoreProductOut(BaseModel):
    id: int
    slug: str
    name: str
    description: str
    type: str
    price_cents: int | None = None
    currency: str
    sku: str
    stock: int | None = None
    available: bool
    category: str
    images: list[str] = []
    main_image: str | None = None
    status: str
    seo_title: str
    seo_description: str
    external_url: str | None = None
    servicio: str | None = None
    created_at: str | None = None
    updated_at: str | None = None


class StoreProductCreate(BaseModel):
    slug: str | None = Field(default=None, max_length=100)
    name: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    type: str = "producto"
    price_cents: int | None = None
    currency: str = Field(default="USD", max_length=3)
    sku: str = Field(default="", max_length=64)
    stock: int | None = None
    available: bool = True
    category: str = Field(default="", max_length=100)
    images: list[str] = Field(default_factory=list)
    main_image: str | None = Field(default=None, max_length=500)
    status: str = "activo"
    seo_title: str = Field(default="", max_length=200)
    seo_description: str = Field(default="", max_length=300)
    external_url: str | None = Field(default=None, max_length=512)
    servicio: str | None = Field(default=None, max_length=32)

    @field_validator("images")
    @classmethod
    def _images_are_urls(cls, v: list) -> list:
        if len(v) > MAX_IMAGES:
            raise ValueError(f"images admite como máximo {MAX_IMAGES} URLs.")
        for url in v:
            if not isinstance(url, str) or not URL_RE.match(url.strip()):
                raise ValueError("Cada imagen debe ser una URL http(s) válida.")
        return [u.strip() for u in v]

    @field_validator("external_url", "main_image")
    @classmethod
    def _optional_url(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        if not URL_RE.match(v.strip()):
            raise ValueError("Debe ser una URL http(s) válida.")
        return v.strip()


class StoreProductUpdate(BaseModel):
    slug: str | None = Field(default=None, max_length=100)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    type: str | None = None
    price_cents: int | None = None
    currency: str | None = Field(default=None, max_length=3)
    sku: str | None = Field(default=None, max_length=64)
    stock: int | None = None
    available: bool | None = None
    category: str | None = Field(default=None, max_length=100)
    images: list[str] | None = None
    main_image: str | None = Field(default=None, max_length=500)
    status: str | None = None
    seo_title: str | None = Field(default=None, max_length=200)
    seo_description: str | None = Field(default=None, max_length=300)
    external_url: str | None = Field(default=None, max_length=512)
    servicio: str | None = Field(default=None, max_length=32)

    @field_validator("images")
    @classmethod
    def _images_are_urls(cls, v: list | None) -> list | None:
        if v is None:
            return None
        if len(v) > MAX_IMAGES:
            raise ValueError(f"images admite como máximo {MAX_IMAGES} URLs.")
        for url in v:
            if not isinstance(url, str) or not URL_RE.match(url.strip()):
                raise ValueError("Cada imagen debe ser una URL http(s) válida.")
        return [u.strip() for u in v]

    @field_validator("external_url", "main_image")
    @classmethod
    def _optional_url(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        if not URL_RE.match(v.strip()):
            raise ValueError("Debe ser una URL http(s) válida.")
        return v.strip()


def _out(p: StoreProduct) -> StoreProductOut:
    return StoreProductOut(
        id=p.id,
        slug=p.slug,
        name=p.name,
        description=p.description or "",
        type=p.type,
        price_cents=p.price_cents,
        currency=p.currency or "USD",
        sku=p.sku or "",
        stock=p.stock,
        available=bool(p.available),
        category=p.category or "",
        images=list(p.images or []),
        main_image=p.main_image,
        status=p.status,
        seo_title=p.seo_title or "",
        seo_description=p.seo_description or "",
        external_url=p.external_url,
        servicio=p.servicio,
        created_at=p.created_at.isoformat() if p.created_at else None,
        updated_at=p.updated_at.isoformat() if p.updated_at else None,
    )


# Caché pública en proceso (2026-12-17): la Tienda es de solo lectura
# para visitantes y sus respuestas ya llevan Cache-Control público de
# 60 s. Este memo evita repetir la consulta y la serialización en cada
# visita directa a la API durante ese mismo minuto. Solo guarda filas
# `activo` ya convertidas a StoreProductOut; cualquier alta, edición,
# borrado o cambio de semilla lo vacía al instante, así un borrador
# nunca se filtra ni un cambio del admin espera al TTL.
_PUBLIC_CACHE_TTL_S = 60.0
_public_list_cache: dict[tuple[str | None, str | None], tuple[float, tuple[StoreProductOut, ...]]] = {}
_public_detail_cache: dict[str, tuple[float, StoreProductOut]] = {}
_public_cache_lock = threading.Lock()


def clear_public_catalog_cache() -> None:
    """Vacía el memo público de Tienda tras cualquier mutación."""
    with _public_cache_lock:
        _public_list_cache.clear()
        _public_detail_cache.clear()


def _public_list_key(category: str | None, q: str | None) -> tuple[str | None, str | None]:
    return (
        category.strip() if category else None,
        q.strip().lower() if q else None,
    )


def _get_cached_public_list(
    key: tuple[str | None, str | None],
) -> list[StoreProductOut] | None:
    now = time.monotonic()
    with _public_cache_lock:
        cached = _public_list_cache.get(key)
        if cached is None:
            return None
        expires_at, rows = cached
        if now >= expires_at:
            del _public_list_cache[key]
            return None
        return [row.model_copy(deep=True) for row in rows]


def _set_cached_public_list(
    key: tuple[str | None, str | None], rows: list[StoreProductOut]
) -> None:
    with _public_cache_lock:
        _public_list_cache[key] = (
            time.monotonic() + _PUBLIC_CACHE_TTL_S,
            tuple(row.model_copy(deep=True) for row in rows),
        )


def _get_cached_public_detail(slug: str) -> StoreProductOut | None:
    now = time.monotonic()
    with _public_cache_lock:
        cached = _public_detail_cache.get(slug)
        if cached is None:
            return None
        expires_at, row = cached
        if now >= expires_at:
            del _public_detail_cache[slug]
            return None
        return row.model_copy(deep=True)


def _set_cached_public_detail(slug: str, row: StoreProductOut) -> None:
    with _public_cache_lock:
        _public_detail_cache[slug] = (
            time.monotonic() + _PUBLIC_CACHE_TTL_S,
            row.model_copy(deep=True),
        )


def _apply_payload(
    db: Session,
    row: StoreProduct,
    payload: StoreProductCreate | StoreProductUpdate,
    *,
    is_create: bool,
) -> StoreProduct:
    """Shared field validation/assignment for create + update."""
    if payload.name is not None:
        name = payload.name.strip()
        if not name:
            raise HTTPException(status_code=422, detail="El nombre no puede estar vacío.")
        row.name = name
    if getattr(payload, "slug", None) is not None:
        slug = _validate_slug_format(payload.slug)
        _check_slug_unique(db, slug, exclude_id=None if is_create else row.id)
        row.slug = slug
    if payload.description is not None:
        row.description = payload.description
    if payload.type is not None:
        row.type = _validate_enum(payload.type, TYPES, "type")
    if "price_cents" in payload.model_fields_set:
        _validate_non_negative(payload.price_cents, "price_cents")
        row.price_cents = payload.price_cents
    if payload.currency is not None:
        row.currency = payload.currency.strip().upper() or "USD"
    if payload.sku is not None:
        row.sku = payload.sku.strip()
    if "stock" in payload.model_fields_set:
        _validate_non_negative(payload.stock, "stock")
        row.stock = payload.stock
    if payload.available is not None:
        row.available = bool(payload.available)
    if payload.category is not None:
        row.category = payload.category.strip()
    if payload.images is not None:
        row.images = _validate_images(payload.images)
    if "main_image" in payload.model_fields_set:
        row.main_image = payload.main_image
    if payload.status is not None:
        row.status = _validate_enum(payload.status, STATUSES, "status")
    if payload.seo_title is not None:
        row.seo_title = payload.seo_title
    if payload.seo_description is not None:
        row.seo_description = payload.seo_description
    if "external_url" in payload.model_fields_set:
        row.external_url = payload.external_url
    if "servicio" in payload.model_fields_set:
        row.servicio = _validate_servicio(payload.servicio)
    return row


# ------------------------------------------------------- public endpoints --

@router.get("/products", response_model=list[StoreProductOut])
def list_products(
    category: str | None = Query(default=None, max_length=100),
    q: str | None = Query(default=None, max_length=200),
    db: Session = Depends(get_db),
):
    """Public storefront list: status=activo only, no auth."""
    cache_key = _public_list_key(category, q)
    cached = _get_cached_public_list(cache_key)
    if cached is not None:
        return cached
    query = db.query(StoreProduct).filter(StoreProduct.status == "activo")
    if category:
        query = query.filter(StoreProduct.category == category.strip())
    if q:
        term = f"%{q.strip().lower()}%"
        query = query.filter(
            (StoreProduct.name.ilike(term))
            | (StoreProduct.description.ilike(term))
            | (StoreProduct.sku.ilike(term))
        )
    rows = query.order_by(StoreProduct.name.asc(), StoreProduct.id.asc()).all()
    result = [_out(r) for r in rows]
    _set_cached_public_list(cache_key, result)
    return result


@router.get("/products/{slug}", response_model=StoreProductOut)
def get_product(slug: str, db: Session = Depends(get_db)):
    """One activo item, public; 404 if missing or borrador."""
    cached = _get_cached_public_detail(slug)
    if cached is not None:
        return cached
    row = (
        db.query(StoreProduct)
        .filter(StoreProduct.slug == slug, StoreProduct.status == "activo")
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Product not found")
    result = _out(row)
    _set_cached_public_detail(slug, result)
    return result


# -------------------------------------------------------- admin endpoints --

@router.get("/admin/products", response_model=list[StoreProductOut])
def admin_list_products(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin list, including borradores."""
    rows = (
        db.query(StoreProduct)
        .order_by(StoreProduct.name.asc(), StoreProduct.id.asc())
        .all()
    )
    return [_out(r) for r in rows]


@router.post(
    "/admin/products", response_model=StoreProductOut, status_code=status.HTTP_201_CREATED
)
def admin_create_product(
    payload: StoreProductCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    row = StoreProduct()
    # Slug: explicit (validated + 409 on duplicate) or auto-generated
    # from the name with a numeric suffix on collision.
    if payload.slug is not None:
        slug = _validate_slug_format(payload.slug)
        _check_slug_unique(db, slug)
        row.slug = slug
    else:
        row.slug = _unique_slug(db, slugify(payload.name))
    _apply_payload(db, row, payload, is_create=True)
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Slug already exists") from None
    db.refresh(row)
    clear_public_catalog_cache()
    return _out(row)


@router.put("/admin/products/{product_id}", response_model=StoreProductOut)
def admin_update_product(
    product_id: int,
    payload: StoreProductUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    row = db.get(StoreProduct, product_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Product not found")
    _apply_payload(db, row, payload, is_create=False)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Slug already exists") from None
    db.refresh(row)
    clear_public_catalog_cache()
    return _out(row)


@router.delete("/admin/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_product(
    product_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    # Hard delete, like every other module (inventario, academy,
    # ajustador...): the codebase has no soft-delete pattern.
    row = db.get(StoreProduct, product_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(row)
    db.commit()
    clear_public_catalog_cache()
    return None
