from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class MissionCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    project_id: int | None = None
    category: str = Field(default="engineering", min_length=1, max_length=64)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    xp_reward: int = Field(default=50, ge=1, le=5000)

    @field_validator("title", "category")
    @classmethod
    def strip_and_require_non_empty(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be empty or whitespace")
        return stripped


class MissionUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    project_id: int | None = None
    category: str | None = Field(default=None, min_length=1, max_length=64)
    priority: Literal["low", "medium", "high", "critical"] | None = None
    xp_reward: int | None = Field(default=None, ge=1, le=5000)

    @field_validator("title", "category")
    @classmethod
    def strip_and_require_non_empty_if_set(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be empty or whitespace")
        return stripped

    @model_validator(mode="after")
    def reject_null_required_fields(self) -> "MissionUpdate":
        for field_name in ("title", "category", "priority", "xp_reward"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        return self


class MissionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: str
    project_id: int | None
    title: str
    category: str
    priority: str
    xp_reward: int
    status: str
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class MissionCompleteResponse(BaseModel):
    mission: MissionRead
    already_awarded: bool
    xp_delta: int
    total_xp: int
    level: int
    newly_unlocked_achievements: list[str] = Field(default_factory=list)
