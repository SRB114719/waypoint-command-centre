from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class DispatchCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(default="")
    channel: str = Field(default="tactical", min_length=1, max_length=64)
    project_id: int | None = None
    pinned: bool = False

    @field_validator("title", "channel")
    @classmethod
    def strip_non_empty(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be empty or whitespace")
        return stripped


class DispatchUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    body: str | None = None
    channel: str | None = Field(default=None, min_length=1, max_length=64)
    project_id: int | None = None
    pinned: bool | None = None

    @field_validator("title", "channel")
    @classmethod
    def strip_non_empty_if_set(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be empty or whitespace")
        return stripped

    @model_validator(mode="after")
    def reject_null_required_fields(self) -> "DispatchUpdate":
        for field_name in ("title", "body", "channel", "pinned"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        return self


class DispatchRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: str
    project_id: int | None
    title: str
    body: str
    channel: str
    pinned: bool
    created_at: datetime
    updated_at: datetime
