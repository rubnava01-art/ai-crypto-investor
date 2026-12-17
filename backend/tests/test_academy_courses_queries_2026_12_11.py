"""Optimización 2026-12-11: GET /api/academy/courses sin N+1.

Antes: 1 COUNT por curso (admin) + 6 consultas slug a slug para los
descargables del Pack = 16 consultas con 9 cursos (7 como invitado).
Ahora: cursos + GROUP BY de conteos (admin) + IN de ebooks = 3
consultas admin, 2 invitado, con la misma salida (students_count solo
admin, Pack con sus 6 descargas).
"""
import os
import tempfile

from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.api.academy import CATALOG, list_courses
from app.core.security import Guest
from app.models.tables import Base, Contact, Course, CourseEnrollment, User


def _seeded_session():
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(
        f"sqlite:///{path}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(bind=engine)
    session = sessionmaker(bind=engine, autoflush=False, autocommit=False)()
    for i, entry in enumerate(CATALOG):
        session.add(
            Course(
                slug=entry[0],
                title=entry[1],
                description="",
                price_usd=19.99,
                kind=entry[4],
                buy_url="",
                delivery_note="",
                sort_order=i,
            )
        )
    session.commit()
    contacts = [
        Contact(name=f"Alumno{i}", email=f"alumno{i}@example.com")
        for i in range(3)
    ]
    session.add_all(contacts)
    session.commit()
    for course in session.query(Course).all():
        for contact in contacts:
            session.add(
                CourseEnrollment(course_id=course.id, contact_id=contact.id)
            )
    session.commit()
    return engine, session


def _count_queries(engine, fn):
    counter = {"n": 0}

    @event.listens_for(engine, "before_cursor_execute")
    def _count(conn, cursor, statement, parameters, context, executemany):
        counter["n"] += 1

    try:
        out = fn()
    finally:
        event.remove(engine, "before_cursor_execute", _count)
    return counter["n"], out


def test_list_courses_admin_consultas_acotadas():
    engine, db = _seeded_session()
    admin = User(username="admin", password_hash="x", is_admin=True)
    n, out = _count_queries(
        engine, lambda: list_courses(user=admin, limit=100, offset=0, db=db)
    )
    assert len(out) == len(CATALOG)
    assert n <= 3, f"admin: {n} consultas (antes 16 con 9 cursos)"
    assert all(o.students_count == 3 for o in out)
    pack = [o for o in out if o.slug == "pack-creador-completo"][0]
    assert len(pack.downloads) == 6


def test_list_courses_invitado_consultas_acotadas_y_sin_conteo():
    engine, db = _seeded_session()
    guest = Guest(guest_id="test")
    n, out = _count_queries(
        engine, lambda: list_courses(user=guest, limit=100, offset=0, db=db)
    )
    assert len(out) == len(CATALOG)
    assert n <= 2, f"invitado: {n} consultas (antes 7 con 9 cursos)"
    # F4-5 intacto: el invitado nunca ve students_count.
    assert all(o.students_count is None for o in out)
    # PDF solo con sesión (2026-12-17): el invitado tampoco ve los
    # metadatos de descarga; el admin (test de arriba) sí ve los 6.
    pack = [o for o in out if o.slug == "pack-creador-completo"][0]
    assert pack.downloads == []
