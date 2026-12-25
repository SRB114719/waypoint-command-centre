from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.schemas.achievement import AchievementRead
from app.services.achievements import list_achievements

router = APIRouter(prefix="/achievements", tags=["achievements"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[AchievementRead])
def list_achievements_endpoint(db: DbSession) -> list[AchievementRead]:
    return list_achievements(db, user_id=settings.default_user_id)
