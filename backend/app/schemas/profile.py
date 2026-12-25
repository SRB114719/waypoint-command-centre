from datetime import date
from typing import Any

from pydantic import BaseModel, Field, field_validator, model_validator


class ProfileRead(BaseModel):
    user_id: str
    callsign: str
    role_title: str
    total_xp: int
    level: int
    current_streak: int
    longest_streak: int
    last_active_date: date | None = None
    preferences_json: dict[str, Any] = Field(default_factory=dict)
    completed_missions: int
    total_missions: int


class ProfileUpdate(BaseModel):
    callsign: str | None = Field(default=None, min_length=1, max_length=100)
    role_title: str | None = Field(default=None, min_length=1, max_length=120)
    preferences_json: dict[str, Any] | None = None

    @field_validator("callsign", "role_title")
    @classmethod
    def strip_non_empty(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be empty or whitespace")
        return stripped

    @model_validator(mode="after")
    def reject_explicit_null(self) -> "ProfileUpdate":
        for field_name in ("callsign", "role_title", "preferences_json"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        return self
