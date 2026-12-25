import asyncio
from collections.abc import Generator
from datetime import date, timedelta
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
from app.models.achievement import Achievement
from app.models.project import Project
from app.services.achievements import evaluate_and_unlock_achievements, update_user_streak

BACKEND_DIR = Path(__file__).resolve().parent.parent


@pytest.fixture
def test_env(tmp_path: Path) -> Generator[tuple[object, sessionmaker[Session]], None, None]:
    db_url = f"sqlite:///{(tmp_path / 'test_phase5.db').as_posix()}"
    engine = create_engine(
        db_url,
        connect_args={"check_same_thread": False, "timeout": 30},
    )
    Base.metadata.create_all(bind=engine)
    session_factory = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with session_factory() as db:
        seed_default_data(db)
    try:
        yield app, session_factory
    finally:
        engine.dispose()


def test_streak_progression_and_achievement_idempotency(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, session_factory = test_env

    with session_factory() as db:
        day1 = date(2026, 12, 1)
        p = update_user_streak(db, settings.default_user_id, day1)
        assert p.current_streak == 1
        assert p.longest_streak == 1

        # Same day does not double-increment
        p = update_user_streak(db, settings.default_user_id, day1)
        assert p.current_streak == 1
        assert p.longest_streak == 1

        # Consecutive day increments
        p = update_user_streak(db, settings.default_user_id, day1 + timedelta(days=1))
        assert p.current_streak == 2
        assert p.longest_streak == 2

        # Third consecutive day unlocks streak_3
        p = update_user_streak(db, settings.default_user_id, day1 + timedelta(days=2))
        assert p.current_streak == 3
        assert p.longest_streak == 3
        unlocked_first = evaluate_and_unlock_achievements(db, settings.default_user_id)
        db.commit()
        assert "streak_3" in unlocked_first

        # Re-evaluating is idempotent
        unlocked_second = evaluate_and_unlock_achievements(db, settings.default_user_id)
        db.commit()
        assert unlocked_second == []

        # Missed day resets current_streak while preserving longest_streak
        p = update_user_streak(db, settings.default_user_id, day1 + timedelta(days=5))
        db.commit()
        assert p.current_streak == 1
        assert p.longest_streak == 3

        checkout_guard = db.scalar(
            select(Project).where(
                Project.user_id == settings.default_user_id,
                Project.slug == "checkoutguard",
            )
        )
        assert checkout_guard is not None
        cg_id = checkout_guard.id

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            created = await client.post(
                "/api/v1/missions",
                json={
                    "title": "Linked orbital check",
                    "project_id": cg_id,
                    "xp_reward": 120,
                },
            )
            assert created.status_code == 201
            mission_id = created.json()["id"]

            comp = await client.post(f"/api/v1/missions/{mission_id}/complete")
            assert comp.status_code == 200
            new_codes = comp.json()["newly_unlocked_achievements"]
            assert "first_mission" in new_codes
            assert "xp_century" in new_codes
            assert "planet_linked" in new_codes

            comp_again = await client.post(f"/api/v1/missions/{mission_id}/complete")
            assert comp_again.status_code == 200
            assert comp_again.json()["already_awarded"] is True
            assert comp_again.json()["newly_unlocked_achievements"] == []

            ach_resp = await client.get("/api/v1/achievements")
            assert ach_resp.status_code == 200
            by_code = {item["code"]: item for item in ach_resp.json()}
            assert by_code["streak_3"]["unlocked"] is True
            assert by_code["first_mission"]["unlocked"] is True
            assert by_code["xp_century"]["unlocked"] is True
            assert by_code["planet_linked"]["unlocked"] is True
            assert by_code["mission_commander_10"]["unlocked"] is False

    asyncio.run(_run())

    with session_factory() as db:
        rows = db.scalars(
            select(Achievement).where(Achievement.user_id == settings.default_user_id)
        ).all()
        codes = [r.code for r in rows]
        assert len(codes) == len(set(codes))


def test_notes_crud_search_and_404s(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, session_factory = test_env

    with session_factory() as db:
        finflow = db.scalar(
            select(Project).where(
                Project.user_id == settings.default_user_id,
                Project.slug == "finflow",
            )
        )
        assert finflow is not None
        ff_id = finflow.id

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            bad_proj = await client.post(
                "/api/v1/notes",
                json={"title": "Invalid project", "project_id": 99999},
            )
            assert bad_proj.status_code == 404

            blank_title = await client.post(
                "/api/v1/notes",
                json={"title": "   ", "body": "content"},
            )
            assert blank_title.status_code == 422

            n1 = await client.post(
                "/api/v1/notes",
                json={
                    "title": "  Ledger Retry Spec  ",
                    "body": "Use database unique constraint for idempotency.",
                    "project_id": ff_id,
                    "tags_json": ["Backend", "SQL", "backend"],
                },
            )
            assert n1.status_code == 201
            n1_data = n1.json()
            assert n1_data["title"] == "Ledger Retry Spec"
            assert n1_data["tags_json"] == ["backend", "sql"]
            n1_id = n1_data["id"]

            n2 = await client.post(
                "/api/v1/notes",
                json={
                    "title": "Star Chart Notes",
                    "body": "Orbital geometry rings.",
                    "tags_json": ["design"],
                },
            )
            assert n2.status_code == 201

            all_notes = (await client.get("/api/v1/notes")).json()
            assert len(all_notes) == 2

            by_proj = (await client.get(f"/api/v1/notes?project_id={ff_id}")).json()
            assert len(by_proj) == 1
            assert by_proj[0]["id"] == n1_id

            by_q = (await client.get("/api/v1/notes?q=idempotency")).json()
            assert len(by_q) == 1
            assert by_q[0]["id"] == n1_id

            by_tag = (await client.get("/api/v1/notes?tag=DESIGN")).json()
            assert len(by_tag) == 1
            assert by_tag[0]["title"] == "Star Chart Notes"

            patched = await client.patch(
                f"/api/v1/notes/{n1_id}",
                json={
                    "body": "Updated body text.",
                    "project_id": None,
                    "tags_json": ["Archive"],
                },
            )
            assert patched.status_code == 200
            assert patched.json()["project_id"] is None
            assert patched.json()["body"] == "Updated body text."
            assert patched.json()["tags_json"] == ["archive"]

            null_title = await client.patch(
                f"/api/v1/notes/{n1_id}",
                json={"title": None},
            )
            assert null_title.status_code == 422

            missing_patch = await client.patch(
                "/api/v1/notes/99999",
                json={"title": "Nope"},
            )
            assert missing_patch.status_code == 404

            deleted = await client.delete(f"/api/v1/notes/{n1_id}")
            assert deleted.status_code == 204

            deleted_again = await client.delete(f"/api/v1/notes/{n1_id}")
            assert deleted_again.status_code == 404

    asyncio.run(_run())


def test_activity_ledger_returns_chronological_events(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, _ = test_env

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            created = await client.post(
                "/api/v1/missions",
                json={"title": "Emit activity events", "xp_reward": 100},
            )
            assert created.status_code == 201
            mission_id = created.json()["id"]

            comp = await client.post(f"/api/v1/missions/{mission_id}/complete")
            assert comp.status_code == 200

            feed = await client.get("/api/v1/activity")
            assert feed.status_code == 200
            items = feed.json()
            kinds = {item["kind"] for item in items}
            assert {"xp_award", "mission_completed", "achievement_unlocked"}.issubset(kinds)

            only_xp = (await client.get("/api/v1/activity?kind=xp_award")).json()
            assert len(only_xp) == 1
            assert only_xp[0]["xp_delta"] == 100

            limited = (await client.get("/api/v1/activity?limit=2")).json()
            assert len(limited) == 2

    asyncio.run(_run())


def test_alembic_phase5_migration_upgrade_downgrade(tmp_path: Path) -> None:
    db_url = f"sqlite:///{(tmp_path / 'phase5_alembic.db').as_posix()}"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)

    command.upgrade(cfg, "head")
    engine = create_engine(db_url)
    try:
        cols = {c["name"] for c in inspect(engine).get_columns("user_profiles")}
        assert {"last_active_date", "preferences_json"}.issubset(cols)
    finally:
        engine.dispose()

    command.downgrade(cfg, "bf8fcc6c247a")
    engine = create_engine(db_url)
    try:
        cols = {c["name"] for c in inspect(engine).get_columns("user_profiles")}
        assert "last_active_date" not in cols
        assert "preferences_json" not in cols
    finally:
        engine.dispose()

    command.upgrade(cfg, "head")
    engine = create_engine(db_url)
    try:
        cols = {c["name"] for c in inspect(engine).get_columns("user_profiles")}
        assert {"last_active_date", "preferences_json"}.issubset(cols)
    finally:
        engine.dispose()
