from datetime import datetime

from pydantic import BaseModel


class AchievementRead(BaseModel):
    code: str
    title: str
    description: str
    category: str
    unlocked: bool
    unlocked_at: datetime | None = None
