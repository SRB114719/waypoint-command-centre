# WAYPOINT — 11-Stage Spacecraft Redesign Roadmap

Incremental, non-destructive plan for transforming **WAYPOINT**'s frontend into a realistic, cinematic five-deck exploration vessel while keeping the tested FastAPI backend, database schema, and all existing functional workflows intact.

> **Identity Rule**: Always preserve the **WAYPOINT** name (never rename to ORBITAL).
>
> **Backend Guarantee**: The entire `backend/` codebase, database models, migrations, and pytest suite remain untouched unless a later stage explicitly approves an additive change.

---

## Preserved Functional Baseline (Already Built)

The following capabilities already exist and **must remain operational** throughout every stage:
- **Backend (`backend/`)**: FastAPI REST API, **7 SQLAlchemy 2.0 models** (`user_profiles`, `projects`, `missions`, `xp_transactions`, `achievements`, `notes`, `dispatches`), **3 Alembic migrations** (head `eae4a2d2f85b`), idempotent CLI seeder (`CheckoutGuard`, `FinFlow`, `Waypoint Core`), **21 live endpoints** under `/api/v1`, DB-enforced idempotent XP/streaks/achievements, `ruff check .` clean, and **17 passing pytest tests**.
- **Frontend Functional Core (`frontend/src/`)**: Typed REST client (`lib/api.ts`), `PreferencesContext`, `SoundContext` / Web Audio synthesizer, `WorkspaceContext`, `WebGLErrorBoundary` + `lib/webgl.ts`, React Router routes (`/`, `/missions`, `/galaxy`, `/research`, `/achievements`, `/comms`, `/logs`, `/diagnostics`, `/settings`), interactive 2D SVG Galaxy Map & Planet Inspector, `Ctrl/Cmd+K` Command Palette, and Vite `manualChunks` 3D chunk isolation.
- **Note on Superseded Frontend Visuals**: The prior Phase 1–7 frontend UI/3D primitives (left-sidebar dashboard shell, violet/cyan theme, dual `<Canvas>` split, placeholder geometry, and `ShipCompanion` widget) are visually superseded by the approved five-deck design and will be replaced incrementally from Stage 2 onward without breaking existing functionality.

---

## Implementation Stages (11 Stages)

### Stage 1 — Design lock *(Current)*
- **Goal**: Lock in the approved WAYPOINT identity, graphite/silver/icy-blue/white aesthetic, five-deck 15-room vessel architecture, interaction model, technical constraints, and 11-stage roadmap before touching any code.
- **Deliverables**: Updated `AGENTS.md`, `docs/architecture.md`, `docs/design-system.md`, and `docs/roadmap.md`.
- **Constraints**: Documentation-only. Zero source code, dependency, database, or Git mutations.
- **Exit Gate**: Docs-only diff verified via `git status --short`; user approval received before Stage 2.

---

### Stage 2 — Persistent spacecraft foundation
- **Goal**: Establish the technical spine for the persistent 3D vessel while keeping all existing backend-backed workflows and the complete 2D fallback working.
- **Deliverables**:
  - Declarative **spatial navigation graph** defining Decks 01–05, all 15 rooms, the central spine, Observation Atrium, rear Hangar, Exterior node, edge types (`corridor-door`, `elevator`, `atrium-link`, `exterior-transition`), and route bindings.
  - Separated high-frequency **3D spatial state store** (kept outside ordinary React application state / `WorkspaceContext`).
  - **One persistent, lazily loaded root-level 3D `<Canvas>`** behind `WebGLErrorBoundary` (replacing the two-canvas split between `AmbientBackdrop` and `GalaxyMap3DScene`).
  - Dedicated **cinematic camera director** skeleton supporting anchors, damped transitions, and instant reduced-motion snapping.
  - Shared **graphite / silver / icy-blue / white** material & lighting foundation, modular room loader/culling harness, and preserved Vite `manualChunks` / zero eager 3D preload guard.
  - Removal of superseded chrome/companion conflicts (including unused `PlaceholderView.tsx` and the unapproved AI companion widget) as the new shell mounts.
- **Constraints**: React 18 + R3F v8 + Drei v9 compatibility; no unnecessary dependency upgrades; backend untouched; full 2D fallback parity across all 9 routes.
- **Exit Gate**: `npm run build` clean, `dist/index.html` confirmed to have zero eager 3D preloads, backend `ruff` + `pytest` untouched/green, 2D fallback verified.

---

### Stage 3 — Command Bridge prototype
- **Goal**: Build a vertical slice proving the approved cinematic realism and interaction model inside the vessel's flagship room before scaling to the other 14 rooms.
- **Deliverables**:
  - **Deck 01 — Command Bridge** graybox-to-finished prototype: industrial graphite bulkheads, brushed titanium framing, forward reinforced-glass canopy, terraced consoles, realistic key/fill/rim lighting, grounded shadows, and restrained icy-blue functional accents.
  - **Characterless third-person cinematic camera** with subtle parallax and smooth console focus shots.
  - **Physical bridge console → contextual 2D interface** rendering live Command Deck data (profile XP/level/streak, projects, quick mission add, active missions) without a dashboard sidebar covering the viewport.
  - Minimal contextual HUD, updated `Ctrl/Cmd+K` Command Palette integration, skippable cinematic boot entry, and initial environmental machinery/ventilation audio bed.
  - One neighboring exit corridor/mechanical sliding door preview demonstrating door interaction mechanics.
- **Constraints**: No visible crew or AI companion; holograms used sparingly; backend untouched.
- **Exit Gate**: `npm run build` clean; live browser verification on desktop & narrow viewports confirming lighting, shadows, frame pacing, console workflow, audio mute, reduced-motion bypass, and 2D fallback.

---

### Stage 4 — Visual approval checkpoint
- **Goal**: Formal review and sign-off gate before investing in the remaining four decks, atrium, hangar, and exterior.
- **Deliverables**:
  - Live review of the Command Bridge prototype across visual quality, graphite/silver/icy-blue/white palette calibration, brushed titanium & reinforced glass realism, shadow fidelity, camera feel, contextual 2D UI restraint, boot sequence, environmental audio, and 2D fallback parity.
  - Lock exact calibrated hex color tokens, PBR material presets, lighting rig standards, and HUD grammar in `docs/design-system.md`.
- **Constraints**: Do not begin Stage 5 room production until explicit user sign-off is recorded.
- **Exit Gate**: User approves visual quality bar, material kit, camera pacing, and calibrated design tokens.

---

### Stage 5 — Observation Atrium and spatial navigation
- **Goal**: Connect the vessel physically and establish seamless deck-to-deck and room-to-room traversal.
- **Deliverables**:
  - **Central Spine** corridor kit and **multi-level Observation Atrium** with reinforced-glass walkways, titanium trusses, and deep-space sightlines.
  - Interactive **mechanical sliding doors** with actuator animation and spatial audio.
  - Physical **inter-deck elevator system** linking Decks 01–05 with cabin transit, deck selector, door cycle, and arrival cues.
  - Remaining **Deck 01 rooms**: **Captain's Station** and **Observation Lounge** connected to the Command Bridge and Atrium.
  - Smooth cinematic camera transitions along corridor/door/elevator/atrium graph edges plus instant `Ctrl/Cmd+K` fast travel and lazy room loading/culling verification.
- **Exit Gate**: Smooth traversal across Deck 01, Observation Atrium, and elevator spine with zero WebGL context loss and clean culling; `npm run build` clean.

---

### Stage 6 — Navigation and exploration environments
- **Goal**: Deliver **Deck 02 — Navigation & Exploration** and migrate the Galaxy Map & Planet Inspector into the persistent 3D vessel.
- **Deliverables**:
  - **Navigation Chamber**: Functional icy-blue holographic orbital projection table wired to live `projects` and `missions` data, planet focus camera choreography, and shared contextual Planet Inspector (`PATCH /api/v1/projects/{id}`, pre-assigned mission create, complete).
  - **Stellar Observatory**: Vaulted reinforced-glass dome/bay offering panoramic deep-space observation and orbital vantage.
  - **Expedition Room**: Tactical briefing chamber connected via Deck 02 corridor/door edges.
  - Full parity with the preserved **2D SVG Galaxy Map & Planet Inspector** fallback.
- **Exit Gate**: Live `/galaxy` and `?planet=<slug>` deep-link parity in both 3D and 2D fallback modes; `npm run build` clean.

---

### Stage 7 — Operations and science environments
- **Goal**: Deliver **Deck 03 — Operations & Science** with full functional parity for missions and research notes.
- **Deliverables**:
  - **Mission Operations**: Tiered operational stations with contextual Mission Control interface (`/missions` — filters, create, inline edit, two-step delete, idempotent completion & `already_awarded`/`xp_delta` badges).
  - **Research Laboratory**: Brushed-silver/graphite lab environment with glass partitions and contextual Research Notes interface (`/research` — CRUD, search, tag & project filters).
  - **Analysis Room**: Precision low-glare review chamber linked to Deck 03 analysis workflows.
- **Exit Gate**: All mission & note CRUD operations verified against live backend; inactive decks culled cleanly; `npm run build` clean.

---

### Stage 8 — Engineering and communications environments
- **Goal**: Deliver **Deck 04 — Engineering & Communications** with full parity for local dispatches and diagnostics.
- **Deliverables**:
  - **Engineering Core**: Ribbed industrial core with grounded lighting and contextual System Diagnostics console (`/diagnostics` — API latency probe, DB dialect, Alembic head revision, table counts, WebGL renderer status).
  - **Communications Centre**: Array workstation bay with contextual local Communications Array / Dispatches pinboard (`/comms` — CRUD, channel/project/pinned filters, pin toggle).
  - **Maintenance Bay**: Utility service bay with industrial detailing and runtime telemetry access.
- **Exit Gate**: Dispatches and diagnostics workflows verified against live backend; `npm run build` clean.

---

### Stage 9 — Archives, achievements and configuration environments
- **Goal**: Deliver **Deck 05 — Archives & Personnel** and complete all 15 interior vessel rooms.
- **Deliverables**:
  - **Ship Archives**: Quiet vaulted archive bay with contextual Activity Logs ledger (`/logs` — chronological XP, mission, and achievement stream with kind filters).
  - **Achievement Gallery**: Architectural gallery with restrained downlights displaying all 9 authoritative backend achievements, unlock timestamps, and streak records (`/achievements`).
  - **Configuration Room**: Calibrated minimalist cabin hosting System Settings (`/settings` — profile `callsign`/`role_title` via `PATCH /api/v1/profile`, environmental audio toggle/volume, reduced-motion override, `auto/3d/2d` render mode, boot sequence toggle & replay). Optionally sync UI preferences with the existing `user_profiles.preferences_json` field if approved.
- **Exit Gate**: All 5 decks and all 15 interior rooms navigable with 100% functional parity in both 3D and 2D modes; `npm run build` clean.

---

### Stage 10 — Hangar, docking facilities and exterior exploration
- **Goal**: Complete the outer vessel experience and unify interior and exterior exploration inside the single persistent canvas.
- **Deliverables**:
  - **Large Rear Hangar & Docking Facilities**: Industrial bay, gantry lighting, structural ribs, and docking apron accessible via the navigation graph.
  - **Sleek Exploration-Vessel Exterior**: Grounded metallic hull silhouette, reinforced bridge glazing, radiator fins, sensor masts, and planetary/starfield staging.
  - Smooth **interior ↔ exterior camera transitions** with controlled orbital exterior exploration and clickable hull access points back inside the vessel (plus `Ctrl/Cmd+K` jump targets).
- **Exit Gate**: Single WebGL context preserved seamlessly across interior, hangar, and exterior transitions; `npm run build` clean.

---

### Stage 11 — Accessibility, performance, testing and final polish
- **Goal**: Harden quality, accessibility, performance, automated tests, and deployment readiness across the entire WAYPOINT application.
- **Deliverables**:
  - **Performance & Bundle Audit**: Verify lazy chunking, zero eager 3D preloads in `dist/index.html`, draw-call/shadow/VRAM budgets, and smooth room culling across all 5 decks + exterior.
  - **Accessibility & Fallback Audit**: Keyboard-only navigation across palette, doors, elevators, consoles, and 2D fallback; `prefers-reduced-motion` bypasses; WebGL context-loss recovery; contrast checks.
  - **Environmental Audio Polish**: Final balance of machinery, ventilation, doors, elevators, and console feedback with clean mute/volume persistence.
  - **Automated Verification & CI**: Frontend test suite (Vitest + Testing Library) for critical workflows and 2D fallback parity, live browser QA pass (Playwright), updated `.github/workflows/ci.yml`, full backend regression (`ruff`, `pytest`, Alembic upgrade/downgrade), PostgreSQL compatibility check, and deployment documentation (`docs/deployment.md`).
- **Exit Gate**: All backend & frontend automated checks green in CI, live visual/interactive QA passed, and zero known regressions.

---

## Deferred / Out-of-Scope Backlog
- **Live GitHub API Sync**: Optional future telemetry ingestion deferred beyond Stage 11.
- **Multi-User Authentication / Authorization**: Out of scope for this roadmap (schema retains indexed `user_id` columns for future readiness).
