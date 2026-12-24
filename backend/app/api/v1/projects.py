from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.schemas.project import ProjectRead
from app.services.projects import list_projects

router = APIRouter(prefix="/projects", tags=["projects"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[ProjectRead])
def list_projects_endpoint(db: DbSession) -> list[ProjectRead]:
    projects = list_projects(db, user_id=settings.default_user_id)
    return [ProjectRead.model_validate(p) for p in projects]
