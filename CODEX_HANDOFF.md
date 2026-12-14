# FISHDI Portfolio - Codex Handoff

Last updated: 2026-12-14

Read this before modifying the project. Keep it current when architecture,
content, deployment, routes, assets, dependencies, or known issues change.

## Project Summary

This is the current FISHDI / 于迪 personal portfolio site based on the
`rbp-portfolio-main` template. It presents:

- AI visual design
- Brand visual work
- Catalog, poster, UI, video, and content creation directions
- A compact homepage with selected projects and a contact card
- A projects index and lightweight project detail pages

Preserve the current template visual structure unless the user asks for a
redesign.

## Current Visual Direction

- Minimal portfolio language from the React Bits Pro portfolio template
- Light/dark theme support, centered capsule navigation, generous spacing
- One centered 238 by 48 px capsule holds three page links and the theme
  button. A press opens the current selection immediately, whether idle
  or still moving. A click slides that same lens to the chosen link. After
  320 ms a long hold on another link previews the press point by sliding
  there without navigating. Horizontal drag takes over immediately. Letting go
  selects the nearest link once. Returning to the starting selection or
  canceling preserves the current route, including a project detail page.
  The theme button stays in the same capsule but outside the drag area.
- The theme toggle keeps the source `rbp-portfolio-main` 700ms circular reveal
  from the toggle button using `cubic-bezier(0.22, 1, 0.36, 1)`. Safari keeps
  the template CSS animation. Chrome and Edge 151+ use a transform-only reveal:
  a circular `::view-transition-group(theme-new)` scales outward while its
  image pair counter-scales, keeping the new page visually stationary without
  animating `clip-path`. The paired transforms use scale-ratio-adaptive
  keyframes so their interpolated product remains visually neutral instead of
  making the background bulge. During that 700ms reveal, `ShaderFlow` freezes
  its time phase and resumes from the same frame afterward; the visually static
  `PortraitMorph` render loop also yields GPU time to the transition. Outside
  that brief window, both WebGL effects run normally. Keep both browser paths
  visually synchronized.
- Large serif headings, restrained cards, subtle borders, soft motion
- A restrained FISHDI brand signal color is defined globally in
  `app/globals.css` as `--brand`, `--brand-strong`, `--brand-soft`, and
  `--brand-line`. Use it for navigation active states, small keyword emphasis,
  button hover/focus states, project tags, and fine dividers only. Keep the
  color local and restrained; do not turn the whole site into a high-saturation
  black-green style.
- Chinese body copy and captions use normal tracking. Paragraph wrapping
  defaults to `pretty` in the CSS base layer; short intros can use
  `text-balance`. `components/ui/no-orphan-text.tsx` groups the tail of plain
  strings or accepts a title split into short phrases. Keep punctuation and
  spaces in the phrases so the joined text reads like the original title.
- The homepage H1 has two lines: `AI 视觉设计` and `品牌内容设计`, with no
  slash at the break. The separate homepage greeting ends with `我是于迪`.
- The homepage portrait row to selected-project heading gap is 128px on
  mobile and 192px from `sm` (Hero bottom padding plus the main flex gap).
  Do not add a third top padding to the selected-project heading.
- Chinese page-level titles use the local `.font-cjk-title` utility from
  `app/globals.css`, backed by a stable system sans-serif CJK stack. This avoids
  mixed Fraunces/CJK fallback runs in mobile WebViews. Keep `font-serif` for
  Latin editorial text rather than applying it to Chinese title strings. The
  project uses local system font stacks only and must not depend on
  `next/font/google` or other remote font fetches unless the user explicitly
  asks.
- Current project images are placeholders and should be replaced later
- Real project images should preserve original color, not be forced through a
  green or grayscale filter

Avoid turning this back into a dashboard, resume page, or heavy case-study
system unless explicitly requested.

## Technology

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- Motion
- Lucide Icons
- next-themes
- Lenis
- OGL
- Matter.js (interactive About tool tags only)

The navigation adapts the MIT-licensed GlassLens motion and horizontal
refraction from [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass).
Keep the notice in `public/licenses/liquid-glass.txt`. Real Next.js links
retain their normal keyboard and modified-click behavior. The canvas is
decorative. A worker draws it with OGL and WebGL2, using a cached label
texture. The animation yields to CSS when workers, OffscreenCanvas or WebGL2
are unavailable, and to a static selection for reduced motion or forced
colors. Only theme changes should reset the lens, not Lenis scroll classes.
The link strip captures horizontal drags after 4 CSS px, leaving vertical
touch scrolling and pinch zoom to the browser. The worker uses separate
drag and slide springs, keeping velocity on release. No UI SDK or counter.

No environment variables are required for local development.

## Repository And Deployment

- GitHub repository: `https://github.com/80202313yudi-byte/yudi-website`
- Default branch: `main`
- Production domain: `https://xn--6kq660n.com/` / `https://于迪.com/`
- Deployment: pushes to `main` trigger `.github/workflows/deploy-pages.yml`
  to build and publish `out/` to GitHub Pages.
- Static export is enabled in `next.config.ts`
- Production URLs are generated without trailing slashes. Use `/projects` and
  `/projects/[slug]` rather than `/projects/`.
- Custom domain file: `public/CNAME`

## Local Commands

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
```

TypeScript excludes the generated `out/` export. Turbopack emits a copy of
the worker there, which must not be checked as a second source file.

Local preview:

```text
http://127.0.0.1:3000/
```

## Main Routes

- `/` homepage
- `/projects` project index
- `/about` about page
- `/projects/[slug]` lightweight project detail pages

Project detail pages are intentionally simple:

1. title and basic info
2. one main image
3. several detail images
4. short summary
5. previous / next project
6. return to all projects
7. contact card

Project detail images use `components/projects/project-image-lightbox.tsx`.
The detail page remains a server component for metadata/static params, while
the image frame is a client component. It renders `project.heroImage` and
`project.detailImages` as clickable frames, mounts one native modal dialog
on demand, and cycles only through the current project's gallery in the order
`[project.heroImage, ...project.detailImages]`. The lightbox supports close,
previous/next buttons, Escape, keyboard arrow navigation, tap/click to zoom
to 2x, mouse-wheel zoom up to 4x, and drag within the contained image bounds.
The zoom/reset control retains focus. Closing returns focus to the opener.
Keep future zoom/pan changes inside the client component;
do not convert the route page itself to a client component.

Project detail links preserve their browsing context with a `from` query:
homepage selected-project cards link to `/projects/[slug]?from=home` and the
project archive links to `/projects/[slug]?from=projects`. Because the site is
statically exported for GitHub Pages, the detail return buttons are implemented
as a client component in `components/projects/project-return-link.tsx`; it reads
`window.location.search` and uses query targets
(`/?returnTo=featured-project-[slug]` or
`/projects?returnTo=all-project-[slug]`) so users land near the card they
opened without triggering native hash-anchor scrolling. Entering a project
detail page must not include a hash and must scroll to the top; only leaving a
detail page uses `returnTo` query params to restore the original card context.
The homepage "查看全部" button links to `/projects?scroll=top` with
`scroll={false}`; `SmoothScroll` performs one top reset and then removes the
temporary query param so entering the archive starts at the top without hash
or double-scroll jitter. The return target receives focus without another
scroll. Leave `#main-content` navigation to the browser; each main element
has `tabIndex={-1}` to support the skip link.

Do not add `/works` routes to this template version unless the user explicitly
asks.

## Important Files

```text
app/page.tsx
app/globals.css
app/about/page.tsx
app/projects/page.tsx
app/projects/[slug]/page.tsx
components/projects/projects.tsx
components/hero/hero.tsx
components/hero/portrait-morph.tsx
components/contact/contact-button.tsx
components/contact/contact-ctas.tsx
components/contact/contact-card.tsx
components/layout/nav.tsx
components/layout/nav.module.css
components/layout/use-nav-lens.ts
components/layout/nav-lens.worker.ts
components/layout/nav-lens-shader.ts
components/projects/project-image-lightbox.tsx
components/ui/gradual-blur.tsx
components/ui/no-orphan-text.tsx
components/ui/typewriter-rotating-text.tsx
lib/config.ts
lib/motion.tsx
lib/webgl.ts
lib/projects.ts
lib/metadata.ts
public/CNAME
.github/workflows/deploy-pages.yml
```

Homepage SEO metadata lives in `app/page.tsx` and uses an absolute title:
`于迪 FISHDI｜AI 视觉设计师与品牌内容创作者`. Shared defaults and Open Graph /
Twitter helpers live in `lib/metadata.ts`.

## Project Data

All project cards and detail pages share one source:

```text
lib/projects.ts
```

Each project currently uses:

- `slug`
- `title`
- `category`
- `year`
- `description`
- `cover`
- `coverAlt`
- `coverRatio`
- `heroImage`
- `detailImages`
- optional `roles`, `deliverables`, and `summary`

The card footer is derived from category and year. When real project assets
are ready, replace images and captions there first.

Homepage selected projects and the `/projects` index both render through
`components/projects/projects.tsx`. The single column uses each project's
`coverRatio`. From `md`, each pair has 4:3 frames with contained images.
CSS subgrid aligns the header, cover, title, description and meta rows
through the FadeIn wrapper, with a flex fallback. Keep DOM and visual
reading order in sync.

The homepage portrait morph lives in `components/hero/portrait-morph.tsx`.
Desktop fine-pointer devices use hover. Touch/no-hover devices get a single
IntersectionObserver-triggered demo when the portrait enters view, plus tap to
toggle the morph state. Rendering stops when settled or offscreen. The
static portrait stays underneath for loading, reduced motion or WebGL loss.
Use `lib/webgl.ts` to create and release the portrait and background renderers.

The top of the About page uses `components/about/polaroid-strip.tsx` as a
six-card creative-capability strip rather than empty placeholder polaroids. The
cards cover composition, hierarchy, storytelling, identity, AI visual work,
and delivery with restrained line-art details and the local brand accent.
Desktop fine-pointer users get a light inspiration-card interaction: hover
lifts the focused card, applies cursor-based tilt, wakes the group with tiny
offsets, reveals one short explanation, and runs small line-art micro-motion.
Wide screens (72rem and up) show six cards in one row, tablets use two rows
of three, and mobile keeps the first four in a 2x2 grid with tap-to-toggle.
Keep Chinese capability labels intact and allow English to wrap below them.
Reduced-motion users keep static transforms with simple
focus/active highlighting and no tilt or icon animation.

The homepage Hero uses `components/ui/typewriter-rotating-text.tsx` only for
the small positioning keyword after `聚焦`. It types, holds, deletes, and cycles
through `内容封面包装`, `AI 视觉系统`, `品牌识别设计`, and `作品页面设计` without
the old RotatingText pill background, border, or shadow. Reduced-motion users
see the first keyword statically.

`components/ui/gradual-blur.tsx` is a local React Bits-style GradualBlur
adaptation. It is currently used only on the homepage Hero bottom edge and the
project detail hero image edge. It uses global styles in `app/globals.css`,
does not import `mathjs`, does not inject CSS at runtime, and should not be
applied to every project card or as a page-wide overlay.

Hero and contact-card actions share `components/contact/contact-ctas.tsx`,
`components/contact/contact-button.tsx` and `CONTACT_EMAIL` in `lib/config.ts`.
It uses the original `rbp-portfolio-main (1).zip` morphing email-copy effect:
one `motion.button` with `layout` and `AnimatePresence`, hover/focus reveal from
`联系我` to the email state, and click-to-copy feedback on desktop-sized
fine-pointer viewports with at least 27rem available in the button row.
On narrow or coarse-pointer layouts, the button does not
expand to the long email address; tap/click copies the email and shows the
fixed-width `邮箱已复制` state only after a confirmed copy. A failed
clipboard write and failed fallback report `复制失败`. Do not
replace this with custom CSS width animations unless the user explicitly asks.

Reduced motion is centralized in `lib/motion.tsx` through
`ReducedMotionProvider`. Components that create sustained or complex animation
must call `useReducedMotion()`:

- `ShaderFlow` stops its frame loop offscreen or when the tab is hidden.
  Reduced motion and unavailable WebGL use a static fallback.
- `PortraitMorph` falls back to the static `/fishdi-portrait-default-v9.webp`
  portrait if WebGL or
  OGL initialization fails, so the page must not crash on no-WebGL devices.
- `Stack` uses Matter.js only for fine-pointer hover screens at least 48rem
  wide with normal motion. Pause offscreen, dispose input handlers on reset,
  and let the static layout wrap all nine tags without a fixed height.
- `FadeIn` / `ScaleUnblur` render static wrappers.
- `PolaroidStrip`, `Experience`, `Nav`, `SmoothScroll`, and contact CTA layout
  effects disable transform, spring, view, or layout animation while preserving
  content and interaction.
- The About `Stack` tool chips use local text badges (`Ps`, `Ai`, `GPT`, etc.)
  instead of external icon hotlinks to avoid broken image requests and console
  404s.
- `GradualBlur` removes backdrop-filter layers for reduced-motion users and
  falls back to a subtle background-color gradient.

## Current Project Slugs

- `brand-system`
- `editorial-product-content`
- `ai-visual-experiment`
- `ui-concept-exploration`
- `motion-content-packaging`
- `fishdi-personal-brand`

## Known Follow-Ups

- The active matched 1254x1254 homepage portrait pair is stored as
  `public/fishdi-portrait-default-v9.webp` and
  `public/fishdi-portrait-wave-v9.webp`. The default uses a closed-mouth smile at
  the laptop; the hover version keeps the same orange home-studio composition
  while adding a raised open hand and a natural teeth-showing smile. Both are
  optimized WebP files and are wired through `components/hero/hero.tsx`.
  Earlier generated revisions remain available for comparison.
- Replace remote Dribbble placeholder project images with owned project assets
- Replace placeholder social links in `components/contact/contact-card.tsx`
- Replace public Gmail if the user does not want it visible

The active browser/shortcut icon uses the user's blue line-art avatar. Next.js
file-convention assets live at `app/icon.png` and `app/apple-icon.png`; PWA
manifest variants live at `public/fishdi-avatar-192.png` and
`public/fishdi-avatar-512.png`. All variants use a light-gray rounded-square
tile with transparent outer corners, matching the familiar app-icon treatment
while allowing the browser's existing background color to remain visible. Site
titles, manifest names, and existing theme/background colors remain unchanged.

## Change Log

- 2026-12-14: GitHub Pages release for the reviewed layout and interaction
  fixes, revised homepage greeting and headings, shared project links, and
  v9 portraits. This includes the previously local-only changes below.
- 2026-12-14: Removed the `/ FISHDI` suffix from the homepage greeting only.
- 2026-12-14: Slightly reduced the eyes in both homepage portraits. The v9
  pair keeps the original framing and expressions; the previous WebPs
  remain available. No changes to the portrait interaction or layout.
- 2026-12-14: Unified the project link in every contact card with the
  homepage hero label `查看全部作品`. Kept the `/projects` destination and
  tightened spacing in narrow contact rows to keep both buttons together.
- 2026-12-14: Removed the homepage `精选项目` subtitle and its gap so the
  centered heading leads directly into the project grid.
- 2026-12-14: Renamed only the homepage hero link to `查看全部作品`,
  keeping its `/projects` destination and other button labels unchanged.
- 2026-12-14: Removed the H1 slash and unused template code. Consolidated
  contact actions, corrected copy feedback, fixed keyboard navigation and
  image zoom, kept all tool tags visible and paused idle rendering. Local only.
- 2026-12-14: Refined Chinese spacing and phrase breaks across the portfolio,
  reduced the homepage gap, aligned project pairs, and fixed About labels
  and contact actions on narrow screens. Navigation unchanged. Local only.
- 2026-12-14: Released the approved single-capsule navigation for GitHub
  Pages, including the first-click fix, continuous drag and the Liquid
  Glass UI license notice. No changes to page content or routes.
- 2026-12-13: Fixed missing motion on the first click after a pause. Idle
  and repeated presses now reuse the same lens; long presses no longer
  place it directly at the destination.
- 2026-12-13: Matched the recorded GlassTabs gesture on the three nav links:
  continuous mouse/touch drag, off-center holds, spring settling on release
  and cancellation without navigation. Verified on the local static export.
- 2026-12-13: Replaced the SVG navigation filter with a worker-driven
  GlassLens adaptation. Added continuous refraction, hold and cancellation
  feedback, and a CSS fallback. Excluded generated exports from type
  checking for repeat builds.
- 2026-12-13: Reunited the theme button and page links in one capsule.
  Added a sliding liquid selection to the three links only, preserving
  existing labels, colors, routes and theme reveal.
- 2026-12-13: Tried a separate theme button with a temporary glass merge
  in a local preview. Superseded by the single capsule above.
- 2026-08-17: Refined all avatar icon variants into a light-gray rounded-square
  tile with transparent outer corners, matching the user's browser reference
  while preserving the avatar artwork, labels, and browser/theme background.
  Not published.
- 2026-08-17: Replaced the legacy triangle/menu favicon assets with the user's
  blue line-art avatar. Added tightly cropped 512px browser, 180px Apple, and
  192px/512px PWA PNG variants; updated metadata and the web manifest without
  changing site text, shortcut names, or theme/background colors. Not published.
- 2026-08-17: Replaced the homepage Hero portraits with the user's final orange
  3D cartoon pair. Converted both supplied 1254x1254 PNGs to quality-90 WebP as
  `public/fishdi-portrait-default.webp` and
  `public/fishdi-portrait-wave.webp`, then updated the Hero sources while
  preserving the existing WebGL hover/touch morph interaction. Not published.
- 2026-08-17: Added `public/fishdi-portrait-default-3d-v8.png` and
  `public/fishdi-portrait-wave-3d-v8.png`, restoring the earlier Hero portrait's
  three-quarter seated composition, left-of-center placement, and lower-right
  laptop foreground. The matched pair remains inactive and was not published.
- 2026-08-17: Added the user-selected matched 3D portrait pair as
  `public/fishdi-portrait-default-3d-v7.png` and
  `public/fishdi-portrait-wave-3d-v7.png`. Both are 1254x1254; the first is the
  supplied no-wave portrait and the second adds a five-finger wave with a
  natural teeth-showing smile while preserving the warm studio composition.
  The pair remains inactive and was not published.
- 2026-08-17: Added `public/fishdi-portrait-wave-3d-v6.png`, a 1254x1254
  midpoint refinement between the childlike v4 and overly mature v5. It keeps
  approachable Q-style softness while reading as a young adult and remains an
  inactive candidate.
- 2026-08-17: Added `public/fishdi-portrait-wave-3d-v5.png`, a 1254x1254
  young-adult refinement of the 3D waving portrait. It reduces the oversized
  eyes and childlike facial proportions while retaining the blind-box material,
  warm studio setting, dark hoodie, and closed-mouth smile. It remains inactive.
- 2026-08-17: Added `public/fishdi-portrait-wave-3d-v4.png`, a 1254x1254
  premium 3D chibi/blind-box waving portrait based on the user's supplied style
  references, with natural warm studio lighting, short black hair, a dark
  pullover hoodie, and a closed-mouth smile. It remains an inactive candidate.
- 2026-08-17: Added `public/fishdi-portrait-wave-v3.png`, a 1254x1254 cartoon-
  leaning revision with cleaner linework, simplified cel-shaded skin, and the
  approved closed-mouth smile. It remains an inactive candidate and was not
  published.
- 2026-08-17: Added `public/fishdi-portrait-wave-v2.png`, a 1254x1254 revision
  of the generated waving portrait with a natural closed-mouth smile and no
  visible teeth. The image remains an inactive candidate; the previous v1 is
  retained for comparison and the live Hero was not changed.
- 2026-08-17: Generated a matched pair of identity-preserving homepage portrait
  candidates from the user's supplied photo. The default and waving images are
  both 1254x1254 and are stored as `public/fishdi-portrait-default-v1.png` and
  `public/fishdi-portrait-wave-v1.png`; they are not active on the site yet.
- 2026-08-17: Replaced the Chrome/Edge 151+ clip-path theme reveal with a
  compositor-friendly transform/counter-transform circle. The reveal still
  starts at the theme button and follows the original 700ms timing, while
  Safari and other browsers retain the template CSS animation. Transition-only
  attributes now remain in place until `ViewTransition.finished`, preventing a
  one-frame default-style flash after the transform animations complete. The
  paired transform animations now share one timeline start, use an exact
  `scale(1)` endpoint, and align their geometry to physical pixels so the live
  page does not shift when the completed snapshot is removed. Adaptive
  scale-ratio keyframes remove the counter-scale interpolation bulge, and the
  background shader now holds one visual phase through the reveal before
  resuming.
- 2026-08-14: Added a Chromium-only WAAPI driver for the light/dark circular
  reveal while retaining the existing Safari CSS path. Chrome and Edge now
  animate the same button-centered circle directly on the view-transition
  pseudo-element. Follow-up tuning promotes the clip to its own compositor
  layer, keeps the flowing shader live at a stable 30fps, pauses the static
  portrait renderer only during the 700ms reveal, and avoids redundant shader
  color reads caused by transition-coordinate style mutations.
- 2026-08-04: Replaced only the light/dark theme toggle behavior and button
  styling with the exact `rbp-portfolio-main.zip` implementation: restored its
  700ms reveal curve, native `startViewTransition` call, and neutral toggle
  hover style. All other site behavior and visuals remain unchanged.
- 2026-07-24: Removed the theme-transition WebGL freeze and static canvas
  capture fallbacks so the original flowing background and portrait rendering
  remain active. Kept the 700ms linear circular reveal.
- 2026-07-24: Changed the theme reveal timing function from the template's
  ease-out curve to `linear`, so the circle radius expands at a constant speed
  without the visible mid-animation slowdown.
- 2026-07-24: Moved the theme performance optimization ahead of the native View
  Transition snapshot: WebGL canvases now freeze and use static capture
  fallbacks before the old/new root images are created. Restored the template's
  original 700ms reveal curve and removed the extra full-screen compositor
  hints that increased texture pressure on high-resolution displays.
- 2026-07-24: Optimized the circular light/dark theme reveal without changing
  its visual direction: shortened it from 700ms to 520ms, added compositor
  hints to the clipped snapshot, and paused background/portrait WebGL rendering
  during the transition to reduce GPU contention.
- 2026-06-26: Removed `next/font/google` so offline/static builds use only local
  system font stacks, and added WebGL capability/error fallbacks so
  `ShaderFlow` and `PortraitMorph` degrade to static visuals instead of
  throwing a Next.js application error on no-WebGL devices.
- 2026-06-26: Applied the scoped FISHDI bugfix prompt: corrected the projects
  archive top spacing class, restored About page FadeIn reading order, rendered
  external contact social links as plain anchors, preloaded the portrait hover
  image, fixed the Experience collapsed peek height, and documented the
  project-specific `detailImages` asset follow-up.
- 2026-06-25: Re-copied the About `常用工具` Stack behavior from the original
  template's Matter.js implementation, including the compact rounded frame,
  falling chips, drag interaction, and reset button, while keeping text-badge
  icons instead of remote logo images to avoid broken images.
- 2026-06-25: Restored Matter.js physics in the About `常用工具` Stack while
  removing all image-based tool icons. Tool badges now use local text
  abbreviations only, preventing broken image icons and external logo requests.
- 2026-06-25: Rebuilt the About `常用工具` Stack as a static scattered tool
  tag wall with colorful local text-badge pills, a wide rounded container,
  reset-triggered entrance animation, desktop hover lift, and mobile flex-wrap
  fallback without external logo images or Matter.js physics.
- 2026-06-25: Updated the About `创作工具` Stack chips to mirror the original
  template's Stack demo labels and color rhythm while keeping stable local text
  badges instead of remote logo images.
- 2026-06-25: Split the contact email button into a desktop-only implementation
  that matches the original template's Motion layout reveal and a separate
  mobile-only copy button, removing the old fine-pointer runtime branch that
  could make the reveal timing inconsistent.
- 2026-06-25: Restored the desktop contact email reveal timing and layout
  structure to match the original `rbp-portfolio-main (1).zip` button more
  closely, while keeping the mobile/touch fallback as a fixed-width copy state.
- 2026-06-25: Restored desktop contact-card CTA alignment to the previous
  left-aligned layout while keeping the mobile CTA buttons in one centered,
  no-wrap horizontal row.
- 2026-06-25: Changed the contact-card CTA layout back to a single horizontal
  row on mobile as well as desktop, keeping `联系我` and `查看项目` centered,
  no-wrap, and width-to-content now that the mobile email button no longer
  expands.
- 2026-06-25: Updated the contact-card headline rhythm to a fixed two-line
  phrase, `一起` / `把想法做出来。`, so mobile no longer relies on natural line
  breaking for the title.
- 2026-06-25: Centered the contact-card CTA stack on mobile so the middle
  `查看项目` button keeps its natural content width instead of inheriting the
  desktop left-aligned wrapping layout; desktop still returns to the horizontal
  CTA row from the `sm` breakpoint up.
- 2026-06-25: Fixed the contact card headline on mobile by splitting
  `一起把想法` and `做出来` into responsive no-wrap title lines, preventing the
  Chinese word `想法` from being split across lines while preserving the wider
  desktop layout.
- 2026-06-25: Split the contact email-copy button behavior by interaction
  context: desktop/fine-pointer keeps the original hover/focus email reveal,
  while mobile/small viewports use a fixed-width click-to-copy state that
  changes from `联系我` to `邮箱已复制` without expanding the email or shifting
  neighboring CTA buttons.
- 2026-06-25: Upgraded the About-page creative-capability cards into a
  restrained inspiration-card interaction with desktop hover lift/tilt, group
  wake offsets, muted sibling cards, short detail reveals, line-art micro-motion,
  mobile tap-to-toggle for the first four cards, keyboard activation, and
  reduced-motion static fallbacks.
- 2026-06-25: Extended the project detail Lightbox with mouse-wheel zoom,
  cursor-centered scaling, drag-to-pan for zoomed images, a zoom percentage,
  and a reset control while preserving the server-rendered detail page and
  existing gallery carousel behavior.
- 2026-06-25: Added a portal-based project image lightbox for
  `/projects/[slug]`. The hero image and all detail images are clickable,
  cycle within the current project gallery, and support close, previous/next,
  Escape, and keyboard arrow navigation while keeping the detail page server
  rendered for metadata and static export.
- 2026-06-25: Replaced the homepage Hero RotatingText pill with a lightweight
  text-only typewriter keyword loop after `聚焦`, using the keyword order
  `内容封面包装`, `AI 视觉系统`, `品牌识别设计`, `作品页面设计`, a subtle green
  cursor, and a static reduced-motion fallback.
- 2026-06-24: Replaced Fraunces-backed Chinese page title styling with a stable
  local CJK sans-serif title utility across homepage projects, project archive,
  project detail, About, and contact headings to prevent mixed glyph weight and
  font fallback in mobile WebViews.
- 2026-06-24: Updated project-card detail links and detail-page return buttons
  to preserve homepage-selected versus `/projects` archive context through
  `from` query params and card-specific return targets. Added a second return
  button below the previous/next pager and a Lenis-safe hash scroll fallback so
  returns land near the opened card instead of the archive top.
- 2026-06-24: Made project-detail entry links explicitly use normal top-scroll
  navigation and added a Lenis-safe top reset for `/projects/[slug]` routes with
  no hash, keeping the rule clear: entering details starts at the top, returning
  from details uses card-specific return targets.
- 2026-06-24: Replaced detail-page return hash anchors with `returnTo` query
  params and a single Lenis-aware layout scroll, preventing native hash scroll
  and custom offset correction from double-running and causing visible jitter.
  The `returnTo` param is removed after the one-time positioning so returned
  URLs stay clean.
- 2026-06-24: Updated the homepage "查看全部" archive entry to use a temporary
  `/projects?scroll=top` query plus a single Lenis-aware top reset, then clear
  the query so the projects archive opens at the true page top without affecting
  project-detail return positioning.
- 2026-06-24: Replaced the About page's empty dotted polaroids with six
  lightweight creative-capability cards for composition, hierarchy,
  storytelling, identity, AI visual work, and delivery, including restrained
  brand-accent line art, responsive bilingual labels, desktop-only hover lift,
  and a static reduced-motion fallback.
- 2026-06-24: Added a local `GradualBlur` client component with global CSS,
  integrated it only into the homepage Hero bottom edge and project detail hero
  image edge, lowered the effect on coarse-pointer/mobile devices, and disabled
  blur layers for reduced-motion users.
- 2026-06-24: Added a local React Bits-style `RotatingText` client component
  using the existing `motion` dependency, integrated it only into the homepage
  Hero positioning capsule, disabled automatic rotation for reduced-motion
  users, and kept the styling as a restrained border/backdrop pill.
- 2026-06-24: Adjusted the Hero RotatingText capsule so the pill width follows
  the active keyword instead of using a fixed minimum width, matching the React
  Bits interaction more closely without adding layout overflow.
- 2026-06-24: Connected reduced-motion handling across motion primitives,
  ShaderFlow, Matter.js tool stack, PolaroidStrip, Experience, Nav, Lenis
  smooth scroll, and contact CTA layout effects so complex RAF/WebGL/physics
  animation is replaced with static or instant states for users who prefer
  reduced motion. Also replaced external Stack tool icons with local text badges
  to remove broken icon requests.
- 2026-06-24: Restored the restrained FISHDI brand-color token system after
  clarifying that only the old full black-green visual direction should be
  avoided, not the local brand accent itself.
- 2026-06-24: Changed the `/projects` archive page hero heading from
  `近期作品` to `全部作品`.
- 2026-06-24: Strengthened homepage SEO metadata with a full absolute Chinese
  title, more specific description, and shared Open Graph / Twitter basics from
  `lib/metadata.ts`.
- 2026-06-24: Restored the contact email reveal/copy interaction directly from
  `rbp-portfolio-main (1).zip`, keeping only the real email address and Chinese
  labels while removing the custom CSS width-animation version.
- 2026-06-24: Added a mobile/touch fallback for the homepage portrait morph:
  no-hover devices get one restrained in-view demo plus tap-to-toggle, while
  desktop hover remains unchanged and `prefers-reduced-motion` stays static.
- 2026-06-24: Replaced the shared project-list CSS columns waterfall with a
  stable one-column/mobile and two-column/desktop CSS Grid layout so homepage
  selected projects and the `/projects` index read in strict data order.
- 2026-06-24: Stabilized `font-serif` title typography by wiring Fraunces to a
  local Chinese serif fallback stack and verifying all current page/detail
  headings compute to the same family chain without remote font dependencies.
- 2026-06-24: Added global Chinese typography wrapping rules and a reusable
  `NoOrphanText` helper, then applied it to project cards, detail pages, contact
  headings, hero helper copy, project index copy, and About list metadata to
  prevent single-character orphan lines across desktop and mobile widths.
- 2026-06-24: Refined homepage Hero copy from generic role labels to a more
  specific portfolio positioning: `AI 视觉设计 / 品牌内容设计`, with supporting
  copy about turning role settings, brand information, and content ideas into
  publishable images, pages, and cover systems.
- 2026-06-24: Added a restrained FISHDI brand color system through global CSS
  tokens and applied it consistently to navigation active states, key homepage
  emphasis, project labels, detail metadata, button hovers, contact links, and
  subtle dividers without changing the overall template structure.
- 2026-06-22: Added lightweight `/projects/[slug]` project detail pages, shared
  project data in `lib/projects.ts`, static GitHub Pages deployment config,
  `public/CNAME`, and this handoff file.
- 2026-06-22: Published through GitHub Pages and aligned static export URLs to
  no-trailing-slash paths for the production domain.
