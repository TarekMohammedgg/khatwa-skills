# Khatwa Skills — Design System (`DESIGN.md`)

## Visual World
A continuous deep-navy atmospheric canvas (`#00072d`) crafted mobile-first (`390×844` baseline expanding smoothly at `min-width: 900px`). Inspired by kinetic editorial motion storytelling and grounded in **Khatwa Agency's** exact visual identity: drifting aurora sky, a full-page scroll-drawn electric-cobalt-to-sky SVG light ribbon, a borderless WebGL Three.js 3D glass 3-step sculpture, self-hosted Arabic `Thmanyah Display` + `Thmanyah Sans` typography, and a single full-bleed color-drenched electric cobalt offer band.

## Color Tokens
- `--ink`: `#00072d` (continuous dark atmospheric canvas)
- `--navy-deep`: `#030d3a` (Remotion cinema stage frame)
- `--blue-deep`: `#051650` (elevated dark panels & quick-transfer pill)
- `--blue-mid`: `#0a2472` (badges, chips, interactive surfaces)
- `--blue-cobalt`: `#123499` (mid-tone structural cobalt)
- `--blue-royal`: `#254cc2` (active skill tab & primary local payment button)
- `--blue-electric`: `#1e3df5` (full-bleed color-drenched offer band & scroll ribbon core)
- `--sky-glow`: `#6fc8ff` (luminous highlight, focus ring, focus-lock brackets, stat numbers)
- `--sky-bright`: `#8ee2ff` (giant calculator readout & kinetic accent words)
- `--sky-soft`: `#eaf8ff` (high-contrast secondary tint on dark stages)
- `--white`: `#f6f8ff` (primary display text & Gumroad contrast panel)
- `--muted`: `#b8ccf8` (secondary body copy on dark surfaces — ≥10:1 contrast)
- `--emerald`: `#5eaf73` (copied / available confirmation)
- `--whatsapp`: `#25d366` with `#032110` ink (direct WhatsApp receipt confirmation action)

## Typography
- **Display (`h1`, `h2`, giant proof & calculator figures):** `Thmanyah Display` (`700`, `900`) self-hosted in `public/fonts/`
- **UI & Body:** `Thmanyah Sans` (`400`, `500`, `700`) self-hosted in `public/fonts/`
- **Numerals:** `font-variant-numeric: tabular-nums` with `.ltr-inline` and Unicode LTR isolates (`\u2066$10\u2069`) so currency and phone numbers (`01063519131`) render cleanly inside Arabic RTL.
- **Direction:** Native Arabic RTL (`dir="rtl" lang="ar"`) with seamless English LTR toggle.

## Interactive & Motion Engines
1. **Scroll Light Thread (`src/components/ScrollLightThread.tsx`):** Full-page snaking SVG light ribbon (`non-scaling-stroke`) driven by `useScroll` + `useSpring` `pathLength`.
2. **Three.js (`src/components/KhatwaStepsScene.tsx`):** Borderless translucent glass 3-step Khatwa sculpture with dual orbital rings, orbiting spark sphere, pointer parallax, offscreen `IntersectionObserver` pause for mobile battery efficiency, and `prefers-reduced-motion` support.
3. **Remotion (`src/remotion/SkillReelComposition.tsx` + `src/components/SkillsShowcase.tsx`):** Phone-first horizontal snap pill switcher directly above a live 30fps HD (`1280×720`) `@remotion/player` stage with animated equalizer bars.
4. **Motion (`motion/react`):** Wrapped in `<MotionConfig reducedMotion="user">` for sheen-sweeping CTAs, focus-lock entrance, rotating kinetic headline words, count-up metrics (`AnimatedCounter`), zig-zag step reveals, spring calculator readout, smooth FAQ disclosure, and floating mobile dual-payment dock.

## Iconography (`src/components/Icons.tsx`)
Unified bespoke SVG icon set (`1.75px` stroke weight) with custom brand vector marks for Gumroad, Vodafone Cash, InstaPay, WhatsApp, Claude, Codex, Antigravity, Cursor, and the Khatwa 3-step mark. Zero emojis or Unicode symbol placeholders.

## Direct Dual-Payment UX (No Modal)
- **Gumroad (`$10`):** Direct external checkout button configured in `src/config/site.ts`.
- **Vodafone Cash / InstaPay (`500 EGP` to `01063519131`):** Direct inline transfer strip in Hero + dedicated local payment card in `#payment` + floating mobile dock with 1-click number copy and prefilled WhatsApp receipt confirmation button.
