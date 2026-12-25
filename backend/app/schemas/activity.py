from datetime import datetime
from typing import Literal

from pydantic import BaseModel

ActivityKind = Literal["xp_award", "mission_completed", "achievement_unlocked"]


class ActivityEntryRead(BaseModel):
    id: str
    kind: ActivityKind
    title: str
    detail: str
    xp_delta: int | None = None
    mission_id: int | None = None
    project_id: int | None = None
    timestamp: datetime
