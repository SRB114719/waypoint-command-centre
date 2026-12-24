# WAYPOINT — Architecture Overview (M1)

WAYPOINT is a single-user Personal Command Centre designed with a clean, PostgreSQL-ready backend and a retro-futuristic editorial command terminal frontend.

## System Topology

```text
React + TypeScript (frontend/)
        │  REST / JSON (/api/v1/*)
        ▼
FastAPI (backend/app/)
        │  SQLAlchemy 2.0 ORM (portable SQL only)
        ▼
SQLite (dev)  │  PostgreSQL (prod-ready via DATABASE_URL)
```

- **Frontend (`frontend/`)**: Vite, React 18, TypeScript (strict mode), and Tailwind CSS. Communicates exclusively with the FastAPI REST API (proxied via `/api` in local dev).
- **Backend (`backend/`)**: FastAPI application factory in `app/main.py`, typed settings in `app/core/config.py`, and database metadata/session management in `app/db/`.
- **Database Portability**: All service queries must use SQLAlchemy ORM / Core expressions that behave identically on SQLite and PostgreSQL. No SQLite-only SQL syntax or functions in services. `app/db/base.py` defines an explicit SQLAlchemy `NAMING_CONVENTION` for predictable cross-database Alembic constraint names.

## Data Extensibility (`user_id`)

M1 operates as a single-user local profile (`settings.default_user_id`, default `"local-commander"`). Core domain tables added in later milestones must include a `user_id` column so future multi-user support can be layered in without destructive schema rewrites.

## Authoritative Backend Progression & XP Idempotency

- All XP awards, levels, streaks, and achievements are computed strictly on the backend. The frontend renders server-authoritative values and never calculates or submits XP totals.
- Mission completion endpoints must be **idempotent**: completion award records must enforce a database-level unique constraint so duplicate requests, retries, or double-clicks can never award XP more than once.

## Migrations

Schema changes are managed with Alembic (`backend/alembic/`), reading `DATABASE_URL` dynamically from `app.core.config.settings`. `render_as_batch` is enabled only when targeting SQLite URLs so PostgreSQL migrations run natively.

```bash
cd backend
alembic revision --autogenerate -m "describe change"
alembic upgrade head
```

## UI Design System

- Aesthetic: Retro-futuristic spacecraft command terminal with modern editorial precision — no generic SaaS cards, no neon overload, and no purple gradient blobs.
- Palette tokens (defined in `frontend/src/index.css` and mirrored in `frontend/tailwind.config.ts`):
  - `--bg-space: #080B18`
  - `--bg-navy: #11172B`
  - `--bg-panel: #191D38`
  - `--accent-violet: #9166F5`
  - `--accent-lavender: #B28AFF`
  - `--accent-cyan: #65DDF5`
  - `--text-primary: #E6E9FF`
  - `--text-muted: #8992B5`
- Typography: `Space Grotesk` (headings), `Inter` (body), `JetBrains Mono` (numbers, IDs, coordinates, logs with `tabular-nums`).
- Surfaces: Crisp `1px` borders (`rgba(137, 146, 181, 0.16)`), corner reticle brackets on primary panels, minimal border radius (`2px–6px`), subtle hover glows, and full respect for `prefers-reduced-motion`.

## M1 Non-Goals

Explicitly out of scope for M1:
- 3D / Three.js rendering
- GitHub API sync
- Multi-user authentication / authorization
