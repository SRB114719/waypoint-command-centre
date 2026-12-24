from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ProjectRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: str
    slug: str
    name: str
    subtitle: str
    status: str
    progress_pct: int
    created_at: datetime
    updated_at: datetime
