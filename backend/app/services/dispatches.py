from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.dispatch import Dispatch
from app.models.project import Project
from app.schemas.dispatch import DispatchCreate, DispatchUpdate


class DispatchNotFoundError(Exception):
    pass


class DispatchProjectNotFoundError(Exception):
    pass


def _ensure_project(db: Session, user_id: str, project_id: int) -> None:
    project = db.scalar(
        select(Project).where(
            Project.id == project_id,
            Project.user_id == user_id,
        )
    )
    if project is None:
        raise DispatchProjectNotFoundError(f"Project {project_id} not found")


def list_dispatches(
    db: Session,
    user_id: str,
    project_id: int | None = None,
    pinned: bool | None = None,
    channel: str | None = None,
) -> list[Dispatch]:
    stmt = select(Dispatch).where(Dispatch.user_id == user_id)
    if project_id is not None:
        stmt = stmt.where(Dispatch.project_id == project_id)
    if pinned is not None:
        stmt = stmt.where(Dispatch.pinned == pinned)
    if channel is not None and channel.strip():
        stmt = stmt.where(func.lower(Dispatch.channel) == channel.strip().lower())
    stmt = stmt.order_by(Dispatch.pinned.desc(), Dispatch.updated_at.desc(), Dispatch.id.desc())
    return list(db.scalars(stmt).all())


def create_dispatch(db: Session, user_id: str, payload: DispatchCreate) -> Dispatch:
    if payload.project_id is not None:
        _ensure_project(db, user_id, payload.project_id)

    dispatch = Dispatch(
        user_id=user_id,
        project_id=payload.project_id,
        title=payload.title,
        body=payload.body,
        channel=payload.channel,
        pinned=payload.pinned,
    )
    db.add(dispatch)
    db.commit()
    db.refresh(dispatch)
    return dispatch


def update_dispatch(
    db: Session,
    user_id: str,
    dispatch_id: int,
    payload: DispatchUpdate,
) -> Dispatch:
    dispatch = db.scalar(
        select(Dispatch).where(
            Dispatch.id == dispatch_id,
            Dispatch.user_id == user_id,
        )
    )
    if dispatch is None:
        raise DispatchNotFoundError(f"Dispatch {dispatch_id} not found")

    if "project_id" in payload.model_fields_set:
        if payload.project_id is not None:
            _ensure_project(db, user_id, payload.project_id)
        dispatch.project_id = payload.project_id

    for field_name in ("title", "body", "channel", "pinned"):
        if field_name in payload.model_fields_set:
            setattr(dispatch, field_name, getattr(payload, field_name))

    db.commit()
    db.refresh(dispatch)
    return dispatch


def delete_dispatch(db: Session, user_id: str, dispatch_id: int) -> None:
    dispatch = db.scalar(
        select(Dispatch).where(
            Dispatch.id == dispatch_id,
            Dispatch.user_id == user_id,
        )
    )
    if dispatch is None:
        raise DispatchNotFoundError(f"Dispatch {dispatch_id} not found")
    db.delete(dispatch)
    db.commit()
