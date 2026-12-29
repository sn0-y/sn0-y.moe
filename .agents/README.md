# Agent setup

Linux, macOS or WSL with Git, Python 3.9+ and the GitHub CLI. Docker Compose v2 when the
project has test services. Review hook commands before trusting a checkout.

## Daily use

From the main checkout:

    .agents/bin/workspace new feat/issue-123 ../myproject-123
    cd ../myproject-123
    .agents/bin/workspace check
    .agents/bin/workspace fast

`new` makes a linked worktree from the default branch and runs `setup`, which points this
worktree's Git hooks at `.agents/bin` (worktree config only) and starts its own services.
For a worktree created by another tool, run `.agents/bin/workspace setup` in it before
starting an agent. Open the directory in Claude Code, Codex or Antigravity, confirm the
project hooks in `/hooks` and approve only the reviewed commands. Restart after hook changes.

Stage only intended files. The commit hook rejects unstaged changes and untracked files so
verification sees exactly the staged content. Run `.agents/bin/test-hooks` to exercise the
adapters without a model. Run `.agents/bin/workspace clean` before removing a worktree: it
deletes only this checkout's containers and volumes.

For a terminal session, launch the agent through the wrapper so it starts without inherited
API keys: `.agents/bin/workspace exec claude`, `.agents/bin/workspace exec codex` or
`.agents/bin/workspace exec agy --sandbox`. These rely on the client's existing login. A
desktop app session inherits whatever credentials the app has; start the app itself from a
clean environment or use a wrapped CLI. Git hooks cannot sanitize a parent process.

## `.agents/project.json`

The single place that makes the workflow fit a stack. After editing it run
`.agents/bin/project render`, which regenerates the skills, `AGENTS.md`, agent hooks and
`.github/workflows/verify.yml`. Text below a `keep: project notes` line survives rendering.

| Key | Meaning |
| --- | --- |
| `name`, `slug` | Project name and the skill prefix (`<slug>-task`) |
| `default_branch` | Protected branch; PRs target it, pre-push refuses it |
| `checks[]` | `name`, `run` (bash; `{base}` is the merge base), `gates` (`fast`, `full`), optional `when_exists` (file that must exist), `when_changed` (regex; fast gate skips when the diff misses it), `needs` (env vars that must be set, else BLOCKED), `exclusive` (waits until no other worktree on this machine runs an exclusive check), `reuse` (locally, a pass on exactly the same files within an hour counts again; use it for checks whose only result is pass or fail, not for installs or builds) |
| `ci.setup[]` | GitHub Actions steps (`uses`, `with`, `run`, `name`) that install the toolchain |
| `services.compose_file` | Compose file for per-worktree test services. Host ports are rebound to random `127.0.0.1` ports, `container_name` and restart policies are removed |
| `services.env` | Env vars for checks. `{service:port}` becomes the mapped host port, `{slot:N}` a port unique to this checkout, `{compose}` the compose command |
| `services.setup[]` | Commands run after services start, e.g. `{compose} exec -T postgres createdb -U postgres app_test` |
| `workspace.pass_env` | The only host variables checks inherit |
| `workspace.env` | Fixed variables for checks |
| `guard.deny[]` | `pattern`, `reason`, `example` for commands agents may not run. `test-hooks` asserts every example is refused |
| `guard.protected_paths[]` | Regexes for owner-only files the commit hook refuses (migrations, generated clients) |
| `ui` | `enabled` adds the `-ui-check` skill; `paths`, `widths` |
| `review` | `bot` login that reviews PRs (blank: human or fresh-session review), `rerun` comment |
| `usage` | Quota command and session limit percent |

Example services block for Postgres:

```json
"services": {
  "compose_file": "compose.yaml",
  "env": {"TEST_DATABASE_URL": "postgresql://postgres:postgres@localhost:{postgres:5432}/app_test"},
  "setup": ["{compose} exec -T postgres createdb -U postgres app_test || true"]
}
```

and add `"needs": ["TEST_DATABASE_URL"]` to the checks that use it.

## Owner controls

A linked worktree shares Git metadata. HOME, host files, Docker and signed-in CLIs remain
reachable to processes with the same OS permissions. For untrusted work use an isolated VM
with its own Docker, a clean clone and a linked worktree inside it. Keep personal home
directories, agent sockets, real credentials and production services outside. Grant only the
repository permissions needed. Never expose a host Docker socket to untrusted code. Keep live
runs and migrations in the owner environment. A command filter cannot cover arbitrary shell syntax.

After the bootstrap commit, configure GitHub:

1. Add a branch ruleset for the default branch: require a pull request, block force pushes and
   deletions. After the first PR has run, require the `verify (fast)` and `verify (full)` checks.
2. Install the review bot if you use one (the default is Qodo) and keep human merge approval.
3. Enable secret scanning and push protection where available.
4. Run `.agents/bin/owner-check`; anything it reports as unreported needs manual confirmation.
5. Review past broad command approvals in each agent client.

## Coordination

`.agents/bin/status` shows the open milestone, ready and claimed tasks, issues waiting on the
owner, PR conflicts and checks, and recent verification outcomes by attempt. In each retro,
count actionable review findings, reopened issues, owner interventions and setup failures,
and compare elapsed time and usage only within one provider and comparable tasks. Shared quota
changes cannot reliably be attributed to a single concurrent task.
