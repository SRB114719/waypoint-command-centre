from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _normalize_tags(tags: list[str]) -> list[str]:
    seen: set[str] = set()
    cleaned: list[str] = []
    for raw in tags:
        item = raw.strip().lower()
        if item and item not in seen:
            seen.add(item)
            cleaned.append(item)
    return cleaned


class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(default="")
    project_id: int | None = None
    tags_json: list[str] = Field(default_factory=list)

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be empty or whitespace")
        return stripped

    @field_validator("tags_json")
    @classmethod
    def clean_tags(cls, value: list[str]) -> list[str]:
        return _normalize_tags(value)


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    body: str | None = None
    project_id: int | None = None
    tags_json: list[str] | None = None

    @field_validator("title")
    @classmethod
    def strip_title_if_set(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be empty or whitespace")
        return stripped

    @field_validator("tags_json")
    @classmethod
    def clean_tags_if_set(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        return _normalize_tags(value)

    @model_validator(mode="after")
    def reject_null_required_fields(self) -> "NoteUpdate":
        for field_name in ("title", "body", "tags_json"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        return self


class NoteRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: str
    project_id: int | None
    title: str
    body: str
    tags_json: list[str]
    created_at: datetime
    updated_at: datetime
