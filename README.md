# sn0-y.moe

Portfolio of Sheikh Showhanur Rahman (Snowy), a software engineer working mainly in TypeScript,
backend first. It opens as a fast, still page. A switch in the hero turns the projects into small
working demos.

**Status:** Define. The requirements are drafted and waiting for owner sign-off; no app code yet.

| Read | For |
| --- | --- |
| [docs/requirements.md](docs/requirements.md) | What v1 must do, and what it won't |
| [docs/design.md](docs/design.md) | Stack, structure, visual direction |
| [docs/content.md](docs/content.md) | Draft copy, project list, assets |
| [docs/decisions](docs/decisions) | Accepted decisions |
| [PROJECT_METHOD.md](PROJECT_METHOD.md) | How work runs, from intake to retro |

All tracking happens in GitHub issues and milestones. Start with the **Build gate** issue.

## Working on it

See [.agents/README.md](.agents/README.md) for agent setup. In short:

    .agents/bin/workspace new feat/issue-123 ../portfolio-123
    cd ../portfolio-123
    .agents/bin/workspace fast
