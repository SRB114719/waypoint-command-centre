from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.schemas.mission import MissionCompleteResponse, MissionCreate, MissionRead
from app.services.missions import (
    MissionNotFoundError,
    ProjectNotFoundError,
    complete_mission,
    create_mission,
    list_missions,
)

router = APIRouter(prefix="/missions", tags=["missions"])

DbSession = Annotated[Session, Depends(get_db)]


@router.post("", response_model=MissionRead, status_code=status.HTTP_201_CREATED)
def create_mission_endpoint(payload: MissionCreate, db: DbSession) -> MissionRead:
    try:
        mission = create_mission(db, user_id=settings.default_user_id, payload=payload)
    except ProjectNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return MissionRead.model_validate(mission)


@router.get("", response_model=list[MissionRead])
def list_missions_endpoint(
    db: DbSession,
    mission_status: Annotated[str | None, Query(alias="status")] = None,
    project_id: int | None = None,
) -> list[MissionRead]:
    missions = list_missions(
        db,
        user_id=settings.default_user_id,
        status=mission_status,
        project_id=project_id,
    )
    return [MissionRead.model_validate(m) for m in missions]


@router.post("/{mission_id}/complete", response_model=MissionCompleteResponse)
def complete_mission_endpoint(
    mission_id: int,
    db: DbSession,
) -> MissionCompleteResponse:
    try:
        result = complete_mission(
            db,
            user_id=settings.default_user_id,
            mission_id=mission_id,
        )
    except MissionNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    return MissionCompleteResponse(
        mission=MissionRead.model_validate(result.mission),
        already_awarded=result.already_awarded,
        xp_delta=result.xp_delta,
        total_xp=result.total_xp,
        level=result.level,
    )
