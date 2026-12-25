from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.note import Note
from app.models.project import Project
from app.schemas.note import NoteCreate, NoteUpdate


class NoteNotFoundError(Exception):
    pass


class NoteProjectNotFoundError(Exception):
    pass


def _ensure_project(db: Session, user_id: str, project_id: int) -> None:
    project = db.scalar(
        select(Project).where(
            Project.id == project_id,
            Project.user_id == user_id,
        )
    )
    if project is None:
        raise NoteProjectNotFoundError(f"Project {project_id} not found")


def list_notes(
    db: Session,
    user_id: str,
    project_id: int | None = None,
    query: str | None = None,
    tag: str | None = None,
) -> list[Note]:
    stmt = select(Note).where(Note.user_id == user_id)
    if project_id is not None:
        stmt = stmt.where(Note.project_id == project_id)
    if query is not None and query.strip():
        needle = f"%{query.strip().lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(Note.title).like(needle),
                func.lower(Note.body).like(needle),
            )
        )
    stmt = stmt.order_by(Note.updated_at.desc(), Note.id.desc())
    notes = list(db.scalars(stmt).all())

    if tag is not None and tag.strip():
        normalized = tag.strip().lower()
        notes = [n for n in notes if normalized in (n.tags_json or [])]
    return notes


def create_note(db: Session, user_id: str, payload: NoteCreate) -> Note:
    if payload.project_id is not None:
        _ensure_project(db, user_id, payload.project_id)

    note = Note(
        user_id=user_id,
        project_id=payload.project_id,
        title=payload.title,
        body=payload.body,
        tags_json=payload.tags_json,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


def update_note(
    db: Session,
    user_id: str,
    note_id: int,
    payload: NoteUpdate,
) -> Note:
    note = db.scalar(
        select(Note).where(
            Note.id == note_id,
            Note.user_id == user_id,
        )
    )
    if note is None:
        raise NoteNotFoundError(f"Note {note_id} not found")

    if "project_id" in payload.model_fields_set:
        if payload.project_id is not None:
            _ensure_project(db, user_id, payload.project_id)
        note.project_id = payload.project_id

    for field_name in ("title", "body", "tags_json"):
        if field_name in payload.model_fields_set:
            setattr(note, field_name, getattr(payload, field_name))

    db.commit()
    db.refresh(note)
    return note


def delete_note(db: Session, user_id: str, note_id: int) -> None:
    note = db.scalar(
        select(Note).where(
            Note.id == note_id,
            Note.user_id == user_id,
        )
    )
    if note is None:
        raise NoteNotFoundError(f"Note {note_id} not found")
    db.delete(note)
    db.commit()
