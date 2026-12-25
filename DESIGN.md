# DESIGN.md — مهارات خطوة (Khatwa Skills)

## Aesthetic Direction
- **Visual Style:** 21st.dev-inspired minimal porcelain-light architectural SaaS storefront (`#f8faff` / `#ffffff`) anchored in Khatwa Agency's signature deep ink (`#00072d`) and electric cobalt (`#1e3df5`), paired with a single dark studio showcase window (`#00072d`) for the live Remotion player.
- **Language & Market:** Pure Egyptian Arabic (`ar`, RTL) tailored exclusively for Egypt (`500 ج.م` one-time direct transfer via Vodafone Cash or InstaPay on `01063519131` + instant WhatsApp receipt delivery).

## Typography
- **Display:** `Thmanyah Display` (self-hosted WOFF2, weights `700`, `900`) for hero headline, section titles, and price figures.
- **Body & UI:** `Thmanyah Sans` (self-hosted WOFF2, weights `400`, `500`, `700`) for copy, controls, and RTL metadata.

## Color Tokens
- `--bg`: `#f8faff` (page canvas)
- `--surface`: `#ffffff` (primary cards & checkout surface)
- `--surface-tint`: `#eef3fc` (segmented tab tracks & tinted Bento cell)
- `--navy`: `#00072d` (Khatwa ink, Remotion studio chrome, Bento metric anchor)
- `--ink`: `#00072d` | `--ink-secondary`: `#424f6e` | `--ink-muted`: `#5a6786`
- `--accent`: `#1e3df5` (hover `#142fd1`)
- `--line`: `rgba(0, 7, 45, 0.09)` | `--line-strong`: `rgba(0, 7, 45, 0.16)`
- `--whatsapp`: `#15803d` (high-contrast accessible green for white button labels)

## Official Brand Assets
- Khatwa wordmark (light surfaces): `public/brand/brand-wordmark-light.png`
- Vodafone Cash official emblem: `public/brand/vodafone-cash-icon.svg`
- InstaPay Egypt official logo: `public/brand/instapay-official.png`

## Layout & Motion Rules
- **6-Section Structure:** Floating pill navbar → Demo-first Hero with Hero-195 live Remotion studio window → 4-cell asymmetric Bento grid → 3-step horizontal transfer flow → Unified split direct-transfer checkout card → Hairline FAQ accordion + Khatwa Agency strip & footer (+ mobile sticky bar).
- **Elevation:** Declared once via crisp `1px` hairline borders (no stacked shadows + borders, no nested cards, no gradient text, no eyebrows above headings).
- **Subtle Motion:** Shared `motion` `layoutId` springs for skill tabs & Vodafone/InstaPay payment toggle, smooth rotating hero word, crisp copy checkmark swap, and full `prefers-reduced-motion` support.
