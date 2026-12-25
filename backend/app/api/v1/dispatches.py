from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.schemas.dispatch import DispatchCreate, DispatchRead, DispatchUpdate
from app.services.dispatches import (
    DispatchNotFoundError,
    DispatchProjectNotFoundError,
    create_dispatch,
    delete_dispatch,
    list_dispatches,
    update_dispatch,
)

router = APIRouter(prefix="/dispatches", tags=["dispatches"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[DispatchRead])
def list_dispatches_endpoint(
    db: DbSession,
    project_id: int | None = None,
    pinned: bool | None = None,
    channel: Annotated[str | None, Query(max_length=64)] = None,
) -> list[DispatchRead]:
    items = list_dispatches(
        db,
        user_id=settings.default_user_id,
        project_id=project_id,
        pinned=pinned,
        channel=channel,
    )
    return [DispatchRead.model_validate(item) for item in items]


@router.post("", response_model=DispatchRead, status_code=status.HTTP_201_CREATED)
def create_dispatch_endpoint(payload: DispatchCreate, db: DbSession) -> DispatchRead:
    try:
        item = create_dispatch(db, user_id=settings.default_user_id, payload=payload)
    except DispatchProjectNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return DispatchRead.model_validate(item)


@router.patch("/{dispatch_id}", response_model=DispatchRead)
def update_dispatch_endpoint(
    dispatch_id: int,
    payload: DispatchUpdate,
    db: DbSession,
) -> DispatchRead:
    try:
        item = update_dispatch(
            db,
            user_id=settings.default_user_id,
            dispatch_id=dispatch_id,
            payload=payload,
        )
    except (DispatchNotFoundError, DispatchProjectNotFoundError) as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return DispatchRead.model_validate(item)


@router.delete("/{dispatch_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_dispatch_endpoint(dispatch_id: int, db: DbSession) -> Response:
    try:
        delete_dispatch(db, user_id=settings.default_user_id, dispatch_id=dispatch_id)
    except DispatchNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)
