import asyncio
from collections.abc import Generator
from pathlib import Path

import httpx
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.db.base import Base
from app.db.seed import seed_default_data
from app.db.session import get_db
from app.main import create_app
from app.models.project import Project
from app.models.xp_transaction import XpTransaction


def _make_test_app_and_sessions(
    db_path: Path,
) -> tuple[object, sessionmaker[Session], object]:
    db_url = f"sqlite:///{db_path.as_posix()}"
    engine = create_engine(
        db_url,
        connect_args={"check_same_thread": False, "timeout": 30},
        pool_pre_ping=True,
    )
    Base.metadata.create_all(bind=engine)
    testing_session_local = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        db = testing_session_local()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return app, testing_session_local, engine


@pytest.fixture
def test_env(tmp_path: Path) -> Generator[tuple[object, sessionmaker[Session]], None, None]:
    app, session_factory, engine = _make_test_app_and_sessions(tmp_path / "test_profile_crud.db")
    try:
        yield app, session_factory
    finally:
        engine.dispose()


def test_profile_returns_authoritative_xp_and_mission_counts(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, session_factory = test_env

    with session_factory() as db:
        seed_default_data(db)

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            initial = await client.get("/api/v1/profile")
            assert initial.status_code == 200
            assert initial.json() == {
                "user_id": settings.default_user_id,
                "total_xp": 0,
                "level": 1,
                "current_streak": 0,
                "completed_missions": 0,
                "total_missions": 0,
            }

            m1_resp = await client.post(
                "/api/v1/missions",
                json={"title": "Verify ledger totals", "xp_reward": 120},
            )
            assert m1_resp.status_code == 201
            m1_id = m1_resp.json()["id"]

            m2_resp = await client.post(
                "/api/v1/missions",
                json={"title": "Prepare orbital briefing", "xp_reward": 40},
            )
            assert m2_resp.status_code == 201

            before_complete = await client.get("/api/v1/profile")
            assert before_complete.status_code == 200
            assert before_complete.json() == {
                "user_id": settings.default_user_id,
                "total_xp": 0,
                "level": 1,
                "current_streak": 0,
                "completed_missions": 0,
                "total_missions": 2,
            }

            first = await client.post(f"/api/v1/missions/{m1_id}/complete")
            assert first.status_code == 200
            assert first.json()["already_awarded"] is False

            second = await client.post(f"/api/v1/missions/{m1_id}/complete")
            assert second.status_code == 200
            assert second.json()["already_awarded"] is True

            after_complete = await client.get("/api/v1/profile")
            assert after_complete.status_code == 200
            assert after_complete.json() == {
                "user_id": settings.default_user_id,
                "total_xp": 120,
                "level": 2,
                "current_streak": 0,
                "completed_missions": 1,
                "total_missions": 2,
            }

    asyncio.run(_run())


def test_patch_mission_updates_fields_and_validates(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, session_factory = test_env

    with session_factory() as db:
        seed_default_data(db)
        checkout_guard = db.scalar(
            select(Project).where(
                Project.user_id == settings.default_user_id,
                Project.slug == "checkoutguard",
            )
        )
        finflow = db.scalar(
            select(Project).where(
                Project.user_id == settings.default_user_id,
                Project.slug == "finflow",
            )
        )
        assert checkout_guard is not None
        assert finflow is not None
        cg_id = checkout_guard.id
        ff_id = finflow.id

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            created = await client.post(
                "/api/v1/missions",
                json={
                    "title": "Initial mission title",
                    "project_id": cg_id,
                    "category": "reliability",
                    "priority": "low",
                    "xp_reward": 30,
                },
            )
            assert created.status_code == 201
            mission_id = created.json()["id"]

            updated = await client.patch(
                f"/api/v1/missions/{mission_id}",
                json={
                    "title": "  Updated mission title  ",
                    "project_id": ff_id,
                    "category": "systems",
                    "priority": "critical",
                    "xp_reward": 175,
                },
            )
            assert updated.status_code == 200
            data = updated.json()
            assert data["title"] == "Updated mission title"
            assert data["project_id"] == ff_id
            assert data["category"] == "systems"
            assert data["priority"] == "critical"
            assert data["xp_reward"] == 175

            unassigned = await client.patch(
                f"/api/v1/missions/{mission_id}",
                json={"project_id": None},
            )
            assert unassigned.status_code == 200
            assert unassigned.json()["project_id"] is None
            assert unassigned.json()["title"] == "Updated mission title"

            blank_title = await client.patch(
                f"/api/v1/missions/{mission_id}",
                json={"title": "   "},
            )
            assert blank_title.status_code == 422

            bad_xp = await client.patch(
                f"/api/v1/missions/{mission_id}",
                json={"xp_reward": 0},
            )
            assert bad_xp.status_code == 422

            null_title = await client.patch(
                f"/api/v1/missions/{mission_id}",
                json={"title": None},
            )
            assert null_title.status_code == 422

            bad_priority = await client.patch(
                f"/api/v1/missions/{mission_id}",
                json={"priority": "urgent"},
            )
            assert bad_priority.status_code == 422

            unknown_project = await client.patch(
                f"/api/v1/missions/{mission_id}",
                json={"project_id": 99999},
            )
            assert unknown_project.status_code == 404

            missing_mission = await client.patch(
                "/api/v1/missions/99999",
                json={"title": "Ghost mission"},
            )
            assert missing_mission.status_code == 404

    asyncio.run(_run())


def test_delete_mission_cleans_up_and_handles_404(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, session_factory = test_env

    with session_factory() as db:
        seed_default_data(db)

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            created = await client.post(
                "/api/v1/missions",
                json={"title": "Ephemeral mission", "xp_reward": 90},
            )
            assert created.status_code == 201
            mission_id = created.json()["id"]

            completed = await client.post(f"/api/v1/missions/{mission_id}/complete")
            assert completed.status_code == 200
            assert completed.json()["total_xp"] == 90

            deleted = await client.delete(f"/api/v1/missions/{mission_id}")
            assert deleted.status_code == 204
            assert deleted.content == b""

            listing = await client.get("/api/v1/missions")
            assert listing.status_code == 200
            assert listing.json() == []

            profile = await client.get("/api/v1/profile")
            assert profile.status_code == 200
            assert profile.json()["total_missions"] == 0
            assert profile.json()["completed_missions"] == 0
            assert profile.json()["total_xp"] == 90
            assert profile.json()["level"] == 1

            delete_again = await client.delete(f"/api/v1/missions/{mission_id}")
            assert delete_again.status_code == 404

            delete_missing = await client.delete("/api/v1/missions/99999")
            assert delete_missing.status_code == 404

    asyncio.run(_run())

    with session_factory() as db:
        txns = db.scalars(select(XpTransaction)).all()
        assert len(txns) == 1
        assert txns[0].mission_id is None
        assert txns[0].amount == 90
