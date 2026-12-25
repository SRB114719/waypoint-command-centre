from pydantic import BaseModel


class DiagnosticsRead(BaseModel):
    status: str
    service: str
    version: str
    app_env: str
    db_dialect: str
    alembic_revision: str | None
    table_counts: dict[str, int]
