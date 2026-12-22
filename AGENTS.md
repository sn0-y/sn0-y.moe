# sn0-y.moe

Follow PROJECT_METHOD.md. Any provider may take any ready issue. Work inline, one issue per linked worktree.
Use portfolio-usage at session start, before delegation and after review. Report missing readings.
Use portfolio-define for intake, requirements, planning and design, portfolio-task for implementation,
portfolio-verify before commits, portfolio-ui-check for screens, portfolio-review for delivery,
portfolio-handoff before pausing unfinished work and portfolio-release for release and retro.

GitHub on sn0-y/snowy-project-portfolio tracks all work from intake to retro: milestones are the plan, issues the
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
services or kill other processes. The owner handles DNS, Dokploy, live credentials and third-party accounts, publishing the CV, approvals, releases and merges.
Never push to main. Push finished branches and open PRs to main.

Only delegate many independent tasks where parallelism helps. Same provider only.
Give each child a separate worktree, issue, criteria, boundaries, usage reading, limit
and reset time. Children recheck usage before large steps and leave uncommitted edits.
The parent reviews, verifies and commits. Keep credentials and user data out of briefs.

## Project notes

<!-- keep: project notes -->

- Name only the clients listed in ADR-003. Never name any other in this repo, its issues, commits,
  screenshots, file names, alt text or page source: it is "one more under NDA". The repo may become
  public, and history stays. Ask the owner in private when a source would reveal one.
- The look is in docs/design-system and the approved page is docs/site. Change a token or a rule there
  first, then the code. docs/site is a prototype: match its look and behaviour, but write the code again
  as docs/design.md describes (ADR-004).
- Text comes from docs/content.md. Don't invent facts, metrics or testimonials; ask the owner.
- The default page ships no framework JavaScript. See ADR-001 and NFR-01.
- No fake terminals, falling snow, skill bars, typing headlines, glow gradients, 3D scenes or game
  characters.
- Floe is the owner's main project. Keep tasks here to a day or less.
