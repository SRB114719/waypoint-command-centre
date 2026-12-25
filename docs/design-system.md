# WAYPOINT — Design System & Visual Direction

Visual specification for **WAYPOINT** Personal Command Centre. Every view, HUD element, transition, and 3D scene must belong to the same cohesive spacecraft operating system.

> **Identity Rule**: The product is **WAYPOINT**. Do not use ORBITAL branding anywhere in the app.

## 1. Aesthetic North Star

WAYPOINT blends:
- **AAA sci-fi game environments** (deep orbital space, grounded rim-lit structures, atmospheric depth).
- **Futuristic spacecraft OS & holographic interfaces** (layered translucent telemetry planes, precision hairlines, quiet ambient scanlines).
- **Retro-futuristic ASCII & technical telemetry** (monospace identifiers, diagnostic framing, structured readout blocks).
- **Disciplined pixel-art details** (compact rank insignia, mission medallions, companion micro-avatars on crisp integer grids).
- **Modern editorial precision** (strong typographic hierarchy, generous negative space, legible data density).

### Non-Negotiable Anti-Patterns
- No generic SaaS card grids or rounded pill dashboards.
- No neon overload or rainbow glow palettes.
- No large purple gradient blobs or blurry decorative clutter.
- No childish cartoon gamification or noisy constant animations.

## 2. Color Tokens

### Core Tokens (Preserved from M1)
| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-space` | `#080B18` | Deep-space void canvas & primary app background |
| `--bg-navy` | `#11172B` | Structural chrome, navigation rails, inset tracks, inputs |
| `--bg-panel` | `#191D38` | Primary HUD panels, holographic surfaces, active selections |
| `--accent-violet` | `#9166F5` | Progression bars, primary actions, active orbital energy |
| `--accent-lavender` | `#B28AFF` | Secondary highlights, idempotent notices, standby/warning states |
| `--accent-cyan` | `#65DDF5` | Live telemetry, reticle brackets, online status, active focus |
| `--text-primary` | `#E6E9FF` | Headings, active labels, primary values |
| `--text-muted` | `#8992B5` | Metadata, coordinates, secondary descriptions, inactive controls |
| `--border-subtle` | `rgba(137, 146, 181, 0.16)` | Crisp `1px` structural dividers and panel frames |

### Layered Holographic Extensions (Planned — Phase 2)
- `--surface-glass`: translucent `--bg-panel` tint with subtle backdrop blur for floating HUD overlays over 3D/starfield scenes.
- `--border-focus`: `rgba(101, 221, 245, 0.45)` for active/hovered primary surfaces.
- `--border-reticle`: `rgba(101, 221, 245, 0.70)` for corner bracket markers.
- `--scanline-tint`: ultra-low-opacity horizontal scanline overlay (`<= 0.03` alpha) reserved for holographic displays and boot diagnostics.

## 3. Typography

- **Headings (`Space Grotesk`)**: Page titles, sector headers, planet names, modal/command titles. Tight tracking (`-0.02em`), crisp weight contrast (`500`–`700`).
- **Body (`Inter`)**: Briefings, mission descriptions, notes, readable prose (`14px`–`15px`, relaxed line height).
- **Telemetry & Data (`JetBrains Mono`, `tabular-nums`)**:
  - Numbers, XP totals, levels, streak counters, percentages, timestamps, coordinates.
  - Structured uppercase codes (`SEC-01`, `MSN-001`, `PLT-01`, `LOG-042`, `ACH-07`).
  - Micro-labels (`10px`–`11px`, tracking `0.12em`–`0.18em`).

## 4. Surface & Component Grammar

- **Borders & Radii**: Crisp `1px` borders using `--border-subtle`; minimal border radius (`2px` badges/bars, `3px` controls, `4px–6px` panels).
- **Corner Reticle Brackets**: Primary HUD panels carry sharp `8px–10px` L-shaped corner brackets in cyan (or sector accent) without obscuring content.
- **Hover & Focus States**: Subtle border brightening + soft restrained glow (`0 0 0 1px` + faint inset luminescence). Visible keyboard focus rings on every interactive control.
- **ASCII Telemetry Blocks**: Used sparingly for boot sequence headers, sector dividers, system diagnostics, and activity log banners — always monospace, aligned, and high-contrast.
- **Pixel-Art Accents**: Crisp `image-rendering: pixelated` SVG/canvas micro-icons (`16×16` or `24×24` logical grid) restricted to rank insignia, achievement badges, and the optional companion avatar.

## 5. Sector Visual Identities

All 9 sections share the WAYPOINT token palette and OS chrome, while each sector has a distinct layout, framing accent, and atmospheric feel:

| # | Sector | Primary Accent Lean | Distinctive Feel |
| :--- | :--- | :--- | :--- |
| 01 | **Command Deck** | Cyan + Violet | Bridge HUD overlooking ambient orbital space; high-signal briefing & quick uplink |
| 02 | **Mission Control** | Cyan | Tactical flight-deck operations console; razor-sharp priority & idempotency telemetry |
| 03 | **Galaxy Map** | Cyan + Lavender | Interactive 3D orbital star-chart (with 2D SVG schematic fallback) + Planet Inspector |
| 04 | **Research Lab / Archive** | Lavender + Muted | Quiet technical dossier & engineering archive; long-form readability & tag matrix |
| 05 | **Achievements / Expedition Records** | Violet + Lavender | Commemorative expedition ledger with pixel-art commendation badges & rank ladder |
| 06 | **Communications Array** | Cyan + Violet | Signal intercept / local tactical pinboard & pinned transmissions console |
| 07 | **Activity Logs** | Muted + Cyan | Retro-futuristic monospace telemetry stream & chronological ASCII audit feed |
| 08 | **System Diagnostics** | Cyan + Lavender | Hardware/API/WebGL telemetry bay with latency probes & live render-mode status |
| 09 | **System Settings** | Muted + Violet | Clean spacecraft calibration console for profile, audio, motion, and render mode |

## 6. Motion, Boot Sequence, Sound & Accessibility

### Motion & Boot Sequence
- **Connected Transitions**: Route changes feel like shifting stations aboard one vessel (short, crisp opacity/translate/depth choreography via `framer-motion`).
- **Skippable Boot Sequence**: Plays briefly on first session load (or manually from System Settings / Command Palette). Must always offer an immediate `Skip` button and `Esc` shortcut, and bypass automatically when `prefers-reduced-motion: reduce` is active.
- **Reduced Motion**: Global `<MotionConfig reducedMotion="user">` + `@media (prefers-reduced-motion: reduce)` CSS overrides + user override in System Settings.

### Sound Design
- Synthesized exclusively with the native **Web Audio API** (subtle low-volume UI ticks, hover harmonics, confirmation chimes, boot hum).
- Respects user mute/volume settings and stays silent until user interaction satisfies browser autoplay policies.

### Command Palette & Navigation
- Non-generic spacecraft navigation rail + compact sector HUD bar + mobile drawer/bottom bar.
- Global keyboard command palette (`Ctrl/Cmd+K`) providing instant sector jumps, planet inspection, mission creation, render mode switching (3D/2D), sound toggle, and optional Easter egg triggers.

### 2D Fallback Parity
- Every 3D environment and interactive visualization must have a first-class 2D equivalent (the preserved SVG Galaxy Map and CSS/Canvas starfield) triggered automatically when WebGL fails or reduced motion / 2D mode is enabled.
