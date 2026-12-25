from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.schemas.profile import ProfileRead
from app.services.profile import get_profile_summary

router = APIRouter(prefix="/profile", tags=["profile"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=ProfileRead)
def get_profile_endpoint(db: DbSession) -> ProfileRead:
    summary = get_profile_summary(db, user_id=settings.default_user_id)
    return ProfileRead(
        user_id=summary.user_id,
        total_xp=summary.total_xp,
        level=summary.level,
        current_streak=summary.current_streak,
        completed_missions=summary.completed_missions,
        total_missions=summary.total_missions,
    )
