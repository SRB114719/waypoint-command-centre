import time
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session

from app.models.mission import Mission
from app.models.project import Project
from app.models.xp_transaction import XpTransaction
from app.schemas.mission import MissionCreate, MissionUpdate
from app.services.achievements import evaluate_and_unlock_achievements, update_user_streak

MISSION_COMPLETED_REASON = "mission_completed"
XP_PER_LEVEL = 100
_MAX_LOCK_RETRIES = 6


class MissionNotFoundError(Exception):
    pass


class ProjectNotFoundError(Exception):
    pass


@dataclass(frozen=True)
class MissionCompletionResult:
    mission: Mission
    already_awarded: bool
    xp_delta: int
    total_xp: int
    level: int
    newly_unlocked_achievements: list[str]


def calculate_level(total_xp: int) -> int:
    return max(total_xp, 0) // XP_PER_LEVEL + 1


def get_total_xp(db: Session, user_id: str) -> int:
    stmt = select(func.coalesce(func.sum(XpTransaction.amount), 0)).where(
        XpTransaction.user_id == user_id
    )
    return int(db.scalar(stmt) or 0)


def create_mission(db: Session, user_id: str, payload: MissionCreate) -> Mission:
    if payload.project_id is not None:
        project = db.scalar(
            select(Project).where(
                Project.id == payload.project_id,
                Project.user_id == user_id,
            )
        )
        if project is None:
            raise ProjectNotFoundError(f"Project {payload.project_id} not found")

    mission = Mission(
        user_id=user_id,
        project_id=payload.project_id,
        title=payload.title,
        category=payload.category,
        priority=payload.priority,
        xp_reward=payload.xp_reward,
        status="pending",
        completed_at=None,
    )
    db.add(mission)
    db.commit()
    db.refresh(mission)
    return mission


def list_missions(
    db: Session,
    user_id: str,
    status: str | None = None,
    project_id: int | None = None,
) -> list[Mission]:
    stmt = select(Mission).where(Mission.user_id == user_id)
    if status is not None:
        stmt = stmt.where(Mission.status == status)
    if project_id is not None:
        stmt = stmt.where(Mission.project_id == project_id)
    stmt = stmt.order_by(Mission.created_at.desc(), Mission.id.desc())
    return list(db.scalars(stmt).all())


def update_mission(
    db: Session,
    user_id: str,
    mission_id: int,
    payload: MissionUpdate,
) -> Mission:
    mission = db.scalar(
        select(Mission).where(
            Mission.id == mission_id,
            Mission.user_id == user_id,
        )
    )
    if mission is None:
        raise MissionNotFoundError(f"Mission {mission_id} not found")

    if "project_id" in payload.model_fields_set:
        if payload.project_id is not None:
            project = db.scalar(
                select(Project).where(
                    Project.id == payload.project_id,
                    Project.user_id == user_id,
                )
            )
            if project is None:
                raise ProjectNotFoundError(f"Project {payload.project_id} not found")
        mission.project_id = payload.project_id

    for field_name in ("title", "category", "priority", "xp_reward"):
        if field_name in payload.model_fields_set:
            setattr(mission, field_name, getattr(payload, field_name))

    db.commit()
    db.refresh(mission)
    return mission


def delete_mission(db: Session, user_id: str, mission_id: int) -> None:
    mission = db.scalar(
        select(Mission).where(
            Mission.id == mission_id,
            Mission.user_id == user_id,
        )
    )
    if mission is None:
        raise MissionNotFoundError(f"Mission {mission_id} not found")

    db.execute(
        update(XpTransaction)
        .where(XpTransaction.mission_id == mission.id)
        .values(mission_id=None)
    )
    db.delete(mission)
    db.commit()


def complete_mission(
    db: Session,
    user_id: str,
    mission_id: int,
) -> MissionCompletionResult:
    for attempt in range(1, _MAX_LOCK_RETRIES + 1):
        try:
            mission = db.scalar(
                select(Mission).where(
                    Mission.id == mission_id,
                    Mission.user_id == user_id,
                )
            )
            if mission is None:
                raise MissionNotFoundError(f"Mission {mission_id} not found")

            mission.status = "completed"
            if mission.completed_at is None:
                mission.completed_at = datetime.now(UTC)

            award = XpTransaction(
                user_id=user_id,
                mission_id=mission.id,
                reason=MISSION_COMPLETED_REASON,
                amount=mission.xp_reward,
            )
            db.add(award)
            db.flush()

            completed_at_utc = mission.completed_at
            if completed_at_utc.tzinfo is None:
                active_date = completed_at_utc.date()
            else:
                active_date = completed_at_utc.astimezone(UTC).date()
            update_user_streak(db, user_id, active_date)
            newly_unlocked = evaluate_and_unlock_achievements(db, user_id)

            db.commit()
            db.refresh(mission)

            total_xp = get_total_xp(db, user_id)
            return MissionCompletionResult(
                mission=mission,
                already_awarded=False,
                xp_delta=mission.xp_reward,
                total_xp=total_xp,
                level=calculate_level(total_xp),
                newly_unlocked_achievements=newly_unlocked,
            )
        except IntegrityError:
            db.rollback()
            mission = db.scalar(
                select(Mission).where(
                    Mission.id == mission_id,
                    Mission.user_id == user_id,
                )
            )
            if mission is None:
                raise MissionNotFoundError(f"Mission {mission_id} not found") from None

            total_xp = get_total_xp(db, user_id)
            return MissionCompletionResult(
                mission=mission,
                already_awarded=True,
                xp_delta=0,
                total_xp=total_xp,
                level=calculate_level(total_xp),
                newly_unlocked_achievements=[],
            )
        except OperationalError:
            db.rollback()
            if attempt == _MAX_LOCK_RETRIES:
                raise
            time.sleep(0.02 * attempt)

    raise RuntimeError("Exceeded retry attempts while completing mission")
