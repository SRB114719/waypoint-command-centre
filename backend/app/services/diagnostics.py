from sqlalchemy import column, func, inspect, select, table
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.achievement import Achievement
from app.models.dispatch import Dispatch
from app.models.mission import Mission
from app.models.note import Note
from app.models.project import Project
from app.models.user_profile import UserProfile
from app.models.xp_transaction import XpTransaction
from app.schemas.diagnostics import DiagnosticsRead


def get_diagnostics(db: Session) -> DiagnosticsRead:
    bind = db.get_bind()
    dialect_name = bind.dialect.name

    alembic_revision: str | None = None
    inspector = inspect(bind)
    if inspector.has_table("alembic_version"):
        version_table = table("alembic_version", column("version_num"))
        value = db.scalar(select(version_table.c.version_num).limit(1))
        alembic_revision = str(value) if value is not None else None

    models = (
        ("user_profiles", UserProfile),
        ("projects", Project),
        ("missions", Mission),
        ("xp_transactions", XpTransaction),
        ("achievements", Achievement),
        ("notes", Note),
        ("dispatches", Dispatch),
    )
    table_counts: dict[str, int] = {
        name: int(db.scalar(select(func.count()).select_from(model)) or 0)
        for name, model in models
    }

    return DiagnosticsRead(
        status="ok",
        service="waypoint-backend",
        version="0.1.0",
        app_env=settings.app_env,
        db_dialect=dialect_name,
        alembic_revision=alembic_revision,
        table_counts=table_counts,
    )
