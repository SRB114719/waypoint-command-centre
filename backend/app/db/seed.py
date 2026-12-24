from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.project import Project
from app.models.user_profile import UserProfile

INITIAL_PROJECTS: tuple[dict[str, str | int], ...] = (
    {
        "slug": "checkoutguard",
        "name": "CheckoutGuard",
        "subtitle": "Reliability Station",
        "status": "active",
        "progress_pct": 60,
    },
    {
        "slug": "finflow",
        "name": "FinFlow",
        "subtitle": "Financial Systems",
        "status": "active",
        "progress_pct": 40,
    },
    {
        "slug": "waypoint-core",
        "name": "Waypoint Core",
        "subtitle": "Command Infrastructure",
        "status": "active",
        "progress_pct": 25,
    },
)


def seed_default_data(db: Session, user_id: str | None = None) -> dict[str, int]:
    target_user_id = user_id or settings.default_user_id
    profiles_created = 0
    projects_created = 0

    existing_profile = db.scalar(
        select(UserProfile).where(UserProfile.user_id == target_user_id)
    )
    if existing_profile is None:
        db.add(
            UserProfile(
                user_id=target_user_id,
                callsign="Commander",
                role_title="Mission Control",
                current_streak=0,
                longest_streak=0,
            )
        )
        profiles_created = 1

    existing_slugs = set(
        db.scalars(select(Project.slug).where(Project.user_id == target_user_id)).all()
    )
    for project_data in INITIAL_PROJECTS:
        slug = str(project_data["slug"])
        if slug in existing_slugs:
            continue
        db.add(
            Project(
                user_id=target_user_id,
                slug=slug,
                name=str(project_data["name"]),
                subtitle=str(project_data["subtitle"]),
                status=str(project_data["status"]),
                progress_pct=int(project_data["progress_pct"]),
            )
        )
        projects_created += 1

    db.commit()
    return {
        "profiles_created": profiles_created,
        "projects_created": projects_created,
    }


def main() -> None:
    db = SessionLocal()
    try:
        counts = seed_default_data(db)
        print(
            f"Seed complete for '{settings.default_user_id}': "
            f"profiles_created={counts['profiles_created']}, "
            f"projects_created={counts['projects_created']}"
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
