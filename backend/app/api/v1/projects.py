from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.schemas.project import ProjectRead, ProjectUpdate
from app.services.projects import ProjectNotFoundError, list_projects, update_project

router = APIRouter(prefix="/projects", tags=["projects"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[ProjectRead])
def list_projects_endpoint(db: DbSession) -> list[ProjectRead]:
    projects = list_projects(db, user_id=settings.default_user_id)
    return [ProjectRead.model_validate(p) for p in projects]


@router.patch("/{project_id}", response_model=ProjectRead)
def update_project_endpoint(
    project_id: int,
    payload: ProjectUpdate,
    db: DbSession,
) -> ProjectRead:
    try:
        project = update_project(
            db,
            user_id=settings.default_user_id,
            project_id=project_id,
            payload=payload,
        )
    except ProjectNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return ProjectRead.model_validate(project)
