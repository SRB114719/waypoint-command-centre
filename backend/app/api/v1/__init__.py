from fastapi import APIRouter

from app.api.v1.achievements import router as achievements_router
from app.api.v1.activity import router as activity_router
from app.api.v1.diagnostics import router as diagnostics_router
from app.api.v1.dispatches import router as dispatches_router
from app.api.v1.missions import router as missions_router
from app.api.v1.notes import router as notes_router
from app.api.v1.profile import router as profile_router
from app.api.v1.projects import router as projects_router

api_router = APIRouter()
api_router.include_router(profile_router)
api_router.include_router(projects_router)
api_router.include_router(missions_router)
api_router.include_router(achievements_router)
api_router.include_router(activity_router)
api_router.include_router(notes_router)
api_router.include_router(dispatches_router)
api_router.include_router(diagnostics_router)
