from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

ProjectStatus = Literal["active", "paused", "completed", "archived"]


class ProjectUpdate(BaseModel):
    status: ProjectStatus | None = None
    progress_pct: int | None = Field(default=None, ge=0, le=100)

    @model_validator(mode="after")
    def reject_null_fields(self) -> "ProjectUpdate":
        for field_name in ("status", "progress_pct"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        return self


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
