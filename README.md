# sn0-y.moe

The gallery of sn0-y (Snowy), who builds and runs the software that online communities depend on. It
opens as a fast, still page. A switch breaks the ice and turns every project into a working demo.

**Status:** Build. The design and requirements are approved. The site is being built in `apps/web`; until
it is done, `docs/site` shows how it will look and work.

| Read | For |
| --- | --- |
| [docs/requirements.md](docs/requirements.md) | What v1 must do, and what it won't |
| [docs/design.md](docs/design.md) | Stack, structure, visual direction |
| [docs/design-system](docs/design-system/README.md) | Rules, colours, type, components |
| [docs/site](docs/site/README.md) | The approved home page, working |
| [docs/content.md](docs/content.md) | Draft copy, project list, assets |
| [docs/decisions](docs/decisions) | Accepted decisions |
| [docs/deploy.md](docs/deploy.md) | How `sn0-y.moe` is built, deployed and redeployed |
| [PROJECT_METHOD.md](PROJECT_METHOD.md) | How work runs, from intake to retro |

All tracking happens in GitHub issues and milestones. Start with the **Build gate** issue.

## See the design

    python3 -m http.server 8000 --directory docs

Then open <http://localhost:8000/site/> or <http://localhost:8000/design-system/>.

## Working on it

See [.agents/README.md](.agents/README.md) for agent setup. In short:

    .agents/bin/workspace new feat/issue-123 ../portfolio-123
    cd ../portfolio-123
    bun install
    bun run dev
    .agents/bin/workspace fast
