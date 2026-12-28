# AGENTS.md — WAYPOINT Command Centre

Repository guidelines and non-negotiable constraints for agents and contributors working inside `waypoint-command-centre`.

## Core Rules

1. **Product Identity**: **WAYPOINT** — Personal Command Centre (single-user local profile with an indexed `user_id` column on core tables for future multi-user extensibility). **Do not rename WAYPOINT to ORBITAL** — ORBITAL is a separate visual identity for the user's GitHub profile, while WAYPOINT is an independent software project.
   - Approved product experience: a sophisticated, cinematic, realistic exploration-vessel command centre with physical spacecraft architecture — not a conventional dashboard placed over a 3D background.
2. **Architecture & Preservation**: React 18 + TypeScript talks to FastAPI REST API -> SQLAlchemy 2.0 ORM -> SQLite (dev) / PostgreSQL-ready (prod). No SQLite-only SQL in services.
   - Preserve all existing tested backend functionality without destructive rewrites: **21 live REST endpoints** under `/api/v1`, **7 SQLAlchemy 2.0 models**, **3 Alembic migrations** (head `eae4a2d2f85b`), idempotent CLI seeder, and **17 passing pytest tests**.
   - Retain existing frontend API client (`frontend/src/lib/api.ts`) and core workspace, preferences, and sound logic. Keep **React 18** (`18.3.x`) compatible with **`@react-three/fiber` v8**, **`@react-three/drei` v9**, and **`three` (`0.170.x`)**. Do not perform unnecessary dependency upgrades (in particular, do not upgrade to R3F v9 or Drei v10 while on React 18).
3. **Authoritative XP & Gamification**: All XP awards, levels, streaks, and achievements are calculated strictly on the backend. Mission completion (`uq_xp_transactions_user_mission_reason`) and achievement unlocks (`uq_achievements_user_code`) must remain idempotent via database unique constraints so double-clicks, retries, or concurrent requests never duplicate awards.
4. **Visual Direction, Interaction & Accessibility**:
   - **Visual Direction** *(supersedes the previous purple/violet/cyan flat-panel dashboard, pixel-art, and companion specification)*:
     - Palette: **graphite, silver, icy blue, and white**.
     - Materials: industrial metallic construction, brushed titanium, and reinforced glass.
     - Lighting: realistic lighting, grounded shadows, and room-specific illumination.
     - Tone: grounded engineering realism with AAA cinematic presentation. Holograms are used sparingly and functionally.
     - Prohibited: **no generic dashboard aesthetic**, **no childish sci-fi styling**, **no excessive cyan borders**, **no neon/purple overload**, and **no visible crew or AI companion**.
   - **Typography**: `Space Grotesk` (headings/displays), `Inter` (body prose), `JetBrains Mono` (numbers, IDs, coordinates, logs with `tabular-nums`).
   - **Interaction Model**: characterless third-person cinematic camera; walkable corridors and interactive mechanical sliding doors; physical elevators between decks; smooth cinematic room transitions; keyboard command palette (`Ctrl/Cmd+K`) for instant navigation; physical consoles opening contextual 2D interfaces; minimal contextual HUD; skippable cinematic boot sequence; and environmental machinery and ventilation audio.
   - **3D & Performance Guardrails**:
     - Use **one persistent, lazily loaded root-level 3D canvas** (separate Vite `manualChunks` with zero eager 3D preloads in `dist/index.html` for 2D/reduced-motion users).
     - Use a modular room architecture with lazy loading and culling of inactive environments.
     - Separate high-frequency 3D state (camera transforms, doors, elevator motion, room visibility) from ordinary React application state.
     - Wrap WebGL rendering in `WebGLErrorBoundary` with graceful context-loss degradation.
   - **Accessibility & 2D Fallback**: Always respect `prefers-reduced-motion`, support sound/motion/render-mode preferences, keep keyboard command palette and console navigation accessible, and provide a **complete 2D fallback with equivalent functionality** (preserving the interactive 2D SVG Galaxy Map). See [docs/design-system.md](docs/design-system.md).
5. **Scope & Milestone Boundaries**:
   - **Preserved Functional Baseline**: Backend (7 SQLAlchemy models, 3 migrations at head `eae4a2d2f85b`, 21 REST routes, idempotent XP/streak/achievement engine, 17 passing backend tests) and functional frontend capabilities (projects, missions, XP, achievements, notes, communications, activity logs, diagnostics, preferences, and 2D SVG Galaxy Map & Planet Inspector).
   - **Approved Five-Deck Vessel Architecture**: **Deck 01 — Command**, **Deck 02 — Navigation & Exploration**, **Deck 03 — Operations & Science**, **Deck 04 — Engineering & Communications**, and **Deck 05 — Archives & Personnel** (15 rooms total, plus central spine, multi-level Observation Atrium, large rear hangar, and sleek exploration-vessel exterior). Do not collapse this into a three-deck structure. Room connectivity is defined as a logical spatial navigation graph. See [docs/architecture.md](docs/architecture.md).
   - **Redesign Roadmap**: Follow the **11-stage implementation roadmap** in [docs/roadmap.md](docs/roadmap.md). Stage 1 is Design Lock (documentation only); Stage 4 is the Visual Approval Checkpoint before scaling to remaining decks.
   - **Communications Centre / Array**: Local tactical transmission/pinboard module backed by the `dispatches` table in SQLite/PostgreSQL.
   - **Deferred / Out of Scope**: Live GitHub API sync and multi-user authentication/authorization remain deferred / out of scope.
   - Keep all changes incremental, stage-scoped, and non-destructive.
6. **Verification**: Always run `ruff` and `pytest` for backend changes, and `npm run build` for frontend changes.

## Repository Layout

```text
waypoint-command-centre/
├── frontend/                  # Vite 6 + React 18 + TypeScript + Tailwind CSS + R3F v8 / Drei v9 / Three 0.170
├── backend/                   # FastAPI + SQLAlchemy 2.0 + Alembic + pytest + httpx + ruff
├── docs/
│   ├── architecture.md        # System topology, preserved backend baseline, five-deck vessel & 3D architecture
│   ├── design-system.md       # Approved graphite/silver/icy-blue/white aesthetic, materials, lighting, rooms & UX
│   └── roadmap.md             # 11-stage spacecraft redesign roadmap & preserved baseline
├── .github/workflows/
│   └── ci.yml                 # CI for backend lint/test and frontend build
├── .gitignore
└── AGENTS.md
```

## Verification Commands

### Backend (from `backend/`)

```powershell
.\.venv\Scripts\ruff.exe check .
.\.venv\Scripts\pytest.exe
```

On POSIX / CI:

```bash
ruff check .
pytest
```

### Frontend (from `frontend/`)

```bash
npm run build
```
