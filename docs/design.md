# Design

A static site. Astro renders every page to HTML at build time, and demos load only when a visitor
switches to Live.

| Look at | For |
| --- | --- |
| [design-system/README.md](design-system/README.md) | The look: rules, tokens, components, wording |
| [site/README.md](site/README.md) | The approved home page, working, to build from |

Both need a web server: `python3 -m http.server 8000 --directory docs`, then open
<http://localhost:8000/site/> or <http://localhost:8000/design-system/>.

## Architecture

```mermaid
flowchart LR
    V[Visitor] --> S["Static HTML and CSS<br/>(Frozen)"]
    S -- Live switch or Go live --> L["Loading screen<br/>(emblem turning)"]
    L -- dynamic import --> M["Live module"]
    M -- first screen --> I[Moving ice and breaking emblem]
    M -- when near the screen --> D[Project demos and servers]
    L -- load fails --> F[Page stays Frozen, message shown]
```

There is no server, database or sign-in. Demo state stays in the browser, and nothing a
visitor types is sent anywhere.

## Stack

| Part | Choice |
| --- | --- |
| Scaffold | Better-T-Stack (monorepo, Turborepo, Biome, Bun) |
| Site | Astro in `apps/web`, static output |
| Styles | `tokens.css` and `components/bundle.css` from the design system. No Tailwind needed |
| Demos | Plain JavaScript modules, moved over from `docs/site/js`. No React needed |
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
- It adds Tailwind. Remove it, unless a later task shows a need: the design system is plain CSS.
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
| `apps/web/src/styles/` | The design system's tokens and components |
| `apps/web/src/live/` | The Live module and demos, never imported statically by a page |
| `apps/web/tests/` | Bun tests |

Project metadata: `title`, `summary`, `status` (`live`, `in-development`), `order`, `stack`, `links`,
`image`, `imageAlt`, `demo` (optional).

Until the build starts, `docs/design-system` and `docs/site` are the source. When the code moves to
`apps/web`, keep one copy of the tokens: the app imports them, and `docs/design-system` stays the
place where they change.

## Home page

| Order | Section | Frozen | Live |
| --- | --- | --- | --- |
| 1 | First screen | Brand, one line, emblem, switch | Ice parts around the pointer; the emblem breaks and mends |
| 2 | Work | One project at a time from a list of six, with a still | The same, with each demo running |
| 3 | Servers | A drawing of the three servers | Follow a request, or switch a server off |
| 4 | Experience | Roles that open | The same |
| 5 | Contact | Email, LinkedIn, GitHub | The same |

## Interfaces

| Interface | Behaviour |
| --- | --- |
| Mode switch | `<button role="switch" aria-checked>`, revealed by script so it is absent without JavaScript |
| Theme switch | The same, for light and dark. Follows the device until used |
| Theme | `data-theme` on `<html>`: `frozen`, `frozen-dark`, `live`, `live-dark` |
| Saved choices | `localStorage["mode"]` = `frozen` or `live`; `localStorage["theme"]` = `light` or `dark`. If storage is blocked, the page starts Frozen and follows the device |
| Loading screen | Stays for at least one turn of the emblem. On failure the page stays Frozen and says "Live couldn't load. Check your connection and try again." |
| Demo | A module whose default export takes an element, draws into it, and returns a function that stops it. Starts when it comes near the screen and keeps its state while another project is chosen |
| Project list | Radio buttons and CSS, so it works without JavaScript |

## Visual direction

The full rules are in the [design system](design-system/README.md). In short:

- **The brand is sn0-y.** The full name is a small line. The site is a gallery and never asks for work.
- **One thing at a time**, with room around it. No cards.
- **Only controls have a shape.** Controls are round, and glass where they float. Ice is for looking at.
- **Frozen never moves.** It is cold near-white, or the emblem's near-black navy in the dark theme.
- **Live answers the visitor.** It is flooded with cyan, or bright navy in the dark theme.
- **Type** is Geologica, self-hosted in one 29 KB file. Heading letters are cut sharp in Frozen and flat in Live.
- **Emblem:** the owner's snowflake stands in for a portrait.

Avoid: fake terminals, falling snow, skill bars, typing headlines, glow gradients, 3D scenes, and
game characters, which belong to their studios.

## Servers section

Shows the owner's setup as roles: one server that builds and deploys, two that run everything, and
backups in S3. It never shows addresses, host names, port numbers or which client runs where.

## Decisions

- [ADR-001](decisions/ADR-001-static-astro.md): static Astro site, demos loaded on request
- [ADR-002](decisions/ADR-002-no-client-names.md): no client names (superseded)
- [ADR-003](decisions/ADR-003-named-clients.md): four clients may be named, any other stays confidential
