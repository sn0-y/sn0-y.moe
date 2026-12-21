# {{name}}

_One line on what this is and who it is for._

Built with the method in [PROJECT_METHOD.md](PROJECT_METHOD.md): the spec lives in
[docs/requirements.md](docs/requirements.md), the design in [docs/design.md](docs/design.md) and
decisions in [docs/decisions](docs/decisions). All tracking happens in GitHub issues and milestones;
start with the pinned **Build gate** issue.

## Working on it

See [.agents/README.md](.agents/README.md) for agent setup. In short:

    .agents/bin/workspace new feat/issue-123 ../{{slug}}-123
    cd ../{{slug}}-123
    .agents/bin/workspace fast
