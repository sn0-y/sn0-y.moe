# Agent Project Template

A GitHub template for running software projects with AI coding agents (Claude Code, Codex,
Antigravity) the way a careful team would: spec first, small reviewed pull requests, evidence
for every claim, and GitHub as the single tracker from intake to retro.

It packages two things:

- **[PROJECT_METHOD.md](PROJECT_METHOD.md)**: a seven-phase method (Intake, Define, Plan, Design,
  Build, Release, Maintain) with gates, EARS requirements, fixed appetites and ADRs, adapted so
  every record lives either in the repo or on GitHub.
- **An agent workflow generated for your stack**: short skills for each job, hooks for every
  supported agent, isolated worktrees with their own test services, a two-tier verify gate,
  git hooks and CI. Nothing is tied to one language.

## Quick start

```sh
gh repo create my-project --template sn0-y/agent-project-template --private --clone
cd my-project
python3 .agents/bin/project init
```

`init` asks a few questions (name, skill prefix, stack, UI, test services, review bot), then:

- writes `.agents/project.json`, the one file that adapts the workflow to your stack
- generates the skills in `.agents/skills/` (linked into `.claude/skills/`):
  `<prefix>-usage`, `-define`, `-task`, `-verify`, `-review`, `-handoff`, `-release`,
  and `-ui-check` if the project has a UI
- generates `AGENTS.md` (with `CLAUDE.md` and `GEMINI.md` pointing at it), the hook config for
  Claude Code, Codex and Antigravity, and `.github/workflows/verify.yml`
- creates the GitHub labels, a pinned **Build gate** issue and an **Intake** issue

Then commit and push that bootstrap commit, protect the default branch (see
[.agents/README.md](.agents/README.md#owner-controls)) and start the first agent session
from a worktree:

```sh
.agents/bin/workspace new define/intake ../my-project-intake
```

Ask the agent to use `<prefix>-define` on the Intake issue.

Non-interactive: `python3 .agents/bin/project init --yes --name "My Project" --stack python --no-ui`.

## Stacks

Presets set sensible checks and CI steps for **Bun**, **Node (npm)**, **pnpm**, **Python (uv)**,
**Go** and **Rust**, or **later** to start with no checks and pick the stack during Design.
Checks stay NOT RUN until the manifest they need (`package.json`, `pyproject.toml`…) exists, so
docs-only commits work from day one. Change anything in `.agents/project.json` and run
`.agents/bin/project render`; see the [reference](.agents/README.md#agentsprojectjson).

## What a session looks like

1. `<prefix>-usage` reads the quota window; the session stays under the limit and never starts work it cannot finish before reset.
2. `<prefix>-task` picks a ready issue from the open milestone, claims it on GitHub and starts a clean linked worktree.
3. The agent implements against the issue's EARS criteria, then `<prefix>-verify` runs the task gate through a credential-free wrapper and walks a checklist of every surface the change can reach.
4. `<prefix>-review` opens a PR with an evidence table, waits for the review bot, resolves every finding. The owner merges.
5. Unfinished work ends with a `<prefix>-handoff` comment so the next session never starts cold.

## Requirements

Git, Python 3.9+, the GitHub CLI signed in, and Docker Compose v2 if you use test services.
Linux, macOS or WSL.

## License

[MIT](LICENSE)
