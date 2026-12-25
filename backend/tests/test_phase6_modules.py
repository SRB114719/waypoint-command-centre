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

BACKEND_DIR = Path(__file__).resolve().parent.parent


@pytest.fixture
def test_env(tmp_path: Path) -> Generator[tuple[object, sessionmaker[Session]], None, None]:
    db_url = f"sqlite:///{(tmp_path / 'test_phase6.db').as_posix()}"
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


def test_dispatches_crud_filters_and_404s(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, session_factory = test_env

    with session_factory() as db:
        cg = db.scalar(
            select(Project).where(
                Project.user_id == settings.default_user_id,
                Project.slug == "checkoutguard",
            )
        )
        assert cg is not None
        cg_id = cg.id

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            bad_proj = await client.post(
                "/api/v1/dispatches",
                json={"title": "Ghost project", "project_id": 99999},
            )
            assert bad_proj.status_code == 404

            blank_title = await client.post(
                "/api/v1/dispatches",
                json={"title": "   "},
            )
            assert blank_title.status_code == 422

            d1 = await client.post(
                "/api/v1/dispatches",
                json={
                    "title": "  Normal briefing  ",
                    "body": "Routine orbital telemetry check.",
                    "channel": "ops",
                    "project_id": cg_id,
                    "pinned": False,
                },
            )
            assert d1.status_code == 201
            assert d1.json()["title"] == "Normal briefing"
            d1_id = d1.json()["id"]

            d2 = await client.post(
                "/api/v1/dispatches",
                json={
                    "title": "Priority relay pin",
                    "body": "Pinned operational directive.",
                    "channel": "tactical",
                    "pinned": True,
                },
            )
            assert d2.status_code == 201
            d2_id = d2.json()["id"]

            listed = (await client.get("/api/v1/dispatches")).json()
            assert [item["id"] for item in listed] == [d2_id, d1_id]

            pinned_only = (await client.get("/api/v1/dispatches?pinned=true")).json()
            assert [item["id"] for item in pinned_only] == [d2_id]

            by_project = (await client.get(f"/api/v1/dispatches?project_id={cg_id}")).json()
            assert [item["id"] for item in by_project] == [d1_id]

            patched = await client.patch(
                f"/api/v1/dispatches/{d1_id}",
                json={
                    "pinned": True,
                    "channel": "alerts",
                    "project_id": None,
                },
            )
            assert patched.status_code == 200
            assert patched.json()["pinned"] is True
            assert patched.json()["channel"] == "alerts"
            assert patched.json()["project_id"] is None

            null_pinned = await client.patch(
                f"/api/v1/dispatches/{d1_id}",
                json={"pinned": None},
            )
            assert null_pinned.status_code == 422

            missing_patch = await client.patch(
                "/api/v1/dispatches/99999",
                json={"pinned": False},
            )
            assert missing_patch.status_code == 404

            deleted = await client.delete(f"/api/v1/dispatches/{d1_id}")
            assert deleted.status_code == 204

            delete_again = await client.delete(f"/api/v1/dispatches/{d1_id}")
            assert delete_again.status_code == 404

    asyncio.run(_run())


def test_diagnostics_endpoint_reports_dialect_and_counts(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, _ = test_env

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            await client.post("/api/v1/dispatches", json={"title": "Ping check"})
            await client.post("/api/v1/notes", json={"title": "Diag note"})

            resp = await client.get("/api/v1/diagnostics")
            assert resp.status_code == 200
            data = resp.json()
            assert data["status"] == "ok"
            assert data["service"] == "waypoint-backend"
            assert data["db_dialect"] == "sqlite"
            assert data["table_counts"]["user_profiles"] == 1
            assert data["table_counts"]["projects"] == 3
            assert data["table_counts"]["dispatches"] == 1
            assert data["table_counts"]["notes"] == 1

    asyncio.run(_run())


def test_alembic_phase6_dispatches_upgrade_downgrade(tmp_path: Path) -> None:
    db_url = f"sqlite:///{(tmp_path / 'phase6_alembic.db').as_posix()}"
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)

    command.upgrade(cfg, "head")
    engine = create_engine(db_url)
    try:
        tables = set(inspect(engine).get_table_names())
        assert "dispatches" in tables
    finally:
        engine.dispose()

    command.downgrade(cfg, "440e622688a6")
    engine = create_engine(db_url)
    try:
        tables = set(inspect(engine).get_table_names())
        assert "dispatches" not in tables
    finally:
        engine.dispose()

    command.upgrade(cfg, "head")
    engine = create_engine(db_url)
    try:
        tables = set(inspect(engine).get_table_names())
        assert "dispatches" in tables
    finally:
        engine.dispose()
