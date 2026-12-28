# WAYPOINT — Design System & Experience Specification

Approved visual, architectural, lighting, and interaction specification for **WAYPOINT** Personal Command Centre.

> **Identity Rule**: The product is **WAYPOINT**. Do not use ORBITAL branding anywhere in the application.
>
> **Supersedes Legacy Direction**: This specification replaces the earlier purple/violet/cyan flat-panel dashboard theme, pixel-art insignia, heavy scanline framing, and AI companion concept.

---

## 1. Approved Product Identity & Aesthetic North Star

WAYPOINT is a **sophisticated, cinematic, realistic spacecraft command-centre experience**. It must feel like an actual exploration vessel with physical architecture, engineering weight, and atmospheric presence — **not** a conventional web dashboard placed over a 3D background.

### Visual Principles
- **Grounded Engineering Realism**: Believable bulkheads, structural ribs, floor plating, airlocks, mechanical sliding doors, recessed lighting strips, cabling conduits, and functional console bays.
- **AAA Cinematic Presentation**: Strong silhouette readability, controlled contrast, depth-layered framing, physically motivated shadows, and deliberate camera composition.
- **Functional Restraint**: Holograms are used sparingly and strictly where operationally meaningful (navigation star-charts, trajectory projections, astrometrics, focused diagnostic overlays).

### Explicit Anti-Patterns (Prohibited)
- No generic SaaS or admin dashboard aesthetic (no boxy card walls covering the viewport).
- No childish sci-fi styling or cartoon gamification.
- No excessive cyan borders, neon glow spam, or purple/magenta gradient blobs.
- No decorative clutter competing with the vessel architecture.
- **No visible crew members and no AI companion** (no floating avatars, mascot widgets, or simulated crew silhouettes).

---

## 2. Color Palette, Materials & Lighting

### Palette: Graphite, Silver, Icy Blue & White

| Role | Color Family | Architectural & UI Usage |
| :--- | :--- | :--- |
| **Primary Structural Dark** | **Graphite** | Hull plating, primary bulkheads, matte structural framing, recessed console housings, quiet modal backdrops |
| **Metallic Mid-Tone** | **Silver** | Brushed titanium trim, door rails, structural beams, mechanical hardware, instrument bezels, inactive glyphs |
| **Functional Signal Accent** | **Icy Blue** | Restrained active indicators, focused controls, navigation vectors, functional holographic projections, live status cues |
| **High-Contrast Highlight** | **White** | Primary typography, specular rim lighting, overhead/task illumination, active reticle ticks, clean telemetry values |

*Exact numeric hex tokens will be calibrated against live WebGL rendering during Stage 3 (Command Bridge prototype) and locked at Stage 4 (Visual approval checkpoint) so PBR material albedo, tone mapping, and 2D console contrast match seamlessly.*

### Physical Materials
- **Industrial Metallic Construction**: Painted/anodized graphite panels with subtle panel seams, bevels, and micro-roughness variation.
- **Brushed Titanium**: Directional anisotropic-feel metallic sheen on door frames, handrails, bridge consoles, and structural spines.
- **Reinforced Glass**: Low-reflection tinted architectural glass with edge thickness, structural mullions, and subtle reflections for bridge canopies, atrium balustrades, observation bays, and console bezels.

### Lighting & Shadows
- Physically motivated **key, fill, and rim lighting** per room rather than uniform flat ambient light.
- Real grounded **shadows** anchored beneath consoles, ribs, door frames, and atrium decks (with performance-tuned shadow budgets).
- **Room-specific illumination** reflecting each space's purpose: crisp cool daylight/starlight wash on the Bridge and Observatory, balanced task lighting in Mission Operations and Labs, warm-neutral/amber-restrained service accents only where physically justified in Engineering/Maintenance, and calm gallery spots in Archives/Achievements.
- Restrained bloom/tone mapping when introduced so icy-blue indicators and white architectural strips read with optical realism rather than harsh neon clipping.

---

## 3. Typography & Telemetry Hierarchy

Existing web fonts remain retained for precision and clarity:
- **Headings & Room Titles (`Space Grotesk`)**: Clean architectural typography, tight tracking, restrained weights (`500`–`600`).
- **Body & Operational Prose (`Inter`)**: High-legibility mission briefings, notes, dispatches, and settings descriptions.
- **Telemetry & Identifiers (`JetBrains Mono`, `tabular-nums`)**: Deck/room codes (`D01 · BRIDGE`), coordinates, XP/level totals, mission IDs, timestamps, API diagnostics, and console readouts.

Keep typographic framing crisp and understated — avoid oversized ASCII banners or heavy decorative corner brackets on every element.

---

## 4. Five-Deck Architectural & Environmental Language

Every deck and room shares the WAYPOINT industrial construction kit while expressing a distinct lighting mood, sightline, and functional purpose.

### Global Vessel Elements
- **Central Spine**: Main structural axis uniting elevator lobbies, mechanical conduit runs, and corridor intersections.
- **Multi-Level Observation Atrium**: Open vertical architectural core spanning views between decks with reinforced-glass walkways, titanium trusses, and deep-space sightlines.
- **Large Rear Hangar & Docking Facilities**: Expansive industrial bay with blast doors, gantry lighting, service ribs, and launch/docking apron framing.
- **Exploration-Vessel Exterior**: Sleek, grounded hull silhouette with sensor masts, reinforced bridge glazing, radiator fins, and hangar bay opening.

### Room-by-Room Direction

| Deck | Room | Environmental Character & Primary Lighting | Functional Console Role |
| :--- | :--- | :--- | :--- |
| **Deck 01 — Command** | **Command Bridge** | Forward reinforced-glass canopy, terraced graphite/titanium helm consoles, deep-space starlight rim + crisp white/icy-blue task strips | Primary Command Deck console (`/`) — briefing, XP, projects, quick mission uplink |
| **Deck 01 — Command** | **Captain's Station** | Focused command alcove overlooking the bridge spine; subdued directional spot lighting, precision side console | High-level progression, quick operational directives & profile readout |
| **Deck 01 — Command** | **Observation Lounge** | Wide panoramic reinforced-glass windows, calm low-glare graphite surfaces, soft reflected starlight | Quiet spatial vista connecting Deck 01 & Atrium |
| **Deck 02 — Navigation & Exploration** | **Navigation Chamber** | Central functional icy-blue holographic route/system table surrounded by angled dark-glass plotters | Interactive 3D/2D Galaxy Map & Planet Inspector (`/galaxy`) |
| **Deck 02 — Navigation & Exploration** | **Stellar Observatory** | High vaulted glazing and precision optical framing tuned to dark ambient space | Deep-space planetary focus & orbital inspection vantage |
| **Deck 02 — Navigation & Exploration** | **Expedition Room** | Tactical mission-briefing bay with reinforced structural ribs and crisp overhead light bars | Exploration overview & project deployment framing |
| **Deck 03 — Operations & Science** | **Mission Operations** | Structured operations pit with tiered graphite stations and high-contrast crisp task lighting | Mission Control console (`/missions`) — filters, CRUD, completion & XP verification |
| **Deck 03 — Operations & Science** | **Research Laboratory** | Clean silver/graphite workbenches, glass partitions, even cool-white scientific illumination | Research Lab / Notes console (`/research`) |
| **Deck 03 — Operations & Science** | **Analysis Room** | Dimmer precision review chamber with focused display lighting minimizing glass glare | Focused dossier & tag/project analysis space |
| **Deck 04 — Engineering & Communications** | **Engineering Core** | Industrial ribbed casing, vertical power spine, diffused icy-blue core status lighting, grounded metal grating | System Diagnostics console (`/diagnostics`) — API, DB, Alembic & WebGL probes |
| **Deck 04 — Engineering & Communications** | **Communications Centre** | Array bulkhead panels, recessed signal conduits, crisp low-glare workstation bay | Local Communications Array / Dispatches console (`/comms`) |
| **Deck 04 — Engineering & Communications** | **Maintenance Bay** | Utility bulkheads, overhead service gantries, practical directional work lighting | Hardware/runtime telemetry & diagnostics access |
| **Deck 05 — Archives & Personnel** | **Ship Archives** | Quiet vaulted corridor-like stacks with glass data bays and cool recessed aisle lighting | Activity Logs ledger console (`/logs`) |
| **Deck 05 — Archives & Personnel** | **Achievement Gallery** | Architectural display alcoves with disciplined museum-style downlights and brushed silver framing | Achievements & Expedition Records console (`/achievements`) |
| **Deck 05 — Archives & Personnel** | **Configuration Room** | Minimalist calibrated cabin with matte graphite surfaces and neutral precision task lighting | System Settings console (`/settings`) — profile, audio, motion, render mode, boot |

---

## 5. Physical Consoles, Contextual 2D Interfaces & Minimal HUD

- **Physical Consoles First**: Interactive functions live inside the vessel as physical desks, wall terminals, holotables, and engineering racks. Approaching/selecting a console frames it with the camera and opens its **contextual 2D interface**.
- **Contextual 2D Interfaces**: High-contrast, translucent graphite/silver overlays rendered strictly when interacting with a console (or full-view in 2D fallback mode). Crisp `1px` subtle structural hairlines, minimal border radii (`2px–4px`), zero neon border overload.
- **Minimal Contextual HUD**: When exploring the 3D vessel, keep the screen unobstructed:
  - Quiet deck & room locator (e.g., `DECK 01 · COMMAND BRIDGE`).
  - Subtle console toggle when focused near an active station.
  - Compact keyboard palette cue (`Ctrl/Cmd+K`).
  - Quick render-mode (`3D` / `2D`) and audio mute access.
- **Zero Chrome Clutter**: Do not permanently pin a wide dashboard sidebar or stacked status cards over the 3D bridge/corridor view.

---

## 6. Camera, Navigation, Boot Sequence, Audio & Accessibility

### Camera & Spatial Interaction
- **Characterless Third-Person Cinematic Camera**: No player avatar body. The camera moves with subtle grounded inertia, gentle breathing/parallax, and deliberate architectural framing.
- **Walkable Corridors & Interactive Mechanical Sliding Doors**: Clicking or triggering doors activates synchronized mechanical animation, sound, and smooth corridor transit into the destination room.
- **Physical Inter-Deck Elevators**: Boarding an elevator cabin opens a clean deck selector (Decks 01–05), closes blast doors, communicates vertical transit smoothly, and opens onto the destination deck's spine lobby.
- **Smooth Cinematic Room Transitions**: Camera glides seamlessly between rooms, atrium levels, hangar bays, and exterior orbit; snaps cleanly when reduced motion is enabled.
- **Keyboard Command Palette (`Ctrl/Cmd+K`)**: Universal instant fast-travel hub to jump straight to any deck, room, planet, exterior view, console, or preference toggle without forced traversal delays.

### Skippable Cinematic Boot Sequence
- Runs briefly on first session load (or manually replayed from Configuration Room / Command Palette) as a grounded vessel power-up sequence.
- Always exposes an immediate **`Skip`** control and **`Esc`** shortcut.
- Automatically bypassed when `prefers-reduced-motion: reduce` is active or when boot sequence is disabled in settings.

### Environmental Audio
- Grounded spacecraft soundscape synthesized via Web Audio API (no bulky required external audio assets):
  - Subtle low-level environmental machinery and ventilation bed.
  - Mechanical sliding door actuators and latch clicks.
  - Soft elevator cabin movement and deck arrival tone.
  - Restrained tactile console selection/confirmation sounds.
- Strictly respects user mute/volume controls and browser autoplay unlock policies.

### Accessibility & Complete 2D Fallback
- **Reduced Motion**: Respects system `prefers-reduced-motion: reduce` and user override (`system | reduce | normal`). Replaces cinematic glides and boot animations with instant, comfortable state transitions.
- **Keyboard Navigation**: Every interactive console, door, elevator stop, and command action is reachable via keyboard (`Tab`, `Enter`/`Space`, `Esc`, `Ctrl/Cmd+K`).
- **Complete 2D Fallback**: Automatically engaged when WebGL is unavailable, context is lost (`WebGLErrorBoundary`), reduced motion disables 3D, or the user selects `2D` mode. Provides **100% functional parity** across all 5 decks' mapped views and preserves the interactive 2D SVG Galaxy Map & Planet Inspector.
