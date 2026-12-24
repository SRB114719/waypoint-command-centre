import asyncio
from collections.abc import Generator
from pathlib import Path

import httpx
import pytest
from alembic.config import Config
from sqlalchemy import create_engine, inspect, select
from sqlalchemy.orm import Session, sessionmaker

from alembic import command
from app.core.config import settings
from app.db.base import Base
from app.db.seed import seed_default_data
from app.db.session import get_db
from app.main import create_app
from app.models.project import Project
from app.models.user_profile import UserProfile
from app.models.xp_transaction import XpTransaction

BACKEND_DIR = Path(__file__).resolve().parent.parent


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
    app, session_factory, engine = _make_test_app_and_sessions(tmp_path / "test_waypoint.db")
    try:
        yield app, session_factory
    finally:
        engine.dispose()


def test_seed_idempotency_and_list_projects(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, session_factory = test_env

    with session_factory() as db:
        first = seed_default_data(db)
        second = seed_default_data(db)

        assert first["profiles_created"] == 1
        assert first["projects_created"] >= 2
        assert second == {"profiles_created": 0, "projects_created": 0}

        profiles = db.scalars(
            select(UserProfile).where(UserProfile.user_id == settings.default_user_id)
        ).all()
        projects = db.scalars(
            select(Project).where(Project.user_id == settings.default_user_id)
        ).all()
        assert len(profiles) == 1
        assert len(projects) == first["projects_created"]

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/api/v1/projects")
            assert response.status_code == 200
            items = response.json()
            by_name = {item["name"]: item for item in items}
            assert "CheckoutGuard" in by_name
            assert by_name["CheckoutGuard"]["subtitle"] == "Reliability Station"
            assert "FinFlow" in by_name
            assert by_name["FinFlow"]["subtitle"] == "Financial Systems"

    asyncio.run(_run())


def test_create_list_and_complete_mission_awards_xp_once(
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
        assert checkout_guard is not None
        project_id = checkout_guard.id

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            invalid_xp = await client.post(
                "/api/v1/missions",
                json={"title": "Bad mission", "xp_reward": 0},
            )
            assert invalid_xp.status_code == 422

            unknown_project = await client.post(
                "/api/v1/missions",
                json={"title": "Orphan mission", "project_id": 99999, "xp_reward": 50},
            )
            assert unknown_project.status_code == 404

            create_resp = await client.post(
                "/api/v1/missions",
                json={
                    "title": "Harden idempotency keys",
                    "project_id": project_id,
                    "category": "reliability",
                    "priority": "high",
                    "xp_reward": 120,
                },
            )
            assert create_resp.status_code == 201
            created = create_resp.json()
            mission_id = created["id"]
            assert created["status"] == "pending"
            assert created["completed_at"] is None
            assert created["project_id"] == project_id

            list_resp = await client.get("/api/v1/missions")
            assert list_resp.status_code == 200
            assert any(m["id"] == mission_id for m in list_resp.json())

            first_complete = await client.post(f"/api/v1/missions/{mission_id}/complete")
            assert first_complete.status_code == 200
            first_data = first_complete.json()
            assert first_data["already_awarded"] is False
            assert first_data["xp_delta"] == 120
            assert first_data["total_xp"] == 120
            assert first_data["level"] == 2
            assert first_data["mission"]["status"] == "completed"
            assert first_data["mission"]["completed_at"] is not None

            second_complete = await client.post(f"/api/v1/missions/{mission_id}/complete")
            assert second_complete.status_code == 200
            second_data = second_complete.json()
            assert second_data["already_awarded"] is True
            assert second_data["xp_delta"] == 0
            assert second_data["total_xp"] == 120
            assert second_data["level"] == 2

            missing_complete = await client.post("/api/v1/missions/99999/complete")
            assert missing_complete.status_code == 404

    asyncio.run(_run())

    with session_factory() as db:
        txns = db.scalars(select(XpTransaction)).all()
        assert len(txns) == 1
        assert txns[0].amount == 120


def test_concurrent_mission_completion_awards_xp_once(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, session_factory = test_env

    async def _run() -> int:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            create_resp = await client.post(
                "/api/v1/missions",
                json={"title": "Race condition check", "xp_reward": 75},
            )
            assert create_resp.status_code == 201
            mission_id = create_resp.json()["id"]

            responses = await asyncio.gather(
                *[client.post(f"/api/v1/missions/{mission_id}/complete") for _ in range(6)]
            )

            assert all(resp.status_code == 200 for resp in responses)
            payloads = [resp.json() for resp in responses]

            awarded = [p for p in payloads if p["already_awarded"] is False]
            duplicates = [p for p in payloads if p["already_awarded"] is True]
            assert len(awarded) == 1
            assert awarded[0]["xp_delta"] == 75
            assert len(duplicates) == 5
            assert all(p["xp_delta"] == 0 for p in duplicates)
            assert all(p["total_xp"] == 75 for p in payloads)
            assert all(p["level"] == 1 for p in payloads)
            return mission_id

    mission_id = asyncio.run(_run())

    with session_factory() as db:
        txns = db.scalars(
            select(XpTransaction).where(XpTransaction.mission_id == mission_id)
        ).all()
        assert len(txns) == 1
        assert txns[0].amount == 75


def test_alembic_upgrade_downgrade_smoke(tmp_path: Path) -> None:
    db_path = tmp_path / "alembic_smoke.db"
    db_url = f"sqlite:///{db_path.as_posix()}"

    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)

    expected_tables = {
        "user_profiles",
        "projects",
        "missions",
        "xp_transactions",
        "achievements",
        "notes",
    }

    command.upgrade(cfg, "head")
    engine = create_engine(db_url)
    try:
        inspector = inspect(engine)
        assert expected_tables.issubset(set(inspector.get_table_names()))
        uq_names = {
            c["name"] for c in inspector.get_unique_constraints("xp_transactions")
        }
        assert "uq_xp_transactions_user_mission_reason" in uq_names
    finally:
        engine.dispose()

    command.downgrade(cfg, "base")
    engine = create_engine(db_url)
    try:
        inspector = inspect(engine)
        assert expected_tables.isdisjoint(set(inspector.get_table_names()))
    finally:
        engine.dispose()

    command.upgrade(cfg, "head")
    engine = create_engine(db_url)
    try:
        inspector = inspect(engine)
        assert expected_tables.issubset(set(inspector.get_table_names()))
    finally:
        engine.dispose()
