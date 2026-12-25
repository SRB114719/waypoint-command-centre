from dataclasses import dataclass

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.mission import Mission
from app.models.user_profile import UserProfile
from app.services.missions import calculate_level, get_total_xp


@dataclass(frozen=True)
class ProfileSummary:
    user_id: str
    total_xp: int
    level: int
    current_streak: int
    completed_missions: int
    total_missions: int


def get_profile_summary(db: Session, user_id: str) -> ProfileSummary:
    total_xp = get_total_xp(db, user_id)
    profile = db.scalar(select(UserProfile).where(UserProfile.user_id == user_id))
    current_streak = profile.current_streak if profile is not None else 0

    total_missions = int(
        db.scalar(select(func.count(Mission.id)).where(Mission.user_id == user_id)) or 0
    )
    completed_missions = int(
        db.scalar(
            select(func.count(Mission.id)).where(
                Mission.user_id == user_id,
                Mission.status == "completed",
            )
        )
        or 0
    )

    return ProfileSummary(
        user_id=user_id,
        total_xp=total_xp,
        level=calculate_level(total_xp),
        current_streak=current_streak,
        completed_missions=completed_missions,
        total_missions=total_missions,
    )
