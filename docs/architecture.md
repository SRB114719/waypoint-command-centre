# WAYPOINT — Architecture Overview

**WAYPOINT** is an independent, single-user Personal Command Centre evolving from its completed M1 foundation into a cinematic, spacecraft-OS command experience with a portable, PostgreSQL-ready FastAPI backend.

> **Naming Note**: WAYPOINT is strictly independent and must never be renamed to ORBITAL (ORBITAL is a separate GitHub profile identity).

## System Topology

```text
React 18 + TypeScript (frontend/)
  ├── Spacecraft OS Shell, Router & Context Providers
  ├── Holographic HUD Views (9 Sectors) + Command Palette
  ├── Optional Web Audio SFX & Preferences (localStorage / backend)
  └── Lazy-Loaded 3D Layer (Phase 7) ──► Mandatory 2D Fallback (SVG / CSS)
        │
        │  REST / JSON (/api/v1/*)
        ▼
FastAPI (backend/app/)
        │  SQLAlchemy 2.0 ORM (portable SQL only)
        ▼
SQLite (dev)  │  PostgreSQL (prod-ready via DATABASE_URL)
```

- **Frontend (`frontend/`)**: Vite 6, React 18.3, TypeScript (strict mode), and Tailwind CSS 3.4. Communicates exclusively with the FastAPI REST API (proxied via `/api` in local dev).
- **Backend (`backend/`)**: FastAPI application factory in `app/main.py`, typed settings in `app/core/config.py`, SQLAlchemy 2.0 session/metadata in `app/db/`, Pydantic v2 schemas in `app/schemas/`, domain services in `app/services/`, and versioned REST routers in `app/api/v1/`.
- **Database Portability**: All service queries use SQLAlchemy ORM / Core expressions that behave identically on SQLite and PostgreSQL. Zero SQLite-only SQL syntax or functions in services. `app/db/base_class.py` defines an explicit `NAMING_CONVENTION` for predictable cross-database Alembic constraint names.

## Completed M1 Baseline (Preserved Intact)

### Data Models (`backend/app/models/`)
All core tables include an indexed `user_id` column (default `"local-commander"`) for future multi-user extensibility:
- `user_profiles` (`UserProfile`): callsign, role title, streak counters, timestamps.
- `projects` (`Project`): orbital project planets (`slug`, `name`, `subtitle`, `status`, `progress_pct` 0–100 check, unique `(user_id, slug)`).
- `missions` (`Mission`): tasks linked optionally to `projects.id` (`SET NULL`), priority, category, `xp_reward`, status, `completed_at`.
- `xp_transactions` (`XpTransaction`): immutable XP ledger with `UniqueConstraint("user_id", "mission_id", "reason", name="uq_xp_transactions_user_mission_reason")`.
- `achievements` (`Achievement`): unlock records with `UniqueConstraint("user_id", "code", name="uq_achievements_user_code")`.
- `notes` (`Note`): research archive model with optional `project_id` FK and portable `JSON` `tags_json`.

### Live REST Endpoints (`/api/v1`)
- `GET /api/v1/health` — service health check.
- `GET /api/v1/profile` — authoritative `user_id`, `total_xp` (summed from `xp_transactions`), `level`, `current_streak`, `completed_missions`, `total_missions`.
- `GET /api/v1/projects` — list project planets (`CheckoutGuard`, `FinFlow`, `Waypoint Core` seeded idempotently via `python -m app.db.seed`).
- `PATCH /api/v1/projects/{project_id}` — update `status` and `progress_pct` (0–100).
- `GET /api/v1/missions` — list missions with optional `status` and `project_id` filters.
- `POST /api/v1/missions` — create mission with Pydantic validation.
- `PATCH /api/v1/missions/{mission_id}` — partial update (supports `project_id: null` unassignment).
- `DELETE /api/v1/missions/{mission_id}` — delete mission while preserving `xp_transactions` ledger rows (`mission_id` set to `NULL`).
- `POST /api/v1/missions/{mission_id}/complete` — idempotent completion awarding XP once (`already_awarded`, `xp_delta`, `total_xp`, `level`) with bounded lock-retry handling.

### Existing Frontend Views
- `CommandDeckView` (`Command Deck`) — briefing header, authoritative progression core, project planets, quick-add mission form, today's mission queue.
- `MissionsView` (`Mission Control`) — filterable task list, create form, inline edit, two-step delete, completion/idempotency verification badges.
- `GalaxyMapView` (`Galaxy Map`) — interactive 2D SVG orbital schematic with keyboard-accessible nodes and Planet Inspector (becomes the permanent 2D fallback in Phase 7).

## Authoritative Backend Progression & Idempotency

- All XP awards, levels (`total_xp // 100 + 1`), streaks, and achievement unlocks are computed strictly on the backend. The frontend never calculates or submits authoritative totals.
- Completion idempotency is enforced at the database layer via `uq_xp_transactions_user_mission_reason` + `IntegrityError` rollback.
- Future achievement unlocks (Phase 5) must follow the same pattern using `uq_achievements_user_code`.

## Planned 9 Application Sectors

1. **Command Deck** *(live — redesign in Phase 4, 3D backdrop in Phase 7)*
2. **Mission Control** *(live — redesign in Phase 4)*
3. **Galaxy Map** *(live 2D SVG — redesign in Phase 4, 3D view + 2D fallback in Phase 7)*
4. **Research Lab / Archive** *(Phase 5 — backed by existing `notes` model)*
5. **Achievements / Expedition Records** *(Phase 5 — backed by existing `achievements` model + streak engine)*
6. **Communications Array** *(Phase 6 — local tactical transmission/pinboard module stored in SQLite/PostgreSQL)*
7. **Activity Logs** *(Phase 5 — read-only ledger stream over `xp_transactions` & `missions`)*
8. **System Diagnostics** *(Phase 6 — `GET /api/v1/diagnostics` + client WebGL/FPS/motion readout)*
9. **System Settings** *(Phase 6 — `PATCH /api/v1/profile` + UI preferences for sound, motion, 2D/3D render mode, boot replay, companion toggle)*

## Evolving Frontend Architecture (Phases 2–7)

- **State & Routing**: Extract workspace data/mutations out of `App.tsx` into modular React Context providers (`WorkspaceProvider`, `PreferencesProvider`, `SoundProvider`, `CommandPaletteProvider`) paired with URL-based routing for all 9 sectors and deep-linking (e.g. planet inspection).
- **Motion & Transitions**: Use `framer-motion` wrapped in `<MotionConfig reducedMotion="user">` for connected sector transitions and skippable boot sequence.
- **Audio**: Native Web Audio API synthesized micro-SFX (zero external audio asset bloat, toggleable and muted/respectful via preferences).
- **Design System**: Documented in [design-system.md](file:///c:/Users/shravani/Desktop/waypoint-command-centre/docs/design-system.md).

## Planned Additive Database Migrations

All future migrations remain strictly additive and cross-DB compatible (Alembic reads `DATABASE_URL` dynamically; `render_as_batch` is active only on SQLite):
- **Phase 5**: Add `last_active_date` (nullable `Date`) and `preferences_json` (`JSON`, default `{}`) to `user_profiles`.
- **Phase 6**: Add `dispatches` table (indexed `user_id`, nullable `project_id` FK, title, body, category, pinned flag, timestamps) for the local Communications Array module.

```bash
cd backend
alembic revision --autogenerate -m "describe change"
alembic upgrade head
```

## Phase 7 3D Architecture Guardrails

The M1-only 3D restriction is lifted strictly for **Phase 7** under these non-negotiable constraints:
- **Stack (React 18 Compatible)**: `three`, `@types/three`, `@react-three/fiber` v8, `@react-three/drei` v9 (do **not** install R3F v9, which requires React 19).
- **Bundle Isolation**: All 3D scenes must be loaded via `React.lazy()` + `Suspense` and split into a dedicated Vite `manualChunks` bundle so 2D / reduced-motion users never download or initialize Three.js unnecessarily.
- **Fault Tolerance**: Wrap every WebGL canvas in a `WebGLErrorBoundary`. If WebGL is unavailable, crashes, or loses context, automatically degrade to the 2D fallback.
- **Mandatory 2D Fallbacks**: The existing 2D SVG `GalaxyMapView` and CSS/Canvas starfield remain first-class fallbacks accessible via a 1-click toggle and automatically engaged under `prefers-reduced-motion: reduce` or explicit `2D` render mode.
- **Camera & UX**: Smooth damped camera transitions onto selected planets; Planet Inspector UI remains shared between 3D and 2D modes.

## Deferred & Out-of-Scope Items

- **Live GitHub API Sync**: Deferred to a post-Phase-7 milestone.
- **Multi-User Authentication / Authorization**: Out of scope for the current 8-phase roadmap (schema retains `user_id` columns for future readiness).
