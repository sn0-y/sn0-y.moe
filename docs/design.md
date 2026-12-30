# Design

A static site. Astro renders every page to HTML at build time, and demos load only when a visitor
switches to Live.

| Look at | For |
| --- | --- |
| [design-system/README.md](design-system/README.md) | The look: rules, tokens, components, wording |
| [site/README.md](site/README.md) | Working home and Prize draw prototypes, with approval history and build instructions |

Both need a web server: `python3 -m http.server 8000 --directory docs`, then open
<http://localhost:8000/site/> or <http://localhost:8000/design-system/>.

## Architecture

```mermaid
flowchart LR
    V[Visitor] --> S["Static HTML and CSS, light emblem<br/>(Frozen)"]
    S -- Live switch or Go live --> L["Change of mode<br/>(gradient edge, emblem turning)"]
    L -- dynamic import --> M["Live module"]
    M -- first screen --> I[Moving ice and breaking emblem]
    M -- when near the screen --> D[Project demos and servers]
    L -- load fails --> F[Page stays Frozen, message shown]
```

There is no server, database or sign-in. Demo state stays in the browser, and nothing a
visitor types is sent anywhere.

## Stack

Decided in [ADR-004](decisions/ADR-004-typescript-preact-demos.md).

| Part | Choice |
| --- | --- |
| Site | Astro 7 in `apps/web`, static output |
| Language | TypeScript, strict. Version 6 until `astro check` supports 7 |
| Styles | `tokens.css` and `components/bundle.css` from the design system. No Tailwind |
| Demos | Preact for controls and text, plain TypeScript for rules and drawing |
| First screen in Live | Ice, emblem and glass in plain TypeScript, no Preact |
| Checks | Biome for lint and format, `astro check` for types, Bun for rules, Playwright for the page |
| Scaffold | Better-T-Stack with Astro, Turborepo, Biome and Bun |
| Hosting | Static build served by nginx from the root `Dockerfile`, on the owner's Dokploy at `sn0-y.moe`. Steps in [deploy.md](deploy.md) |

Scaffold command, run in a scratch directory and then copied in, so it doesn't overwrite this repo's files:

```bash
bun create better-t-stack@latest portfolio --frontend astro --backend none --runtime none \
  --api none --database none --orm none --auth none --payments none \
  --addons turborepo biome --examples none --db-setup none \
  --web-deploy none --server-deploy none --package-manager bun --no-git --no-install
```

Then make these changes. A trial run on 22 December 2026 passed install, lint, types, tests and build
with them, and issue 5 added Playwright.

**Remove**

- The server: `@astrojs/node` and its adapter. Set `output: 'static'`.
- varlock: its packages and catalog entry, its Astro integration, and the `postinstall` and
  `env:generate` scripts. v1 has no secrets.
- `apps/web/.env` and `.env.schema`. The workspace checks refuse `.env` files.
- Tailwind: its packages, the Vite plugin, `global.css` and its two settings in `biome.json`.
- `zod`, which nothing uses, and the sample layout and header.

**Add**

- `bun add --cwd apps/web preact @astrojs/preact`
- `bun add --cwd apps/web -d @types/bun @playwright/test`
- In `astro.config.mjs`: `site: 'https://sn0-y.moe'` and the `preact()` integration.
- In `apps/web/tsconfig.json`: `"jsx": "react-jsx"`, `"jsxImportSource": "preact"` and
  `"types": ["bun"]`. Without the last one, `bun:test` isn't found.
- In `biome.json`: check only `apps`, `packages` and the root JSON files. Otherwise Biome also rewrites
  the project method, skills and issue templates, and fails on the prototype.
- In `biome.json`: turn off `noUnusedImports` and `noUnusedVariables` for `.astro` files only. Biome
  doesn't read the template, so it calls every import used there unused.

**Keep**

- Our README and `.gitignore`, with theirs merged in.
- The script names. `.agents/project.json` already uses `check-types` and `build`, and
  `bunx biome check .` for lint.
- Name Playwright files `*.e2e.ts` and set `testMatch` to that. `bun test` would pick up `*.spec.ts`.

## Structure

| Path | Holds |
| --- | --- |
| `apps/web/src/pages/index.astro` | Home |
| `apps/web/src/pages/work/[slug].astro` | One page for each of the seven projects |
| `apps/web/src/components/scenes/` | The scene of each project: one `<slug>.astro` file auto-discovered by `[slug].astro`, containing one inline SVG with a state for each step |
| `apps/web/src/components/home/` | The sections of the home page |
| `apps/web/src/components/stills/` | The still of each demo and of the servers. A demo task replaces its own |
| `apps/web/src/components/LiveDemo.astro` | Goes around a still that Live replaces: marks it with `data-demo` and adds the "Go live" link and its message |
| `apps/web/src/layouts/Layout.astro` | What every page shares: metadata, theme, menu. Takes `title`, `description` and an optional preview `image` |
| `apps/web/src/content/work/*.md` | Project text and metadata |
| `apps/web/src/assets/work/` | Their pictures, except Floe's in `assets/floe` |
| `apps/web/src/styles/` | Page styles. Tokens and components are imported from `docs/design-system` |
| `apps/web/src/scripts/site.ts` | The two switches, and the links from a role to its projects. With the five files below, the only script Frozen loads, plus the small helper Vite adds to fetch Live |
| `apps/web/src/scripts/change.ts`, `emblem.ts`, `marker.ts`, `menu.ts`, `press.ts` | The change between modes, the emblem in Frozen, the sliding marker on the project index and project steps, the line under the current menu link, and presses by key or finger. Part of the script Frozen loads |
| `apps/web/src/live/index.ts` | The Live module: `start()` runs every part of Live and returns a function that stops them |
| `apps/web/src/live/demos.ts` | Finds each demo's folder, and starts, stops and isolates the demos |
| `apps/web/src/live/first-screen/` | The ice, the emblem and the clear glass: one file each, their shared loop in `follow.ts` and their movement in `rules.ts` |
| `apps/web/src/live/movement.ts`, `steps.ts` | Movement below the first screen, and playing the steps of a scene |
| `apps/web/src/live/mount.tsx`, `kit.ts` | Shared demo code: a Preact component as a demo module; token values, theme changes and reduced motion |
| `apps/web/src/live/demos/<name>/` | One demo: `Demo.tsx`, `rules.ts`, its styles and, where it draws, `draw.ts`. The styles are a CSS module, `Demo.module.css`, or `demo.css` for the race. Astro puts them in every page, so keep them short. `<name>` is the `demo` of its project, or `servers` |
| `apps/web/tests/` | Bun tests for the rules, and Playwright tests in `e2e/` |

Project metadata: `title`, `summary`, `status` (`live`, `in-development`, `not-in-use`), `order`, `facts`
(label and value, in order), `stepsTitle`, `steps` (name and text), `stepsOrdered` (false when the steps
are versions to compare), `links`, `image`, `imageDark` (optional, for the dark themes), `imageAlt`, `demo`
(optional). The five answers are the Markdown body, one `##` heading each. Status and stack are shown
as facts.

There is one copy of the tokens, in `docs/design-system`, and the app imports it from there
as `@design/...`.

## From prototype to site

The prototype in `docs/site` settles how each demo looks, what it says and what it does. The code is
written again, one demo per task.

| Prototype | Becomes |
| --- | --- |
| `js/site.js` | `scripts/site.ts` |
| `js/live.js`, `js/kit.js` | The Live module: starts, stops and isolates each demo |
| `js/emblem.js`, `js/glass.js`, `js/demos/ice.js` | First-screen effects, plain TypeScript (FR-15) |
| `leak.js`, `honeypot.js`, `race.js` | A Preact demo, with its method in `rules.ts` and its canvas in `draw.ts` |
| `access.js`, `floe.js`, `servers.js`, `map.js` | A Preact demo, with its behaviour in `rules.ts` |
| Demo markup pasted into `index.html` | `<Demo />` rendered by Astro at build time, without a client directive |
| `img/*.webp` | Kept, for the stills that are drawings |

Rules for every demo:

- `rules.ts` never touches the page, so Bun can test it.
- State lives in the component. Nothing builds HTML from strings.
- A status message is one element that stays in place and changes its text, so screen readers announce it.
- Anything done by dragging can also be done with a keyboard.
- An effect the browser doesn't support is done another way or left out. It is never a button that does nothing.

## Home page

| Order | Section | Frozen | Live |
| --- | --- | --- | --- |
| 1 | First screen | Brand, one line, emblem that glints, then rests | Ice parts around the pointer; the emblem breaks and mends |
| 2 | Work | One project at a time from a list of seven, with a still. The marker slides to the chosen one | Each demo running, and one project blending into the next |
| 3 | Servers | A drawing of the three servers | One request travels by itself, then follow another, or switch a server off |
| 4 | Experience | Roles that open | Roles that unfold |
| 5 | Contact | Email, LinkedIn, GitHub | The same |

In Live, the heading of each section softens from cut letters to round ones as it comes into view.

### OO Moderation Center

Use `oo-moderation-center` for the page and scene, and `moderation` for the demo. Add the seventh
radio to Work in source order. Keep the final item reachable on narrow screens and allow its
title to wrap. Link the Ordinary Oddness role to the page using the existing project chip.

The Work still pairs a reported drawing with its case record. Use the five stages in the
[showcase](content.md#oo-moderation-center-showcase) for the opening scene. Draw the reported post,
a claim mark, the attached evidence, the review decision and the private notice. Keep the same
drawing and fictional case number throughout. Use existing line, paper and accent tokens.

On the project page place “What the bot handles” after the demo and before Facts. Render the
showcase groups as native details with visible summaries and the first open. Keep the five
case-study questions separate. Work gets the compact demo and a link to the full case study.
Use one typed collection of examples for both the static list and the Live selector. Keep
project-specific fields optional so other projects retain their existing layout.

In Live use a labelled native “Explore” select above one example at a time. Start with Reports.
Keep the selector in place, show the role and current state in words, and make the next action
a real button. Announce the result politely. Preserve focus when possible, moving it to the
next relevant control when its predecessor disappears. Show Reset for each changed example.
Use a local reducer for the case timeline. Derive both views from the same events, omitting
internal fields from the member rendering. Other examples start with their own fictional data.
Use the existing tokens, ordinary document flow, reduced motion and 44 px targets. No live
service calls. Test each branch and reset, private fields, switching examples, and static access.

In the Rules example, use a labelled native rule selector and a preview with a Post reminder button. Replace
the preview with the posted message and four language buttons. Keep focus on the first language
button after posting. Mark the selected button with aria-pressed. Announce the private reply in
a polite live region with the correct lang attribute. Reset returns focus to the selector.
Use the same component on both surfaces. No account, free text, network or persistence.
Test every translation, replacing a reply, reset, keyboard focus and the seven-project navigation
loop with and without scripts. Check the compressed script and home transfer budgets.

## Project pages

A spec sheet you can use, at `/work/<slug>`. Its text is in [content.md](content.md#project-pages).

| Order | Part | Frozen | Live |
| --- | --- | --- | --- |
| 1 | Opening | Title, summary and links on one side, the project's scene on the other, with the ice behind them | The ice parts around the pointer |
| 2 | Steps, under the scene | Radio buttons in a row. The chosen one is marked, its text shows below, and the scene shows that step | The scene moves from step to step. "Play the steps" goes through them |
| 3 | Demo | The project's picture, with "Go live to use this one." | The demo, running |
| 4 | Facts | A `<dl>`, one hairline between rows | The same |
| 5 | Five questions | One `<details>` each. The first starts open | They unfold |
| 6 | Next project | A link | The same |

A scene is one self-contained file `apps/web/src/components/scenes/<slug>.astro` matching the project's
filename in `content/work/`. `[slug].astro` discovers scenes automatically with `import.meta.glob`, so adding
a scene changes no shared file. Each scene renders one inline `<svg class="scene" viewBox="0 0 560 400" aria-hidden="true">`
with scoped CSS that uses design tokens, `:global(.open:has(#step-N:checked))` for each step (plus a
`@supports not selector(:has(*))` fallback showing step 1), and `:global([data-theme^="live"])` for Live
transitions. The steps already say in words what it shows, so it is hidden from screen readers. When a project
has no scene file yet, its opening renders the title and summary directly on the ice without an empty frame.

The diagram uses the Picker's method and the questions use Fold, both from the design system, so the
page needs no JavaScript in Frozen. Without `:has()`, every step's text shows, in order. On phones the
steps stack. For Playtest access the steps are three versions to compare, so nothing suggests an order.

## Interfaces

| Interface | Behaviour |
| --- | --- |
| Header | Two bars on every page: navigation on the left, the two switches on the right. Below 768px the switches are behind `<button aria-expanded>`, which opens them over the navigation. Escape, a press outside or a second press closes them. A script reveals the right bar, so it is absent without JavaScript |
| Mode switch | `<button role="switch" aria-checked>` in the right bar. It does nothing during a change |
| Theme switch | The same, for light and dark. Follows the device until used. The new theme spreads from it, see [Movement](#movement) |
| Theme | `data-theme` on `<html>`: `frozen`, `frozen-dark`, `live`, `live-dark` |
| Saved choices | `localStorage["mode"]` = `frozen` or `live`; `localStorage["theme"]` = `light` or `dark`. If storage is blocked, the page starts Frozen and follows the device. `live` is saved once Live has loaded. If a load fails, the choice is kept, but until the visitor goes Live again no page in this tab tries on its own (`sessionStorage["live-failed"]`). The script in the page's head sets the colours of the saved mode before anything is drawn |
| Go live | The switch, the emblem, "Break the ice" on the first screen and the link under a still all turn Live on. "Break the ice" is shown only in Frozen when JavaScript is available, starts the change from the emblem without scrolling, hides in Live, returns on Freeze, and moves focus to the visible mode switch (or the controls opener on narrow screens) when it hides. From the link under a still, focus moves to that project's demo, because the link goes away |
| Change of mode | See [Movement](#movement). It takes the focus and makes the page behind it `inert`, then gives the focus back. A page that opens in a saved Live has none. Escape, or the Cancel button that appears after a second, gives up on loading, and only then. On failure, or after 20 seconds, the page stays Frozen and says "Live couldn't load. Check your connection and try again." next to the link or first-screen button that was used, or under the right bar for the switch, the emblem and a saved choice |
| Demo component | `Demo({ live })`. With `live` false it is the still, rendered at build time, and can be given its picture. With `live` true it works |
| Demo module | `Demo.tsx` in the demo's folder, found by its name, so adding a demo changes no shared file. All demos load with the Live module. Default export `mount(el)`, made with `mount(Demo)` from `live/mount.tsx`, renders the live demo into the element and returns a function that stops it. Starts when it comes near the screen and keeps its state while another project is chosen |
| Demo failure | If one demo fails to start, or breaks while drawing itself, its still comes back and the others keep running. If Live itself fails, everything already started is stopped. The ice, the emblem and the glass are only for looking at: one that can't start is left out |
| Project list | Radio buttons and CSS, so it works without JavaScript |

## Movement

Frozen stays light: CSS, and a few lines in the one script it already loads. Everything heavier belongs to the
Live module. The rules for what may move are in the [design system](design-system/README.md#motion).

| Movement | How |
| --- | --- |
| Change of mode | `document.startViewTransition` around the change of theme and the start or stop of Live. The new page is cut to a circle that grows from the control that was pressed, and a ring of light hides the cut. Both follow one CSS property registered with `@property`. The emblem turns above it, and Live's ice is drawn before the change starts |
| Change of theme | The same `change()` with `theme: true`: shorter, with a narrower ring, no emblem and nothing to load. It only sets `data-theme`, so Live and every demo keep running. A change of the device's theme, or a page restored by the back button, sets it at once |
| Nothing interrupts either | From the press until the end, `scripts/change.ts` holds the page: listeners on `window` drop presses, taps, keys, the wheel and swipes, and the root gets `overflow: hidden`. Where a scrollbar takes space, `scripts/site.ts` sets `scrollbar-gutter: stable` as soon as there is one, so nothing moves sideways when it goes away (Safari before 18.2 lacks it). Set only during the change, it would alter `vw` and move everything by a pixel. Key combinations with Ctrl, Alt or Meta, function and media keys, and zooming always get through. While Live loads, so do Escape, Tab and whatever is done to the Cancel button, the one control that isn't `inert`. One `finally` lets go, however the change ends. A press or a key still held then does nothing until it is pressed again |
| Emblem in Frozen | CSS moves the glint. A script drifts and leans the whole emblem with `transform`, and closes up the pieces Live leaves apart. It listens passively, runs only while something moves and the emblem is on screen, and hands over to `live/first-screen` in Live |
| Between pages | `@view-transition { navigation: auto }` in a `<style>` in the head, with a `view-transition-name` for each project, on its chosen name on the home page, its title and the link to it as the next project. Only the same project's title is carried across. A change of mode leaves the names out. It is not in the stylesheet: Chrome can decide before a linked one has loaded, and then changes the page at once. No script |
| Under the page | SVG sheets in the page, eight on the home page and five on a project page. In Live, `animation-timeline: view()` moves them with the scrolling and `live/deep.ts` lets them give way to the pointer |
| Home page and scenes | CSS transitions that apply in Live, and `live/movement.ts` for what depends on scrolling |

- **Reduced motion.** `startViewTransition` isn't called, the page isn't held, and the `@view-transition` rule sits inside
  `prefers-reduced-motion: no-preference`. The rule that stops every other animation doesn't reach the
  `::view-transition` layers: a trial on 22 December 2026 showed them still moving.
- **Browsers.** On that date the change of mode, and with it the change of theme, works from Chrome 111, Safari 18 and Firefox 144, and blending between pages
  from Chrome 126 and Safari 18.2. In others the page changes at once.
- **Cost.** A gradient mask was tried first and stuttered with the CPU slowed 4 times, so the edge is a ring that is
  only scaled. The numbers are on #53. Where the edge starts and how far it goes are set in a
  stylesheet on `::view-transition`, not on the root, where the whole page would be styled again twice (#96).

## Visual direction

The [editorial revision](design-system/README.md#editorial-layout) in #70 is proposed for owner review. It pairs the masthead with a six-axis drawing, brings the Work introduction inside its anchor and carries a numbered index through to the project sheet. It uses the same content and interactions. The prototype opts into the extra stylesheet. The application can adopt the components in stages after review.

The full rules are in the [design system](design-system/README.md). In short:

- **The brand is sn0-y.** The full name is a small line. The site is a gallery and never asks for work.
- **One thing at a time**, with room around it. No cards.
- **Only controls have a shape.** Controls are round, and glass where they float. Ice is for looking at.
- **Frozen is quiet and light.** Only the emblem and small answers move. It is cold near-white, or the emblem's near-black navy in the dark theme.
- **Live is alive.** Every section answers the visitor. It is flooded with cyan, or bright navy in the dark theme.
- **Type** is Geologica, self-hosted in one 29 KB file. Heading letters are cut sharp in Frozen and flat in Live.
- **Emblem:** the owner's snowflake stands in for a portrait.

Avoid: fake terminals, falling snow, skill bars, typing headlines, glow gradients, 3D scenes, and
game characters, which belong to their studios, except on their own anniversary, birthday or release day with artwork that may be used (FR-22).

## Servers section

Shows the owner's setup as roles: one server that builds and deploys, two that run everything, and
backups in S3. It never shows addresses, host names, port numbers or which client runs where.

## Decisions

- [ADR-001](decisions/ADR-001-static-astro.md): static Astro site, demos loaded on request
- [ADR-002](decisions/ADR-002-no-client-names.md): no client names (superseded)
- [ADR-003](decisions/ADR-003-named-clients.md): four clients may be named, any other stays confidential
- [ADR-004](decisions/ADR-004-typescript-preact-demos.md): demos in TypeScript and Preact
- [ADR-005](decisions/ADR-005-static-event-dates.md): event dates worked out in the browser, with a table of confirmed UAE dates
