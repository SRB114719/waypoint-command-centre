from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.achievement import Achievement
from app.models.mission import Mission
from app.models.user_profile import UserProfile
from app.models.xp_transaction import XpTransaction
from app.schemas.achievement import AchievementRead

XP_PER_LEVEL = 100


@dataclass(frozen=True)
class AchievementDefinition:
    code: str
    title: str
    description: str
    category: str


ACHIEVEMENT_CATALOG: tuple[AchievementDefinition, ...] = (
    AchievementDefinition(
        code="first_mission",
        title="First Ignition",
        description="Complete your first mission.",
        category="missions",
    ),
    AchievementDefinition(
        code="mission_veteran_5",
        title="Orbit Stabilized",
        description="Complete 5 missions.",
        category="missions",
    ),
    AchievementDefinition(
        code="mission_commander_10",
        title="Flight Veteran",
        description="Complete 10 missions.",
        category="missions",
    ),
    AchievementDefinition(
        code="xp_century",
        title="Century Burn",
        description="Earn at least 100 total XP.",
        category="progression",
    ),
    AchievementDefinition(
        code="xp_vanguard",
        title="Vanguard Thrust",
        description="Earn at least 500 total XP.",
        category="progression",
    ),
    AchievementDefinition(
        code="level_3_navigator",
        title="Navigator Class",
        description="Reach Level 3 through authoritative XP awards.",
        category="progression",
    ),
    AchievementDefinition(
        code="streak_3",
        title="Three-Day Transit",
        description="Maintain a 3-day mission completion streak.",
        category="streaks",
    ),
    AchievementDefinition(
        code="streak_7",
        title="Full Orbit Cadence",
        description="Maintain a 7-day mission completion streak.",
        category="streaks",
    ),
    AchievementDefinition(
        code="planet_linked",
        title="Planetary Ops",
        description="Complete a mission linked to a project planet.",
        category="operations",
    ),
)


def update_user_streak(db: Session, user_id: str, active_date: date) -> UserProfile:
    profile = db.scalar(select(UserProfile).where(UserProfile.user_id == user_id))
    if profile is None:
        profile = UserProfile(
            user_id=user_id,
            callsign="Commander",
            role_title="Mission Control",
            current_streak=1,
            longest_streak=1,
            last_active_date=active_date,
            preferences_json={},
        )
        db.add(profile)
        db.flush()
        return profile

    last_date = profile.last_active_date
    if last_date is None:
        profile.current_streak = 1
        profile.last_active_date = active_date
    elif active_date == last_date:
        profile.current_streak = max(profile.current_streak, 1)
    elif active_date == last_date + timedelta(days=1):
        profile.current_streak = max(profile.current_streak, 0) + 1
        profile.last_active_date = active_date
    elif active_date > last_date + timedelta(days=1):
        profile.current_streak = 1
        profile.last_active_date = active_date

    profile.longest_streak = max(profile.longest_streak, profile.current_streak)
    db.flush()
    return profile


def evaluate_and_unlock_achievements(db: Session, user_id: str) -> list[str]:
    total_xp = int(
        db.scalar(
            select(func.coalesce(func.sum(XpTransaction.amount), 0)).where(
                XpTransaction.user_id == user_id
            )
        )
        or 0
    )
    level = max(total_xp, 0) // XP_PER_LEVEL + 1

    completed_missions = int(
        db.scalar(
            select(func.count(Mission.id)).where(
                Mission.user_id == user_id,
                Mission.status == "completed",
            )
        )
        or 0
    )
    linked_completed = int(
        db.scalar(
            select(func.count(Mission.id)).where(
                Mission.user_id == user_id,
                Mission.status == "completed",
                Mission.project_id.is_not(None),
            )
        )
        or 0
    )

    profile = db.scalar(select(UserProfile).where(UserProfile.user_id == user_id))
    best_streak = max(
        profile.current_streak if profile is not None else 0,
        profile.longest_streak if profile is not None else 0,
    )

    qualified: dict[str, bool] = {
        "first_mission": completed_missions >= 1,
        "mission_veteran_5": completed_missions >= 5,
        "mission_commander_10": completed_missions >= 10,
        "xp_century": total_xp >= 100,
        "xp_vanguard": total_xp >= 500,
        "level_3_navigator": level >= 3,
        "streak_3": best_streak >= 3,
        "streak_7": best_streak >= 7,
        "planet_linked": linked_completed >= 1,
    }

    existing_codes = set(
        db.scalars(select(Achievement.code).where(Achievement.user_id == user_id)).all()
    )

    newly_unlocked: list[str] = []
    for definition in ACHIEVEMENT_CATALOG:
        if not qualified.get(definition.code, False):
            continue
        if definition.code in existing_codes:
            continue
        try:
            with db.begin_nested():
                db.add(
                    Achievement(
                        user_id=user_id,
                        code=definition.code,
                        title=definition.title,
                    )
                )
                db.flush()
            newly_unlocked.append(definition.code)
        except IntegrityError:
            # Savepoint rolls back cleanly when unlocked concurrently.
            continue

    return newly_unlocked


def list_achievements(db: Session, user_id: str) -> list[AchievementRead]:
    unlocked_rows = db.scalars(
        select(Achievement).where(Achievement.user_id == user_id)
    ).all()
    unlocked_by_code = {row.code: row for row in unlocked_rows}

    result: list[AchievementRead] = []
    for definition in ACHIEVEMENT_CATALOG:
        row = unlocked_by_code.get(definition.code)
        result.append(
            AchievementRead(
                code=definition.code,
                title=definition.title,
                description=definition.description,
                category=definition.category,
                unlocked=row is not None,
                unlocked_at=row.unlocked_at if row is not None else None,
            )
        )
    return result
