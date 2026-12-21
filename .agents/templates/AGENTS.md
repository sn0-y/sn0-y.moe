# {{name}}

Follow PROJECT_METHOD.md. Any provider may take any ready issue. Work inline, one issue per linked worktree.
Use {{slug}}-usage at session start, before delegation and after review. Report missing readings.
Use {{slug}}-define for intake, requirements, planning and design, {{slug}}-task for implementation,
{{slug}}-verify before commits{{#ui}}, {{slug}}-ui-check for screens{{/ui}}, {{slug}}-review for delivery,
{{slug}}-handoff before pausing unfinished work and {{slug}}-release for release and retro.

GitHub on {{repo}} tracks all work from intake to retro: milestones are the plan, issues the
tasks and decisions, comments the claims, sign-offs and handoffs. The pinned Build gate controls
product scope. Only the designated integrator updates it. Read docs/requirements.md,
docs/design.md, accepted ADRs in docs/decisions and open decision issues. The spec changes
before the code. Ask on spec conflicts or contract changes.

Start with .agents/bin/workspace new BRANCH PATH. Before starting a session in another worktree
run .agents/bin/workspace setup there. Run checks through .agents/bin/workspace so they see no
inherited credentials. Desktop sessions inherit host credentials: use a clean host environment
or launch a wrapped CLI with .agents/bin/workspace exec claude|codex. The stack, checks,
services and guards live in .agents/project.json; after changing it run .agents/bin/project render.

Never copy .env files or expose secrets, user data, transcripts or private notes.
Use localhost, separate browser profiles and this checkout's own test services. Don't stop shared
services or kill other processes. The owner handles {{owner_ops}}.
Never push to {{default_branch}}. Push finished branches and open PRs to {{default_branch}}.

Only delegate many independent tasks where parallelism helps. Same provider only.
Give each child a separate worktree, issue, criteria, boundaries, usage reading, limit
and reset time. Children recheck usage before large steps and leave uncommitted edits.
The parent reviews, verifies and commits. Keep credentials and user data out of briefs.

## Project notes

{{keep}}
