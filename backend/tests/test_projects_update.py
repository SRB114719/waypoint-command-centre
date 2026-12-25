import asyncio
from collections.abc import Generator
from pathlib import Path

import httpx
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import Base
from app.db.seed import seed_default_data
from app.db.session import get_db
from app.main import create_app


@pytest.fixture
def test_env(tmp_path: Path) -> Generator[tuple[object, sessionmaker[Session]], None, None]:
    db_url = f"sqlite:///{(tmp_path / 'test_projects.db').as_posix()}"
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


def test_patch_project_updates_status_and_progress(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, _ = test_env

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            projects = (await client.get("/api/v1/projects")).json()
            target = next(p for p in projects if p["slug"] == "checkoutguard")
            pid = target["id"]

            both = await client.patch(
                f"/api/v1/projects/{pid}",
                json={"status": "paused", "progress_pct": 85},
            )
            assert both.status_code == 200
            assert both.json()["status"] == "paused"
            assert both.json()["progress_pct"] == 85

            only_progress = await client.patch(
                f"/api/v1/projects/{pid}",
                json={"progress_pct": 100},
            )
            assert only_progress.status_code == 200
            assert only_progress.json()["status"] == "paused"
            assert only_progress.json()["progress_pct"] == 100

            listed = (await client.get("/api/v1/projects")).json()
            refreshed = next(p for p in listed if p["id"] == pid)
            assert refreshed["progress_pct"] == 100
            assert refreshed["status"] == "paused"

            for bad in (
                {"progress_pct": -1},
                {"progress_pct": 101},
                {"status": "exploded"},
                {"status": None},
                {"progress_pct": None},
            ):
                resp = await client.patch(f"/api/v1/projects/{pid}", json=bad)
                assert resp.status_code == 422, bad

    asyncio.run(_run())


def test_patch_project_missing_returns_404(
    test_env: tuple[object, sessionmaker[Session]],
) -> None:
    app, _ = test_env

    async def _run() -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.patch("/api/v1/projects/99999", json={"progress_pct": 10})
            assert resp.status_code == 404

    asyncio.run(_run())
