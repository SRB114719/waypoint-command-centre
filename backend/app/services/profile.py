from dataclasses import dataclass
from datetime import date
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.mission import Mission
from app.models.user_profile import UserProfile
from app.schemas.profile import ProfileUpdate
from app.services.missions import calculate_level, get_total_xp


@dataclass(frozen=True)
class ProfileSummary:
    user_id: str
    callsign: str
    role_title: str
    total_xp: int
    level: int
    current_streak: int
    longest_streak: int
    last_active_date: date | None
    preferences_json: dict[str, Any]
    completed_missions: int
    total_missions: int


def _get_or_create_profile(db: Session, user_id: str) -> UserProfile:
    profile = db.scalar(select(UserProfile).where(UserProfile.user_id == user_id))
    if profile is None:
        profile = UserProfile(
            user_id=user_id,
            callsign="Commander",
            role_title="Mission Control",
            current_streak=0,
            longest_streak=0,
            last_active_date=None,
            preferences_json={},
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def get_profile_summary(db: Session, user_id: str) -> ProfileSummary:
    total_xp = get_total_xp(db, user_id)
    profile = db.scalar(select(UserProfile).where(UserProfile.user_id == user_id))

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
        callsign=profile.callsign if profile is not None else "Commander",
        role_title=profile.role_title if profile is not None else "Mission Control",
        total_xp=total_xp,
        level=calculate_level(total_xp),
        current_streak=profile.current_streak if profile is not None else 0,
        longest_streak=profile.longest_streak if profile is not None else 0,
        last_active_date=profile.last_active_date if profile is not None else None,
        preferences_json=dict(profile.preferences_json) if profile is not None else {},
        completed_missions=completed_missions,
        total_missions=total_missions,
    )


def update_profile(
    db: Session,
    user_id: str,
    payload: ProfileUpdate,
) -> ProfileSummary:
    profile = _get_or_create_profile(db, user_id)

    for field_name in ("callsign", "role_title", "preferences_json"):
        if field_name in payload.model_fields_set:
            setattr(profile, field_name, getattr(payload, field_name))

    db.commit()
    return get_profile_summary(db, user_id)
