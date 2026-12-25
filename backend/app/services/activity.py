from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.achievement import Achievement
from app.models.mission import Mission
from app.models.xp_transaction import XpTransaction
from app.schemas.activity import ActivityEntryRead, ActivityKind


def _sort_key(entry: ActivityEntryRead) -> datetime:
    ts = entry.timestamp
    if ts.tzinfo is None:
        return ts.replace(tzinfo=UTC)
    return ts.astimezone(UTC)


def list_activity(
    db: Session,
    user_id: str,
    limit: int = 50,
    kind: ActivityKind | None = None,
) -> list[ActivityEntryRead]:
    entries: list[ActivityEntryRead] = []

    if kind is None or kind == "xp_award":
        txns = db.scalars(
            select(XpTransaction)
            .where(XpTransaction.user_id == user_id)
            .order_by(XpTransaction.created_at.desc(), XpTransaction.id.desc())
            .limit(limit)
        ).all()
        for txn in txns:
            detail = (
                f"{txn.reason} · MSN-{txn.mission_id:03d}"
                if txn.mission_id is not None
                else txn.reason
            )
            entries.append(
                ActivityEntryRead(
                    id=f"xp-{txn.id}",
                    kind="xp_award",
                    title=f"+{txn.amount} XP Awarded",
                    detail=detail,
                    xp_delta=txn.amount,
                    mission_id=txn.mission_id,
                    timestamp=txn.created_at,
                )
            )

    if kind is None or kind == "mission_completed":
        missions = db.scalars(
            select(Mission)
            .where(
                Mission.user_id == user_id,
                Mission.status == "completed",
                Mission.completed_at.is_not(None),
            )
            .order_by(Mission.completed_at.desc(), Mission.id.desc())
            .limit(limit)
        ).all()
        for mission in missions:
            assert mission.completed_at is not None
            entries.append(
                ActivityEntryRead(
                    id=f"msn-{mission.id}",
                    kind="mission_completed",
                    title=mission.title,
                    detail=f"MSN-{mission.id:03d} · {mission.category} · {mission.priority}",
                    xp_delta=mission.xp_reward,
                    mission_id=mission.id,
                    project_id=mission.project_id,
                    timestamp=mission.completed_at,
                )
            )

    if kind is None or kind == "achievement_unlocked":
        achievements = db.scalars(
            select(Achievement)
            .where(Achievement.user_id == user_id)
            .order_by(Achievement.unlocked_at.desc(), Achievement.id.desc())
            .limit(limit)
        ).all()
        for ach in achievements:
            entries.append(
                ActivityEntryRead(
                    id=f"ach-{ach.id}",
                    kind="achievement_unlocked",
                    title=ach.title,
                    detail=f"code: {ach.code}",
                    timestamp=ach.unlocked_at,
                )
            )

    entries.sort(key=_sort_key, reverse=True)
    return entries[:limit]
