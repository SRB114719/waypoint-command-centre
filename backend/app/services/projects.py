from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.project import Project
from app.schemas.project import ProjectUpdate


class ProjectNotFoundError(Exception):
    pass


def update_project(
    db: Session,
    user_id: str,
    project_id: int,
    payload: ProjectUpdate,
) -> Project:
    project = db.scalar(
        select(Project).where(Project.id == project_id, Project.user_id == user_id)
    )
    if project is None:
        raise ProjectNotFoundError(f"Project {project_id} not found")

    for field_name in ("status", "progress_pct"):
        if field_name in payload.model_fields_set:
            setattr(project, field_name, getattr(payload, field_name))

    db.commit()
    db.refresh(project)
    return project


def list_projects(db: Session, user_id: str) -> list[Project]:
    stmt = (
        select(Project)
        .where(Project.user_id == user_id)
        .order_by(Project.id.asc())
    )
    return list(db.scalars(stmt).all())
