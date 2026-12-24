# AGENTS.md — WAYPOINT Command Centre

Repository guidelines and non-negotiable constraints for agents and contributors working inside `waypoint-command-centre`.

## Core Rules

1. **Product**: WAYPOINT — Personal Command Centre (single-user local profile with a `user_id` column on core tables for future extensibility).
2. **Architecture**: React + TypeScript talks to FastAPI REST API -> SQLAlchemy ORM -> SQLite (dev) / PostgreSQL-ready (prod). No SQLite-only SQL in services.
3. **Authoritative XP**: All XP awards, levels, streaks, and achievements are calculated strictly on the backend. Mission completion must be idempotent using a database unique constraint on completion awards so double-clicks or repeated requests never duplicate XP.
4. **UI Design System**: Retro-futuristic spacecraft command terminal + modern editorial precision. No generic SaaS cards, no neon overload, no purple gradient blobs.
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
   - Surfaces: Crisp `1px` borders (`rgba(137, 146, 181, 0.16)`), corner reticle brackets on primary panels, minimal border radius (`2px–6px`), subtle hover glows. Respect `prefers-reduced-motion`.
5. **Scope**: Do not add 3D/Three.js, GitHub API sync, or multi-user auth in M1. Keep changes incremental and non-destructive.
6. **Verification**: Always run `ruff` and `pytest` for backend changes, and `npm run build` for frontend changes.

## Repository Layout

```text
waypoint-command-centre/
├── frontend/                  # Vite + React + TypeScript + Tailwind CSS
├── backend/                   # FastAPI + SQLAlchemy 2.0 + Alembic + pytest + httpx + ruff
├── docs/
│   └── architecture.md        # System architecture and M1 boundaries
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
