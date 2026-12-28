# WAYPOINT — Architecture Overview

**WAYPOINT** is an independent, single-user Personal Command Centre designed as a realistic, cinematic exploration-vessel experience backed by a portable, PostgreSQL-ready FastAPI REST API.

> **Identity Rule**: WAYPOINT is strictly independent and must never be renamed to ORBITAL (ORBITAL is a separate GitHub profile identity).

## System Topology

```text
React 18 + TypeScript + Vite 6 (frontend/)
  ├── Root-Level Persistent 3D Spacecraft Canvas (lazy-loaded, separate Vite chunk)
  │     ├── Modular Room Architecture (lazy-loaded & culled inactive environments)
  │     ├── Dedicated Cinematic Camera Director (characterless 3rd-person, corridors, elevators, exterior)
  │     ├── Spatial Navigation Graph (5 decks, 15 rooms, atrium, hangar, exterior)
  │     └── Isolated High-Frequency 3D State Store (kept outside React application context)
  ├── Minimal Contextual HUD & Physical-Console 2D Interfaces (all existing views preserved)
  ├── Keyboard Command Palette (Ctrl/Cmd+K instant navigation) & Skippable Boot Sequence
  ├── Environmental Machinery / Ventilation Audio & Preferences (Web Audio API)
  ├── WebGLErrorBoundary ──► Complete 2D Fallback (equivalent functionality + 2D SVG Galaxy Map)
  └── Retained API Client (src/lib/api.ts) & Workspace Logic
        │
        │  REST / JSON (/api/v1/*)
        ▼
FastAPI (backend/app/)
        │  SQLAlchemy 2.0 ORM (portable SQL only)
        ▼
SQLite (dev)  │  PostgreSQL (prod-ready via DATABASE_URL)
```

- **Backend (`backend/`)**: FastAPI application factory in `app/main.py`, typed settings in `app/core/config.py`, SQLAlchemy 2.0 session/metadata in `app/db/`, Pydantic v2 schemas in `app/schemas/`, portable domain services in `app/services/`, and versioned REST routers in `app/api/v1/`.
- **Database Portability**: All service queries use SQLAlchemy ORM / Core expressions that behave identically on SQLite and PostgreSQL. Zero SQLite-only SQL syntax or functions in services. `app/db/base_class.py` defines an explicit `NAMING_CONVENTION` for predictable cross-database Alembic constraint names.
- **Frontend (`frontend/`)**: Vite 6, React 18.3.1, TypeScript 5.6 (strict mode), Tailwind CSS 3.4, React Router v6, Framer Motion 11, Three.js `0.170.0`, `@react-three/fiber` v8 (`8.17.10`), and `@react-three/drei` v9 (`9.120.4`). Dev server proxies `/api` to `http://127.0.0.1:8000`.

---

## Preserved Backend Baseline (Untouched)

The entire backend is stable, decoupled from frontend presentation, and protected from destructive changes.

### Data Models (`backend/app/models/` — 7 Tables)
All core tables include an indexed `user_id` column (default `"local-commander"`) for future multi-user extensibility:
- `user_profiles` (`UserProfile`): unique `user_id`, `callsign`, `role_title`, `current_streak`, `longest_streak`, `last_active_date` (nullable `Date`), `preferences_json` (`JSON`, default `{}`), timestamps.
- `projects` (`Project`): orbital project planets (`slug`, `name`, `subtitle`, `status`, `progress_pct` 0–100 check, `UniqueConstraint(user_id, slug)`). Seeded idempotently via `python -m app.db.seed`: `CheckoutGuard` ("Reliability Station", 60%), `FinFlow` ("Financial Systems", 40%), `Waypoint Core` ("Command Infrastructure", 25%).
- `missions` (`Mission`): tasks linked optionally to `projects.id` (`ON DELETE SET NULL`), `title`, `category`, `priority`, `xp_reward`, `status`, `completed_at`, timestamps.
- `xp_transactions` (`XpTransaction`): immutable XP ledger with nullable `mission_id` FK (`ON DELETE SET NULL`) and `UniqueConstraint("user_id", "mission_id", "reason", name="uq_xp_transactions_user_mission_reason")`.
- `achievements` (`Achievement`): unlock records with `UniqueConstraint("user_id", "code", name="uq_achievements_user_code")`.
- `notes` (`Note`): research/archive records with optional `project_id` FK (`ON DELETE SET NULL`), `title`, `body`, and portable `JSON` `tags_json`.
- `dispatches` (`Dispatch`): local tactical transmissions/pinboard records with optional `project_id` FK (`ON DELETE SET NULL`), `title`, `body`, `channel`, `pinned` (`Boolean`, default `false`), timestamps.

### Alembic Migration Chain (3 Revisions)
Current head (and local `backend/waypoint.db` revision): `eae4a2d2f85b`.
1. `bf8fcc6c247a_initial_m1_schema.py` — creates `achievements`, `projects`, `user_profiles`, `missions`, `notes`, `xp_transactions`.
2. `440e622688a6_add_profile_streak_date_and_preferences.py` — adds `last_active_date` and `preferences_json` to `user_profiles`.
3. `eae4a2d2f85b_add_dispatches_table.py` — creates `dispatches`.

### Live REST Endpoints (21 Routes under `/api/v1`)
- `GET /api/v1/health` — service health check.
- `GET /api/v1/profile` — authoritative `user_id`, `callsign`, `role_title`, `total_xp` (summed from `xp_transactions`), `level`, `current_streak`, `longest_streak`, `last_active_date`, `preferences_json`, `completed_missions`, `total_missions`.
- `PATCH /api/v1/profile` — update `callsign`, `role_title`, `preferences_json`.
- `GET /api/v1/projects` — list stored/seeded projects.
- `PATCH /api/v1/projects/{project_id}` — update `status` (`active|paused|completed|archived`) and/or `progress_pct` (0–100).
- `GET /api/v1/missions` — list missions with optional `status` and `project_id` filters.
- `POST /api/v1/missions` — create mission with Pydantic validation.
- `PATCH /api/v1/missions/{mission_id}` — partial update (supports `project_id: null` unassignment).
- `DELETE /api/v1/missions/{mission_id}` — delete mission (`204`), preserving `xp_transactions` ledger rows (`mission_id` set to `NULL`).
- `POST /api/v1/missions/{mission_id}/complete` — idempotent completion awarding XP once, updating streak counters, evaluating 9 achievements, returning `already_awarded`, `xp_delta`, `total_xp`, `level`, `newly_unlocked_achievements`.
- `GET /api/v1/achievements` — list all 9 achievement definitions merged with unlock status and `unlocked_at`.
- `GET /api/v1/activity` — unified chronological ledger (`xp_award`, `mission_completed`, `achievement_unlocked`) with optional `limit` and `kind` filters.
- `GET /api/v1/notes` — list research notes with optional `project_id`, `q` search, and `tag` filters.
- `POST /api/v1/notes` — create research note.
- `PATCH /api/v1/notes/{note_id}` — update research note.
- `DELETE /api/v1/notes/{note_id}` — delete research note (`204`).
- `GET /api/v1/dispatches` — list local transmissions (pinned first) with optional `project_id`, `pinned`, and `channel` filters.
- `POST /api/v1/dispatches` — create dispatch.
- `PATCH /api/v1/dispatches/{dispatch_id}` — update dispatch (including pin toggle).
- `DELETE /api/v1/dispatches/{dispatch_id}` — delete dispatch (`204`).
- `GET /api/v1/diagnostics` — service status, `app_env`, `db_dialect`, `alembic_revision`, and row counts across all 7 tables.

### Authoritative Backend Progression & Idempotency
- All XP awards, levels (`max(total_xp, 0) // 100 + 1`), streak transitions (same-day, consecutive-day, gap-reset), and achievement unlocks (9 catalog entries) are computed strictly on the backend.
- Idempotency is enforced at the database layer via `uq_xp_transactions_user_mission_reason` and `uq_achievements_user_code` with nested savepoint `IntegrityError` handling, verified by **17 passing pytest tests** across 6 test modules.

---

## Approved Five-Deck Vessel Architecture

WAYPOINT is structured as an exploration vessel with:
- A **central spine** linking major deck hubs and transit corridors.
- A **multi-level Observation Atrium** providing vertical visual continuity and spatial orientation across upper decks.
- A **large rear Hangar** with docking facilities.
- A **sleek exploration-vessel exterior** accessible via exterior camera exploration.
- **No visible crew or AI companion** anywhere aboard the vessel.

### Decks and Rooms (5 Decks, 15 Rooms)

| Deck | Designation | Rooms |
| :--- | :--- | :--- |
| **Deck 01** | **Command** | **Command Bridge**, **Captain's Station**, **Observation Lounge** |
| **Deck 02** | **Navigation & Exploration** | **Navigation Chamber**, **Stellar Observatory**, **Expedition Room** |
| **Deck 03** | **Operations & Science** | **Mission Operations**, **Research Laboratory**, **Analysis Room** |
| **Deck 04** | **Engineering & Communications** | **Engineering Core**, **Communications Centre**, **Maintenance Bay** |
| **Deck 05** | **Archives & Personnel** | **Ship Archives**, **Achievement Gallery**, **Configuration Room** |

*Additional Vessel Zones*: **Central Spine**, **Multi-Level Observation Atrium**, **Rear Hangar & Docking Facilities**, and **Vessel Exterior**.

### Logical Spatial Navigation Graph

Room-to-room connectivity is modeled as a **logical navigation graph**, rather than assuming every room must be physically stacked directly on top of another:
- **Nodes** represent navigable destinations (`roomId`, `deckId`, human label, optional URL route binding, camera anchor pose, console focus pose, ambient audio profile, lighting preset, and lazy-load module reference).
- **Edges** represent valid physical or logical transitions:
  - `corridor-door` — walkable corridor segments terminating at interactive mechanical sliding doors.
  - `elevator` — physical inter-deck elevator transit linking central spine elevator lobbies across Decks 01–05.
  - `atrium-link` — sightline/walkway connections framing the multi-level Observation Atrium.
  - `exterior-transition` — viewport/airlock/hangar transitions to and from the rear Hangar, docking facilities, and exterior exploration rig.
- **Instant Fast Travel**: The keyboard command palette (`Ctrl/Cmd+K`) can resolve directly to any node in the graph, bypassing intermediate corridor traversal when speed is preferred.

### Mapping Existing Functional Routes to Vessel Consoles

Every existing URL route and backend-backed capability remains intact and reachable both inside the 3D vessel (via physical consoles and contextual 2D interfaces) and in the complete 2D fallback:

| Existing Route | Functional Domain | Primary Vessel Location(s) |
| :--- | :--- | :--- |
| `/` | Command Deck (overview, XP, projects, quick mission add) | Deck 01 — Command Bridge / Captain's Station |
| `/missions` | Mission Control (CRUD, filters, idempotent completion) | Deck 03 — Mission Operations |
| `/galaxy` | Galaxy Map & Planet Inspector (`?planet=<slug>`) | Deck 02 — Navigation Chamber / Stellar Observatory *(2D SVG fallback preserved)* |
| `/research` | Research Lab / Notes archive (CRUD, search, tags) | Deck 03 — Research Laboratory / Analysis Room |
| `/achievements` | Achievements & streak progression records | Deck 05 — Achievement Gallery |
| `/comms` | Communications Array (local `dispatches` pinboard) | Deck 04 — Communications Centre |
| `/logs` | Activity Logs (XP, mission, achievement ledger) | Deck 05 — Ship Archives |
| `/diagnostics` | System Diagnostics (API, DB, Alembic, WebGL readout) | Deck 04 — Engineering Core / Maintenance Bay |
| `/settings` | System Settings (profile, audio, motion, render mode, boot) | Deck 05 — Configuration Room |

*Supporting architectural rooms* (**Observation Lounge**, **Expedition Room**, **Analysis Room**, **Maintenance Bay**, **Observation Atrium**, **Rear Hangar & Docking Facilities**, and **Vessel Exterior**) extend the physical world, spatial framing, and future contextual views without requiring backend schema changes.

---

## Target Frontend 3D & Performance Architecture Principles

These ten principles govern the 11-stage spacecraft redesign:

1. **One Persistent, Lazily Loaded Root-Level 3D Canvas**: Mount a single `<Canvas>` at the application shell level behind `WebGLErrorBoundary` and render-mode gating. Replace the legacy two-canvas split (`AmbientBackdrop` + `GalaxyMap3DScene`) so navigating between rooms, decks, and the Galaxy Map never destroys and recreates the WebGL context.
2. **Modular Room Architecture**: Build every room as an isolated module consuming shared architectural kits (brushed titanium, graphite bulkheads, reinforced glass, lighting rigs, console frames) rather than a monolithic scene file.
3. **Spatial Navigation Graph with Deck & Room Metadata**: Drive all door interactions, corridor routing, elevator stops, URL syncing, HUD locators, and `Ctrl/Cmd+K` fast-travel commands from one declarative graph covering Decks 01–05, all 15 rooms, the Observation Atrium, the rear Hangar, and the Exterior.
4. **Dedicated Cinematic Camera Director**: Centralize camera choreography inside a dedicated R3F controller supporting characterless third-person framing, subtle mouse look/parallax, walkable corridor movement, mechanical door transit, physical elevator motion, console focus shots, and exterior spacecraft exploration — with instant snapping when reduced motion is active.
5. **Separation of High-Frequency 3D State from React Application State**: Keep per-frame transforms, animation progress, door open/close factors, elevator cabin height, hover targets, and room culling outside ordinary React Context (`WorkspaceContext` / `PreferencesContext`) using refs or a lightweight imperative external store subscribed inside `useFrame`.
6. **Lazy Loading & Culling of Inactive Environments**: Load room geometry/assets on demand and unmount or cull inactive rooms beyond the current room and its immediate corridor/atrium neighbors to protect GPU memory and frame rate. Maintain Vite `manualChunks` and `preload-helper` isolation so 2D and reduced-motion users never eagerly download Three.js chunks.
7. **Retention of Existing API & Workspace Logic**: Keep `frontend/src/lib/api.ts`, authoritative backend data contracts, and core workspace/preferences/sound behaviors intact. Note: syncing UI preferences to `user_profiles.preferences_json` (currently `localStorage`-only) remains a clean incremental enhancement compatible with the existing `PATCH /api/v1/profile` endpoint.
8. **Complete 2D Fallback with Equivalent Functionality**: Preserve `renderMode: "auto" | "3d" | "2d"`, `prefers-reduced-motion` detection + override, and `WebGLErrorBoundary` context-loss recovery. In 2D mode, users get full access to every deck/room route and all backend-backed workflows — including the preserved interactive 2D SVG Galaxy Map & Planet Inspector — with zero WebGL requirement.
9. **React 18 & R3F v8 Compatibility**: Remain pinned to **React 18.3.x**, **`@react-three/fiber` v8**, **`@react-three/drei` v9**, and **`three` 0.170.x**. Do not introduce React 19–only packages.
10. **No Unnecessary Dependency Upgrades**: Reuse installed libraries wherever sufficient; add new packages only when strictly justified by a specific redesign stage (for example, post-processing or testing tools in their dedicated stages).

---

## Current Codebase Transition Note

The repository currently contains the earlier Phase 1–7 frontend implementation (which uses a traditional left-sidebar/topbar layout, two separate `<Canvas>` components, violet/cyan dashboard styling, and a toggleable `ShipCompanion` widget). During **Stage 1 (Design Lock)**, no source files are modified. Starting in **Stage 2**, the frontend will migrate incrementally toward the single-canvas five-deck architecture defined above while keeping `backend/` untouched.

## Deferred & Out-of-Scope Items

- **Live GitHub API Sync**: Deferred beyond the current 11-stage spacecraft redesign.
- **Multi-User Authentication / Authorization**: Out of scope for the current roadmap (database schema retains indexed `user_id` columns for future readiness).
