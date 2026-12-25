# AGENTS.md — WAYPOINT Command Centre

Repository guidelines and non-negotiable constraints for agents and contributors working inside `waypoint-command-centre`.

## Core Rules

1. **Product**: **WAYPOINT** — Personal Command Centre (single-user local profile with an indexed `user_id` column on core tables for future multi-user extensibility). **Do not rename WAYPOINT to ORBITAL** — ORBITAL is a separate visual identity for the user's GitHub profile, while WAYPOINT is an independent software project.
2. **Architecture**: React + TypeScript talks to FastAPI REST API -> SQLAlchemy 2.0 ORM -> SQLite (dev) / PostgreSQL-ready (prod). No SQLite-only SQL in services. Preserve all existing tested M1 endpoints, SQLAlchemy models, Alembic migrations, and functional views without destructive rewrites.
3. **Authoritative XP & Gamification**: All XP awards, levels, streaks, and achievements are calculated strictly on the backend. Mission completion (`uq_xp_transactions_user_mission_reason`) and achievement unlocks (`uq_achievements_user_code`) must remain idempotent via database unique constraints so double-clicks, retries, or concurrent requests never duplicate awards.
4. **UI Design System**: Mature, cinematic spacecraft command-centre experience combining AAA sci-fi game environments, holographic interfaces, retro-futuristic ASCII/technical telemetry, disciplined pixel-art details, and editorial precision. No generic SaaS cards, no neon overload, no purple gradient blobs, and no childish styling.
   - Tokens:
     - `--bg-space: #080B18`
     - `--bg-navy: #11172B`
     - `--bg-panel: #191D38`
     - `--accent-violet: #9166F5`
     - `--accent-lavender: #B28AFF`
     - `--accent-cyan: #65DDF5`
     - `--text-primary: #E6E9FF`
     - `--text-muted: #8992B5`
   - Fonts: `Space Grotesk` (headings), `Inter` (body), `JetBrains Mono` (numbers, IDs, coordinates, logs with `tabular-nums`).
   - Surfaces: Crisp `1px` borders (`rgba(137, 146, 181, 0.16)`), corner reticle brackets on primary panels, minimal border radius (`2px–6px`), subtle hover glows, and layered holographic telemetry framing.
   - Accessibility & Preferences: Always respect `prefers-reduced-motion`, support sound/motion toggles, keep keyboard command palette and navigation accessible, and provide full 2D fallbacks for every 3D experience. See `docs/design-system.md`.
5. **Scope & Milestone Boundaries**:
   - **M1 is complete** (repository scaffold, SQLAlchemy 2.0 models, initial Alembic migration, idempotent seed, health/profile/projects/missions APIs, idempotent mission completion XP, Command Deck, Mission Control, interactive 2D SVG Galaxy Map & Planet Inspector, and 10 passing backend tests).
   - **3D / Three.js Exception (Phase 7 Only)**: The M1-only 3D restriction is lifted strictly for **Phase 7** of `docs/roadmap.md`. Phase 7 may introduce `three`, `@react-three/fiber` v8 (React 18–compatible), and `@react-three/drei` v9 **only** with lazy-loaded separate Vite chunks, a `WebGLErrorBoundary`, `prefers-reduced-motion` bypass, and mandatory 2D fallbacks (preserving the existing 2D SVG Galaxy Map).
   - **Communications Array (#6)**: Local tactical transmission/pinboard module backed by SQLite/PostgreSQL.
   - **Deferred / Out of Scope**: Live GitHub API sync is deferred to a post-Phase-7 milestone. Multi-user authentication/authorization remains out of scope for the current roadmap.
   - Keep all changes incremental, phase-scoped, and non-destructive.
6. **Verification**: Always run `ruff` and `pytest` for backend changes, and `npm run build` for frontend changes.

## Repository Layout

```text
waypoint-command-centre/
├── frontend/                  # Vite + React 18 + TypeScript + Tailwind CSS
├── backend/                   # FastAPI + SQLAlchemy 2.0 + Alembic + pytest + httpx + ruff
├── docs/
│   ├── architecture.md        # System architecture, M1 baseline & Phase 7 3D guardrails
│   ├── design-system.md       # Visual language, tokens, holographic/ASCII/pixel-art specs
│   └── roadmap.md             # 8-phase incremental realignment & migration plan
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
