from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.diagnostics import DiagnosticsRead
from app.services.diagnostics import get_diagnostics

router = APIRouter(prefix="/diagnostics", tags=["diagnostics"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=DiagnosticsRead)
def get_diagnostics_endpoint(db: DbSession) -> DiagnosticsRead:
    return get_diagnostics(db)
