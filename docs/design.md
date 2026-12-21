# Design

A static site. Astro renders every page to HTML at build time, and React loads only when a visitor
asks for a demo.

## Architecture

```mermaid
flowchart LR
    V[Visitor] --> S["Static HTML and CSS<br/>(Frozen)"]
    S -- switch or Try it --> L[Small loader script]
    L -- dynamic import --> D1[Prize draw demo]
    L -- dynamic import --> D2[Support desk demo]
    L -- load fails --> F[Screenshot stays, message shown]
```

There is no server, database or sign-in. Demo state stays in the browser.

## Stack

| Part | Choice |
| --- | --- |
| Scaffold | Better-T-Stack (monorepo, Turborepo, Biome, Bun) |
| Site | Astro in `apps/web`, static output, Tailwind CSS |
| Demos | React, added with `bunx astro add react` |
| Hosting | Static build on the owner's Dokploy at `sn0-y.moe` (nothing is hosted there yet) |

Scaffold command, run in a scratch directory and then copied in, so it doesn't overwrite this repo's files:

```bash
bun create better-t-stack@latest portfolio --frontend astro --backend none --runtime none \
  --api none --database none --orm none --auth none --payments none \
  --addons turborepo biome --examples none --db-setup none \
  --web-deploy none --server-deploy none --package-manager bun --no-git --no-install
```

A trial run on 22 December 2026 showed what to fix straight after:

- `astro.config.mjs` comes with `output: "server"` and the Node adapter. Change to `output: "static"` and remove `@astrojs/node`.
- It adds varlock for environment variables, including a root `postinstall` script. v1 has no secrets, so remove varlock and its scripts.
- It creates `apps/web/.env`. Don't copy it; the workspace checks refuse `.env` files.
- Merge its `.gitignore` into ours and keep our README.
- `.agents/project.json` already uses its script names: `check-types`, and `bunx biome check .` for lint.
- The `test` check starts once `apps/web/tests` exists.

## Structure

| Path | Holds |
| --- | --- |
| `apps/web/src/pages/index.astro` | Home |
| `apps/web/src/pages/work/[slug].astro` | One page per main project |
| `apps/web/src/content/work/*.md` | Project text and metadata |
| `apps/web/src/demos/` | React demos, never imported statically by a page |
| `apps/web/tests/` | Bun tests |

Project metadata: `title`, `summary`, `status` (`live`, `in-development`), `order`, `stack`, `links`,
`image`, `imageAlt`, `demo` (optional).

## Interfaces

| Interface | Behaviour |
| --- | --- |
| Switch | A button with `role="switch"` and `aria-checked`, added by script so it is absent without JavaScript |
| Saved choice | `localStorage["mode"]` = `frozen` or `live`. If storage is blocked, fall back to `frozen` |
| Demo loader | `loadDemo(id)` imports the demo and mounts it over the screenshot. On error it keeps the screenshot and shows "Demo unavailable" |

## Visual direction

- **Frozen:** cold, near-white page, dark ink text, one ice-blue accent, large plain type on a strict grid.
- **Live:** deep navy, brighter accent. The colour change signals the mode; the products supply the motion.
- **Portrait:** the snowflake emblem, not a photo.
- Set exact colours and fonts in the first UI task and check contrast against NFR-02. Self-host the fonts and count them in NFR-01.

Avoid: fake terminals, falling snow, skill bars, typing headlines, glow gradients, 3D scenes, and
game characters, which belong to their studios.

## Decisions

- [ADR-001](decisions/ADR-001-static-astro.md): static Astro site, demos loaded on request
- [ADR-002](decisions/ADR-002-no-client-names.md): no client names
