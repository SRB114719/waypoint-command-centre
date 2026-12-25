from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.schemas.profile import ProfileRead, ProfileUpdate
from app.services.profile import ProfileSummary, get_profile_summary, update_profile

router = APIRouter(prefix="/profile", tags=["profile"])

DbSession = Annotated[Session, Depends(get_db)]


def _to_read(summary: ProfileSummary) -> ProfileRead:
    return ProfileRead(
        user_id=summary.user_id,
        callsign=summary.callsign,
        role_title=summary.role_title,
        total_xp=summary.total_xp,
        level=summary.level,
        current_streak=summary.current_streak,
        longest_streak=summary.longest_streak,
        last_active_date=summary.last_active_date,
        preferences_json=summary.preferences_json,
        completed_missions=summary.completed_missions,
        total_missions=summary.total_missions,
    )


@router.get("", response_model=ProfileRead)
def get_profile_endpoint(db: DbSession) -> ProfileRead:
    summary = get_profile_summary(db, user_id=settings.default_user_id)
    return _to_read(summary)


@router.patch("", response_model=ProfileRead)
def update_profile_endpoint(payload: ProfileUpdate, db: DbSession) -> ProfileRead:
    summary = update_profile(db, user_id=settings.default_user_id, payload=payload)
    return _to_read(summary)
