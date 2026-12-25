from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.schemas.activity import ActivityEntryRead, ActivityKind
from app.services.activity import list_activity

router = APIRouter(prefix="/activity", tags=["activity"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[ActivityEntryRead])
def list_activity_endpoint(
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    kind: ActivityKind | None = None,
) -> list[ActivityEntryRead]:
    return list_activity(
        db,
        user_id=settings.default_user_id,
        limit=limit,
        kind=kind,
    )
