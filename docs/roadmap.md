# WAYPOINT — Realignment & 8-Phase Roadmap

Incremental, non-destructive plan for evolving **WAYPOINT** from its completed M1 foundation into an immersive spacecraft command-centre experience while preserving all working backend logic, database integrity, and automated tests.

## Completed Baseline (M1 — Preserved)

The following are already implemented, verified, and protected from destructive rewrites:
- FastAPI backend (`backend/app/`) with typed Pydantic v2 schemas and portable SQLAlchemy 2.0 services.
- 6 migrated SQLAlchemy models (`user_profiles`, `projects`, `missions`, `xp_transactions`, `achievements`, `notes`), all carrying indexed `user_id`.
- Initial Alembic migration (`bf8fcc6c247a_initial_m1_schema.py`) and idempotent seeder (`CheckoutGuard`, `FinFlow`, `Waypoint Core`).
- Live REST APIs: `GET /api/v1/health`, `GET /api/v1/profile`, `GET/PATCH /api/v1/projects`, `GET/POST/PATCH/DELETE /api/v1/missions`, `POST /api/v1/missions/{id}/complete`.
- Concurrency-safe, DB-enforced idempotent XP completion (`uq_xp_transactions_user_mission_reason`).
- 10 passing pytest tests across 4 suites (`ruff check .` clean).
- Functional React 18 + TypeScript + Tailwind frontend with `CommandDeckView`, `MissionsView`, and interactive 2D SVG `GalaxyMapView` + Planet Inspector (`npm run build` clean).

---

## Execution Phases

### Phase 1 — Specification & Documentation Realignment *(Current)*
- **Goal**: Lock in the updated WAYPOINT vision, 3D-with-2D-fallback guardrails, 9 sectors, and design language before changing any code.
- **Deliverables**:
  - Updated `AGENTS.md` and `docs/architecture.md`.
  - New `docs/design-system.md` and `docs/roadmap.md`.
- **DB / Deps**: None.
- **Gate**: Docs-only diff confirmed via `git status --short`; no code or dependency mutations.

### Phase 2 — Frontend Foundation & Design System v2
- **Goal**: Prepare clean client architecture and upgraded holographic/ASCII/pixel-art styling without breaking any existing views.
- **Deliverables**:
  - Extract workspace data & mutations from `App.tsx` into modular providers (`WorkspaceProvider`, `PreferencesProvider`, `SoundProvider`, `CommandPaletteProvider`).
  - Introduce URL routing (`react-router-dom`) for all 9 sectors + planet deep-linking.
  - Upgrade `index.css`, `tailwind.config.ts`, and `ReticlePanel` variants (holographic glass, subtle scanlines, ASCII frame headers, pixel-art insignia helpers).
  - Fix stale `placeholder: true` (`STBY`) flag on `galaxy-map` in navigation metadata.
- **Deps**: `react-router-dom`, `framer-motion` (wrapped in `<MotionConfig reducedMotion="user">`).
- **Gate**: `npm run build` clean; existing Command Deck, Mission Control, and Galaxy Map flows unchanged in behavior.

### Phase 3 — Spacecraft OS Shell, Boot Sequence & Command Palette
- **Goal**: Replace generic admin chrome with a cohesive, mature WAYPOINT spacecraft OS shell.
- **Deliverables**:
  - Non-generic orbital navigation rail / sector dock, persistent atmospheric backdrop layer, coordinate HUD top bar, mobile drawer/bottom bar.
  - Skippable cinematic boot sequence (session-once + manual replay, `Skip` / `Esc`, bypassed under `prefers-reduced-motion`).
  - Global keyboard command palette (`Ctrl/Cmd+K`) for sector jumps, planet focus, mission dispatch, sound/render-mode toggles.
  - Connected page transitions (`framer-motion`) and native Web Audio synthesized UI SFX engine.
- **DB**: None.
- **Gate**: `npm run build` clean; keyboard navigation & reduced-motion bypass verified.

### Phase 4 — Visual Redesign of Existing Functional Pages
- **Goal**: Elevate the 3 live sectors to the new WAYPOINT visual standard while preserving 100% of existing API workflows.
- **Deliverables**:
  - **Command Deck**: Hero bridge HUD, authoritative progression core with rank insignia, planetary overview deck, quick mission uplink, active mission queue.
  - **Mission Control**: Tactical flight-deck console preserving live filters, inline edit, two-step delete, and `already_awarded` / `xp_delta` badges.
  - **Galaxy Map (2D)**: Polished interactive SVG schematic + Planet Inspector serving as both a high-craft view and the permanent 2D fallback.
- **DB**: None.
- **Gate**: `npm run build` clean + backend regression `ruff check .` & `pytest`.

### Phase 5 — Gamification Upgrade, Research Lab & Activity Logs
- **Goal**: Activate the existing `achievements` and `notes` tables, implement real streaks, and expose the audit stream.
- **Deliverables**:
  - **Backend**:
    - Additive Alembic migration adding `last_active_date` and `preferences_json` to `user_profiles`.
    - Authoritative streak calculation + idempotent achievement unlock engine inside `complete_mission` (using `uq_achievements_user_code`).
    - Endpoints: `GET /api/v1/achievements`, `PATCH /api/v1/profile`, `GET/POST/PATCH/DELETE /api/v1/notes`, `GET /api/v1/activity`.
  - **Frontend**:
    - **Research Lab / Archive** view (notes CRUD, tags, project filtering).
    - **Achievements / Expedition Records** view (rank ladder, pixel-art commendation badges, unlock timestamps).
    - **Activity Logs** view (chronological monospace/ASCII ledger of XP transactions and mission completions).
- **Gate**: New pytest tests (streaks, idempotent achievement unlocks, notes CRUD, activity feed, Alembic upgrade/downgrade smoke test) + `ruff check .` + `npm run build`.

### Phase 6 — Communications Array, Diagnostics, Settings & Companion
- **Goal**: Complete all 9 sectors plus optional personality touches.
- **Deliverables**:
  - **Communications Array** *(local tactical transmission/pinboard module)*: Additive Alembic migration adding `dispatches` table + CRUD API + tactical comms view.
  - **System Diagnostics**: `GET /api/v1/diagnostics` (DB dialect, Alembic revision, table counts) + frontend console (API latency probe, WebGL capability check, motion/render mode readout).
  - **System Settings**: Callsign/role update (`PATCH /api/v1/profile`), audio toggle/volume, motion preference, render mode (`Auto / 3D / 2D Fallback`), boot replay, companion toggle.
  - **Optional Companion & Easter Eggs**: Toggleable minimalist ASCII/pixel-art spacecraft companion offering contextual mission commentary + hidden command palette Easter eggs.
- **Gate**: Backend tests + `ruff check .` + `npm run build`.

### Phase 7 — 3D Spacecraft Environment & Interactive 3D Galaxy Map
- **Goal**: Deliver cinematic 3D presence without compromising performance, stability, or accessibility.
- **Deps (React 18–Compatible)**: `three`, `@types/three`, `@react-three/fiber@^8`, `@react-three/drei@^9`.
- **Deliverables**:
  - Lazy-loaded Vite `manualChunks` 3D bundle + `WebGLErrorBoundary`.
  - Ambient deep-space orbital station / spacecraft observation viewport behind the Command Deck (procedural starfield, rim-lit geometry, pointer parallax).
  - Interactive 3D planetary system for Galaxy Map (`CheckoutGuard`, `FinFlow`, `Waypoint Core`, future planets) with orbital rings synced to `progress_pct`, status-coded atmospheres, smooth damped camera flight onto selected planets, shared Planet Inspector drawer, and 1-click toggle to the 2D SVG fallback.
  - Automatic 2D fallback under `prefers-reduced-motion: reduce`, explicit 2D mode, or WebGL unavailability/context loss.
- **Gate**: `npm run build` clean (separate 3D chunk verified); 2D fallback & reduced-motion paths verified.

### Phase 8 — End-to-End Verification, Performance & Deployment Readiness
- **Goal**: Harden quality, accessibility, and production deployment readiness.
- **Deliverables**:
  - Full backend regression (`ruff`, `pytest`, Alembic upgrade/downgrade).
  - Frontend automated tests (Vitest + Testing Library for critical flows and 2D fallback) + updated `.github/workflows/ci.yml`.
  - Performance, bundle-size, keyboard navigation, and PostgreSQL compatibility audit.
  - `docs/deployment.md` covering PostgreSQL `DATABASE_URL`, static frontend build, and FastAPI hosting.
- **Gate**: Green CI across all checks.

---

## Post-Phase-7 Backlog (Explicitly Deferred)
- **Live GitHub API Sync**: Optional repository/commit/PR telemetry ingestion into Communications Array or planets.
- **Multi-User Authentication**: Layering auth onto the existing indexed `user_id` columns if WAYPOINT expands beyond single-user local usage.
