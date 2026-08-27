# ArenaX Full Visual Overhaul — Plan

## Overview
Complete visual redesign of the ArenaX esports frontend to match the ESL "Live Legendary" aesthetic: bold clash of classical marble grandeur and hyper-modern neon gaming. Every component gets rewritten. All 30 issues from the audit are addressed in the process.

---

## Phase 1: Foundation Layer (global.css rewrite)

### 1.1 Font System
**Current:** Space Grotesk (display) + IBM Plex Mono (mono)
**New:** Cinzel (chiseled serif display) + Space Grotesk (body/secondary) + IBM Plex Mono (mono/data)

- Import Cinzel at weights 400, 700, 900 from Google Fonts
- `--serif: 'Cinzel', 'Playfair Display', Georgia, serif` — for all massive display headings
- `--display: 'Space Grotesk', 'Helvetica Neue', Arial, sans-serif` — for body, buttons, cards
- `--mono: 'IBM Plex Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace` — for data, labels, eyebrows
- Apply `text-transform: uppercase; letter-spacing: .12em` to all serif headings

### 1.2 Color System
**Current:** `--accent: #c6ff3d` (yellow-green)
**New:** `--accent: #00FF00` (pure cyber-green) for maximum intensity

Full palette update:
```
--bg: #050605           (near-black, deeper)
--surface: #0a0c0a      (card bg, slightly green-tinted)
--surface-2: #0f120e    (secondary surface)
--border: #1a2015       (subtle green-tinted border)
--accent: #00FF00       (pure neon green)
--accent-dim: #0a1a05   (very dark green tint)
--text: #f0f2ec         (warm off-white)
--text-dim: #7a8070     (muted, higher contrast than before)
--red: #FF3333          (sharper red)
```

### 1.3 CSS Reset & Base
- Add `::selection { background: var(--accent); color: var(--bg); }`
- Add `scroll-behavior: smooth` on `html`
- Add `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`
- Remove `--radius: 10px` (unused) — replace with a consistent radius scale:
  ```
  --radius-sm: 2px
  --radius-md: 4px
  --radius-lg: 8px
  --radius-full: 999px
  ```

### 1.4 Typography Scale
```
.display-hero:   Cinzel, 64px, 700, uppercase, tracking .08em
.display-lg:     Cinzel, 44px, 700, uppercase, tracking .06em
.h2:             Space Grotesk, 26px, 700
.h2.big:         Space Grotesk, 34px, 700
.body:           Space Grotesk, 16px
.mono-label:     IBM Plex Mono, 11px, uppercase, tracking .14em
.mono-data:      IBM Plex Mono, 13px, tracking .06em
```

---

## Phase 2: Component Rewrites

### 2.1 HudCard (Angular HUD Shell)
- Keep the `clip-path` polygon (angular corners) — this IS the signature
- Add `::after` pseudo-element for a second accent seam on bottom-left corner
- Add hover state: subtle `box-shadow` glow + `border-color` shift to accent
- Transition: `box-shadow .15s, border-color .15s` (sharp, not soft)

### 2.2 Navbar
- Background: `rgba(5,6,5,.92)` with heavier blur
- Brand text: Cinzel font for "ARENA" + accent "X"
- Add geometric accent line below navbar (2px accent gradient, asymmetric — thicker on left)
- Mobile: full-width slide-down panel with geometric clip-path

### 2.3 Hero Section
- Replace light beams with aggressive geometric cutouts:
  - Large `clip-path: polygon()` shape slicing across the hero
  - Massive semi-transparent accent circle (200px+) positioned off-screen, partially visible
  - Diagonal gradient stripes (2-3 thin accent lines at 15deg angle)
- Hero heading: Cinzel font, 64px, with `text-shadow` creating a stone-carved depth effect
- Score card: keep HUD clip-path, add pulsing accent border glow when LIVE

### 2.4 Tournament Cards
- Thumbnail area: darker gradient, larger geometric accent shape (triangle/wedge)
- Add hover: card lifts with `transform: translateY(-3px)`, accent border flash, thumbnail glow intensifies
- Title: Cinzel font at 16px for that "etched" feel
- Prize amount: massive accent text with glow

### 2.5 Live View
- Player stage: dramatic radial gradient with diagonal accent stripes
- Play pulse: larger ring animation, more aggressive
- Score numbers: Cinzel font, 56px, with accent glow
- Match rows: hover state with accent left-border flash

### 2.6 Profile View
- Monument card: avatar ring becomes geometric (octagonal clip-path instead of circle)
- Name: Cinzel font, 28px, uppercase
- ID bar: accent background with dark text (inverted from current)
- Form cards: inputs get accent focus ring with glow

### 2.7 Tournament Detail
- Title: Cinzel font
- Stats row: geometric dividers between cells (accent diagonal lines)
- Prize: massive Cinzel number with text-shadow depth

### 2.8 Community View
- Form card: inputs get geometric accent focus states
- Perk cards: hover state with accent border flash
- Stats row: numbers in Cinzel with glow

### 2.9 Buttons
- Primary: `background: var(--accent); color: var(--bg); font-weight: 700`
- Hover: `background: #33FF33; box-shadow: 0 0 30px rgba(0,255,0,.35)` (brighter + glow)
- Active: `transform: translateY(1px)` (press down)
- Add `:focus-visible` ring

### 2.10 Footer
- Geometric accent line above (matching navbar bottom line)
- Cinzel brand mark
- Two-column layout on desktop: brand left, links right

---

## Phase 3: Polish & Missing Features

### 3.1 Hover Transitions (all interactive elements)
- `.match-row`: `border-color .12s, background .12s` + hover accent left-border
- `.t-card` / `.hud-card`: `transform .12s, box-shadow .15s, border-color .15s`
- `.chip`: `background .12s, color .12s, border-color .12s`
- `.link-btn`: hover underline + color shift
- `.profile-reg-item`: `border-color .12s`

### 3.2 Dead Code Cleanup
- Remove `.hud-corner` CSS rule (display:none, unused)
- Remove `.ticker-cta` CSS rule (unused)
- Remove duplicate `.empty-state` definition (line 267)
- Remove `Mail` and `Globe2` imports from CommunityView.jsx
- Extract all inline styles to CSS classes

### 3.3 Micro-interactions
- Add `::placeholder` color: `var(--text-dim)`
- Add input `:hover` border-color subtle shift
- Add `.btn:active { transform: translateY(1px) }` for press feedback
- Geometric accent decorations on section dividers

### 3.4 Geometric Decorations
- Add CSS-only geometric shapes as decorative elements:
  - Hero: massive clipped circle + diagonal lines
  - Section dividers: asymmetric accent lines (thick left, thin right)
  - Cards: subtle corner accent triangles via `::before`/`::after`

---

## Files to Modify

| File | Scope |
|------|-------|
| `src/styles/global.css` | Full rewrite (~500+ lines) |
| `src/index.html` | Add Cinzel font preconnect + meta tags |
| `src/components/layout/NavBar.jsx` | Brand font, inline styles → classes |
| `src/components/layout/Footer.jsx` | Cinzel brand, geometric divider |
| `src/components/home/HomeView.jsx` | Hero structure, geometric decorations |
| `src/components/home/TournamentCard.jsx` | Hover states, title font |
| `src/components/common/HudCard.jsx` | Hover states, second accent seam |
| `src/components/live/LiveView.jsx` | Score font, stage gradient, hover states |
| `src/components/tournaments/TournamentDetail.jsx` | Title font, stats dividers |
| `src/components/tournaments/TournamentsView.jsx` | Chip transitions |
| `src/components/community/CommunityView.jsx` | Remove dead imports, extract inline styles |
| `src/components/profile/ProfileView.jsx` | Avatar clip-path, name font, ID bar inversion |
| `src/components/common/Spinner.jsx` | Accent color update |
| `src/components/common/ErrorBoundary.jsx` | Accent color update |
| `src/components/common/LiveTicker.jsx` | Font updates |

---

## Verification
After implementation:
1. Visual check: Every heading uses Cinzel, every accent is pure #00FF00
2. Hover test: Every interactive element has a visible hover state
3. Focus test: Tab through all interactive elements — visible focus rings
4. Responsive: Check all 4 breakpoints (600, 700, 820, 900px)
5. Lint: Run `npm run build` to catch any import/syntax errors
