# Khatwa Skills — Design System (`DESIGN.md`)

## Visual World
Inherited directly from **Khatwa Agency**: deep navy-cobalt architectural stages paired with crisp ice-tinted light paper surfaces (`#e7ecfb`), self-hosted Arabic editorial display typography (`Thmanyah Display` + `Thmanyah Sans`), and Khatwa's ascending 3-step glass sculpture rendered live in WebGL via Three.js.

## Color Tokens
- `--ink`: `#00072d` (primary dark stage & ink on light surfaces)
- `--blue-deep`: `#051650` (secondary dark depth)
- `--blue-mid`: `#0a2472` (active card & dark interactive surface)
- `--blue-cobalt`: `#123499` (mid-tone structural cobalt)
- `--blue-royal`: `#254cc2` (primary interactive action fill)
- `--blue-electric`: `#1e3df5` (hover accent & specular rim)
- `--sky-glow`: `#6fc8ff` (luminous highlight, focus ring, focus-lock frame)
- `--sky-soft`: `#eaf8ff` (high-contrast secondary tint on dark stages)
- `--paper`: `#e7ecfb` (alternating light surface band)
- `--white`: `#f6f8ff` (primary text on dark / card fill on light)
- `--sand`: `#d9e1f5` (subtle chip/secondary tint on light)
- `--ink-muted-dark`: `#c0d2fa` (secondary text on dark surfaces — ≥10:1 contrast)
- `--ink-muted-light`: `#243568` (secondary text on light surfaces — ≥9:1 contrast)
- `--emerald`: `#5eaf73` (copied / available confirmation)
- `--whatsapp`: `#25d366` with `#032110` ink (direct WhatsApp receipt confirmation action)

## Typography
- **Display (`h1`, `h2`, major figures):** `Thmanyah Display` (`700`, `900`) self-hosted in `public/fonts/`
- **UI & Body:** `Thmanyah Sans` (`400`, `500`, `700`) self-hosted in `public/fonts/`
- **Numerals:** `font-variant-numeric: tabular-nums` with `.ltr-inline` isolation for phone numbers (`01063519131`) and currency (`$10`).
- **Direction:** Native Arabic RTL (`dir="rtl" lang="ar"`) with seamless English LTR toggle.

## Interactive & Media Engines
1. **Three.js (`src/components/KhatwaStepsScene.tsx`):** Translucent physical glass 3-step Khatwa sculpture with architectural edge lines, cobalt/sky studio lighting, orbital ring, floating particles, pointer parallax, and `prefers-reduced-motion` support.
2. **Remotion (`src/remotion/SkillReelComposition.tsx` + `src/components/SkillsShowcase.tsx`):** Frame-accurate 30fps HD (`1280×720`) live preview inside `@remotion/player` switching dynamically across every skill in `src/config/skills.ts`.
3. **Motion (`motion/react`):** Wrapped in `<MotionConfig reducedMotion="user">` for orchestrated hero entrance and smooth FAQ disclosure.

## Iconography (`src/components/Icons.tsx`)
Unified bespoke SVG icon set (`1.75px` stroke weight) with custom brand vector marks for Gumroad, Vodafone Cash, InstaPay, WhatsApp, Claude, Codex, Antigravity, Cursor, and the Khatwa 3-step mark. Zero emojis or Unicode symbol placeholders.

## Direct Dual-Payment UX (No Modal)
- **Gumroad (`$10`):** Direct external checkout button configured in `src/config/site.ts`.
- **Vodafone Cash / InstaPay (`500 EGP` to `01063519131`):** Direct inline transfer strip in Hero + dedicated full payment card in `#payment` with 1-click number copy and prefilled WhatsApp receipt confirmation button.
