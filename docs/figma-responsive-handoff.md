# Figma chore handoff — Portfolio Core 2026

State of work on the Figma file **Portfolio Core 2026** (`jk5pmJ7p9IHUAc4BchkE3Y`), reference file **Brand-DS / Watershed** (`0qdQWIr7OhpKpYsTQRhOsE`).

## Goal (from Matt)

1. Organize components onto pages: UI and foundations / Hero sections / Page components / Nav and footer (done, see below).
2. For every section component that warrants it, add responsive viewport variants mirroring the current site: Tablet = 1024, Mobile = 480, like the Watershed DS does (component set property `Viewport`, modes drive responsive type).
3. Consolidation: media slots should be swappable Image Placeholder ("Media Frame") variants (`Aspect ratio=…` set on the UI & Foundations page).
4. PreFooterCTA doc frame belongs on the Nav & Footer page (done).

## Done so far

- Pages created after Redesign: `UI & Foundations` (3329:2), `Hero Sections` (3329:3), `Page Components` (3329:4), `Nav & Footer` (3329:5). All 27 documentation frames moved; user added "—" prefixes to page names afterwards.
- HomeHero master (2864:7345) moved to Hero Sections; an instance (3330:942) replaced it inside the Home mock on the Redesign page.
- PreFooterCTA doc frame (2981:6929) moved to Nav & Footer page at x=9360.
- **Footer converted to the full responsive pattern — use it as the reference implementation.** Set `Footer` (3334:2) in container 2795:5555: variants `Viewport=Desktop` (2509:9493), `Viewport=Tablet` (3334:3, 1024w), `Viewport=Mobile` (3334:42, 480w). Verified by screenshot.

## The recipe (validated on Footer)

1. Load fonts first: Universal Sans Display 400/540, Spezia Extended Bold, FK Grotesk Mono Regular, Tiempos Text Regular (+Italics).
2. Single component → rename to `Viewport=Desktop`, `figma.combineAsVariants([comp], parentContainer)`, name set after the component, give the set auto-layout VERTICAL, gap 64, padding 32. Existing set → rename every variant `…, Viewport=Desktop`, then clone chosen variants.
3. Clone desktop variant → rename `Viewport=Tablet` → `resize(1024, h)`; Mobile → `resize(480, h)`.
4. Set explicit variable modes on each clone:
   - Remote `metrics` collection `VariableCollectionId:23dd4f1d7d558983e7126d60febf23a1a99dcdf0/4304:1`: Tablet mode `4154:1`, Mobile mode `4154:0` (Desktop `4154:2`).
   - Local `Website / Site` collection `VariableCollectionId:2775:6104`: Tablet `2775:1`, Mobile `2775:2` (Desktop `2775:0`).
   - This scales type (text styles → Website/Type vars → remote metrics) and page padding automatically.
5. **Gotcha:** inner `Section` / `container-width` frames are FIXED-width (bound to container-width var = full viewport at tablet/mobile) → set `layoutSizingHorizontal='FILL'` on them in the clones or content overflows the page padding.
6. Mirror site CSS stacking (breakpoints: ≤991 = tablet, ≤767/479 = mobile) from `styles/*.css` in this repo. Known behaviors:
   - footer: top aside under nav row (tablet), bottom row stacks + lists equal-width 3-across (mobile)
   - page-header row → column (tablet); text-row inner → column (mobile)
   - cs-hero: lede → column (tablet); side shot hidden, main full width (mobile)
   - about-bio grid → column (tablet)
   - list-section/headline-row/changelog grids → single column (tablet)
   - carousel details 2-col (tablet) → 1-col, items 76cqw (mobile)
   - social proof stats 2-col (tablet)
   - ring CTA (PreFooterCTA Default): content column + headline 8xl (mobile)
   - feature row: stacks (mobile); logo row: label own line (mobile)
   - nav: links hidden <992 (menu button instead); open-panel lead/base → column (tablet), works section hidden (mobile)
7. Screenshot the set to verify; fix overflows (common: HUG text inside colophon rows, SPACE_BETWEEN instead of fixed gaps).

## SiteNav — in progress

Done: all 5 existing variants renamed with `, Viewport=Desktop`. Created:
- `State=Default, Dark mode=False, Viewport=Tablet` (3341:2, h=100) — looks right.
- `State=Default, Dark mode=False, Viewport=Mobile` (3341:13, h=90) — looks right (Nav Links hidden).
- `State=Open, Dark mode=False, Viewport=Tablet` (3341:24) — **needs fixing**: after stacking `Frame 68` (panel lead) vertically, the Nav List links overlap the work-cards column (`Frame 1171280008`) — the work column likely has `layoutPositioning=ABSOLUTE` or the lead frame kept FIXED height; also the base section (`Frame 9` with CONNECT/EXPLORE/FOLLOW + newsletter) overlaps after stacking — set children to HUG heights and the panel's second `container-width` frame to HUG/FILL vertical as needed. Root stays h=1200 (FIXED viewport height, fine) but inner content must fit.
- `State=Open, Dark mode=False, Viewport=Mobile` (3341:85) — same base-section overlap; work column + Nav Links hidden correctly; some content renders past the 480 frame edge (check clipsContent / FILL on panel children).

## Remaining

- Nav & Footer page: fix the two SiteNav Open variants above; PreFooterCTA (2969:9179 Default "ring" — scale the absolute-positioned `Ring` frame proportionally (rescale ≈0.43 tablet / ≈0.2 mobile) and stack the CTA content row on mobile; 3105:14949 Variant2 — stack text+buttons on mobile). PromoBar master is REMOTE (MPDS library `2509:78`) — cannot add local variants; needs doing in the MPDS library file or recreating locally.
- Hero Sections page: Hero (3077:14527 Type=Type3 + 2789:5282), CaseStudy-HeroSection (2923:7073), Bio/Hero-About (3109:7564), HomeHero (2864:7345).
- Page Components page: TextRow (10 types), ContentGrid (3), ListSection (3+items), ProjectList (2+items), Blockquote (7, already has a Breakpoint property — note: its variants are named `Breakpoint=XL - @1600 (1600-1999)`; consider aligning with Viewport naming), Content Images (8), ImageSection (13), SiteCompSection (2), Carousel (2), FeatureRow (3), ChangelogEntry (2), CreditGrid, SocialProof (2), Logo Row (2).
- Media Frame consolidation: swap raw rectangles/images in section components for Image Placeholder instances (PreFooterCTA ring already uses them).
- Figma MCP session id used so far: create a new `create_session` in a fresh Claude session.
