from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.schemas.note import NoteCreate, NoteRead, NoteUpdate
from app.services.notes import (
    NoteNotFoundError,
    NoteProjectNotFoundError,
    create_note,
    delete_note,
    list_notes,
    update_note,
)

router = APIRouter(prefix="/notes", tags=["notes"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[NoteRead])
def list_notes_endpoint(
    db: DbSession,
    project_id: int | None = None,
    q: Annotated[str | None, Query(max_length=200)] = None,
    tag: Annotated[str | None, Query(max_length=64)] = None,
) -> list[NoteRead]:
    notes = list_notes(
        db,
        user_id=settings.default_user_id,
        project_id=project_id,
        query=q,
        tag=tag,
    )
    return [NoteRead.model_validate(note) for note in notes]


@router.post("", response_model=NoteRead, status_code=status.HTTP_201_CREATED)
def create_note_endpoint(payload: NoteCreate, db: DbSession) -> NoteRead:
    try:
        note = create_note(db, user_id=settings.default_user_id, payload=payload)
    except NoteProjectNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return NoteRead.model_validate(note)


@router.patch("/{note_id}", response_model=NoteRead)
def update_note_endpoint(
    note_id: int,
    payload: NoteUpdate,
    db: DbSession,
) -> NoteRead:
    try:
        note = update_note(
            db,
            user_id=settings.default_user_id,
            note_id=note_id,
            payload=payload,
        )
    except (NoteNotFoundError, NoteProjectNotFoundError) as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return NoteRead.model_validate(note)


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note_endpoint(note_id: int, db: DbSession) -> Response:
    try:
        delete_note(db, user_id=settings.default_user_id, note_id=note_id)
    except NoteNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)
