# Project Method

_Version 2 · 2026-12-21 · Maintainer: [@sn0-y](https://github.com/sn0-y) · Changes only through a retro_

One method from idea to maintenance for every project, personal or client, built to be run by
the owner together with AI coding agents (Claude Code, Codex, Antigravity and others). The order
and the gates stay fixed; only the depth changes with project size.

## Contents

- [Principles](#principles)
- [Where things live](#where-things-live)
- [Key terms](#key-terms)
- [Roles](#roles)
- [Tracks](#tracks)
- [Phases](#phases)
- [The build loop](#the-build-loop)
- [Definition of Done and task rules](#definition-of-done-and-task-rules)
- [Labels](#labels)
- [Working with AI](#working-with-ai)
- [Safety](#safety)
- [Blocker safeguards](#blocker-safeguards)
- [Templates](#templates)

## Principles

- **The spec is the source of truth.** Requirements are written before code. If code and spec disagree, the code gets fixed, or the spec is changed first on purpose.
- **GitHub tracks everything, the repo defines everything.** Intake, plans, tasks, claims, decisions in progress, sign-offs, handoffs, releases and retros live on GitHub. What the product *is* (spec, design, accepted decisions, agent instructions) lives as markdown in the repo, so any tool reads it without extra access.
- **Fixed time, variable scope.** Every milestone has an appetite and a due date. When time runs out, scope is cut; the date never moves.
- **One phase at a time.** A phase ends only when its gate is met.
- **Small, visible progress.** Tasks take a day or less and ship as reviewed pull requests.
- **Evidence over claims.** A criterion is met when a test or a recorded observation shows it. Passing checks show the code holds together, not that a requirement is met.
- **Agents propose, the owner decides.** Agents draft, implement, verify and review; approvals, merges, releases and anything live stay with the owner.
- **New ideas go to the backlog.** They never enter the current milestone.
- **Improve the method, not mid-project.** Changes to this document happen at the retro.

## Where things live

| Record | Lives in | Created in |
| --- | --- | --- |
| Go/no-go, problem, track, appetite | Intake issue | 0 · Intake |
| Spec: FR/NFR, EARS criteria, out of scope, clarify log | `docs/requirements.md` (Lite: README) | 1 · Define |
| Clarify questions and owner answers | Intake issue comments, then the clarify log | 1 · Define |
| Client sign-off | Intake issue comment linking the merged spec | 1 · Define |
| Plan: increments, appetites, due dates | GitHub milestones and epic issues | 2 · Plan |
| Tasks with criteria and dependencies | `task` sub-issues with native blocked-by links | 2 · Plan |
| Current scope and phase | Pinned **Build gate** issue | 2 · Plan onward |
| Architecture, data model, interfaces | `docs/design.md` | 3 · Design |
| Decisions being discussed | `decision` issues | 3 · Design onward |
| Accepted decisions (binding for agents) | `docs/decisions/ADR-NNN-*.md` | On acceptance |
| Stack, checks, services, guards | `.agents/project.json` | 3 · Design |
| Claims, progress, evidence, handoffs | Issue comments | 4 · Build |
| Code review and findings | Pull requests; deferred ones as `finding` issues | 4 · Build |
| Changelog and handover notes | GitHub releases | 5 · Release |
| Unattended-operation check, release sign-off | Epic comments | 5 · Release |
| Bugs and requests | `bug` and `backlog` issues | 6 · Maintain |
| Retro and method changes | `retro` issue, then this file | 6 · Maintain |

No `plan.md`, `next-session.md`, `CHANGELOG.md` or `retro.md`: their GitHub equivalents replace them.

## Key terms

| Term | Meaning |
| --- | --- |
| **EARS** | Easy Approach to Requirements Syntax: requirements written in fixed sentence patterns such as `WHEN <event> THE SYSTEM SHALL <response>`. People and AI read them the same way, and each one maps to a test. |
| **Acceptance criterion** | One testable condition a feature must meet, written in EARS. |
| **Clarify pass** | Asking an AI to list gaps, ambiguities and conflicts in the spec before it is frozen. |
| **Appetite** | A fixed time budget for a milestone, set before work starts (from Shape Up). |
| **Circuit breaker** | When the appetite runs out, scope is cut instead of the date moving. |
| **Cool-down** | 1–2 days after a release for small fixes, tidying and planning, with no new features. |
| **ADR** | Architecture Decision Record: one file per hard-to-reverse decision with context, options, choice and consequences. |
| **Build gate** | The pinned issue naming the phase, the open milestone and the frozen spec revision. Sessions only build what it allows. |
| **Task gate / integration gate** | The fast checks run before every commit, and the full checks (whole suite, build, acceptance) run on PRs and gate tasks. |
| **Linked worktree** | A separate checkout of the same repo (`git worktree`). Each session works in its own, with its own test services. |
| **Handoff** | An issue comment that lets the next session start cold: state, decisions, reading order, next step. |

## Roles

| Role | Does | Never does |
| --- | --- | --- |
| **Owner** | Decides go/no-go, answers clarify questions, accepts decisions, signs off, merges, tags, deploys, runs migrations and live checks | Lets an unreviewed change reach the default branch |
| **Integrator** | One designated session or person: creates milestones and issues, updates the Build gate, owns shared contracts, dependencies, lockfiles and root docs, runs gate tasks | Changes scope without the owner |
| **Agent session** | Claims one ready task, implements it in its own worktree, verifies, opens a PR, resolves review | Merges, pushes to the default branch, touches live services or secrets |
| **Reviewer** | A review bot and/or an independent session: reviews every PR diff | Approves its own author's work |

## Tracks

All seven phases run on both tracks in the same order; the track changes the depth. Pick it at Intake.

**Use Full if any of these is true; otherwise Lite:** someone else (a client or community) depends on it; it stores user data or handles permissions or moderation; it needs more than 5 days of build work. A Lite project that later meets one moves to Full at its next milestone.

| Track | Appetite | Paperwork limit (phases 0–3) | Sign-offs |
| --- | --- | --- | --- |
| Lite | Whole project: 5 days or less | Under 1 hour | None |
| Full | Each milestone: 1–2 weeks | At most 1 day, excluding client wait time | After Define and after Release |

## Phases

```mermaid
flowchart LR
    P0["0 · Intake<br/><i>owner says go</i>"] --> P1["1 · Define<br/><i>spec clarified and frozen</i>"]
    P1 --> P2["2 · Plan<br/><i>milestones and tasks on GitHub</i>"]
    P2 --> P3["3 · Design<br/><i>decisions recorded, checks set</i>"]
    P3 --> P4["4 · Build<br/><i>criteria pass, PRs merged</i>"]
    P4 -- next milestone --> P4
    P4 --> P5["5 · Release<br/><i>runs unattended</i>"]
    P5 --> P6["6 · Maintain<br/><i>spec updated first</i>"]
    P6 -- new work --> P1
    classDef signoff stroke-width:3px;
    class P1,P5 signoff;
```

Thick border: client sign-off on the Full track. Agents run phases 0–3 with the `<prefix>-define` skill, phase 4 with `-task`, `-verify`, `-review` and `-handoff`, and phases 5–6 with `-release`.

### 0 · Intake
Decide whether it is worth doing now, which track, and how much time it deserves.
**Do:** fill the Intake issue (problem, for whom, why now, track, appetite, out of scope).
**Gate:** the owner comments go. Otherwise the issue is closed as not planned and stays as an idea.

### 1 · Define
Write what v1 must do as testable criteria, and what it will not do.
**Do:** write Musts (Full: also Shoulds and Coulds) as EARS criteria with FR/NFR IDs, and Out of scope. Run the clarify pass and post its questions as one numbered Intake comment; record each owner answer in the clarify log. Freeze the spec with a merged PR.
**Gate:** no open clarify questions; spec frozen. Full: client sign-off comment on the Intake issue linking the merged revision.

### 2 · Plan
Fit the work to the appetite.
**Do:** the integrator creates one milestone per increment (appetite in the description, due date set), an epic per increment and `task` sub-issues with requirement IDs, criteria, boundaries and blocked-by links. Musts first; Shoulds and Coulds are what gets cut. Gate tasks (integration, acceptance) depend on everything they verify. Unscheduled ideas are `backlog` issues with no milestone. Record the open milestone in the Build gate.
**Gate:** every milestone has an appetite and due date; every task takes a day or less, starts with a verb, names its requirement IDs and has criteria.

### 3 · Design
Decide how it works before writing code.
**Do:** write `docs/design.md` (Lite: a few bullets in README): architecture, data model, interfaces and errors. Pick the stack and set its checks, services and CI steps in `.agents/project.json`, then run `.agents/bin/project render`. Open a `decision` issue for each hard-to-reverse choice; on owner acceptance label it `accepted`, add the ADR file and close the issue with the link.
**Gate:** you can explain how it works in 2 minutes, every hard-to-reverse decision has an accepted ADR, and the task gate runs real checks.

### 4 · Build
One milestone at a time, inside its appetite. See [the build loop](#the-build-loop).
**Circuit breaker:** when the due date arrives, cut the remaining Coulds, then Shoulds, and ship what passes. Cut tasks go back to `backlog` with a reason. The date never moves.
**Gate:** every criterion in the milestone passes and the milestone meets the Definition of Done.

### 5 · Release
Move the build into production so it runs without anyone watching.
**Do:** draft a GitHub release with generated notes (it is the changelog); the owner tags `vX.Y.Z`, deploys and publishes. Full: add handover notes to the release. Record the unattended-operation check on the epic. Then cool down for 1–2 days.
**Gate:** runs in production unattended. Full: client sign-off comment.

### 6 · Maintain
Keep it running and feed new work back through the spec.
**Change rule:** spec first (new or changed criteria), then issues, then code. Bugs and requests never go straight to code.
**Retro:** after each release, a `retro` issue: what worked, what didn't, counts of review findings, reopened issues, owner interventions and setup failures, elapsed time and usage per comparable task. Method changes agreed there are the only changes to this file.
**Gate:** each change is in the spec before it is built; retro done.

## The build loop

1. **Pick.** Read the Build gate, epic, spec and the latest Handoff. `.agents/bin/status` lists ready tasks in the open milestone. Claim one: label `in-progress` and comment the branch and files you expect to touch.
2. **Isolate.** `.agents/bin/workspace new BRANCH PATH` creates a linked worktree from the default branch, installs the git hooks for it and starts its own test services. Run `.agents/bin/workspace fast` as a baseline.
3. **Build.** Map each criterion to evidence. Reproduce bugs before fixing. Test-first where it fits.
4. **Verify.** `.agents/bin/workspace fast` before every commit (the pre-commit hook enforces it), plus the surface checklist in the verify skill. UI changes also get a real-browser check. Results are PASS, FAIL, BLOCKED or NOT RUN, never "should work".
5. **Deliver.** Commit with `(#issue)`, push, open a PR to the default branch with the evidence table. `Closes #n` only when every criterion has evidence.
6. **Review.** Wait for the review bot or an independent reviewer; fix or explain each finding; defer only into linked `finding` issues. CI runs both gates.
7. **Merge.** The owner reviews and merges. Agents never merge.
8. **Pause.** Unfinished work gets a Handoff comment before the session ends.

## Definition of Done and task rules

**Definition of Done (per milestone)**

- [ ] Every acceptance criterion in the milestone passes (test or recorded observation)
- [ ] Both gates pass on the default branch; no known errors in logs during a normal run
- [ ] All tasks merged through reviewed PRs with readable commit messages
- [ ] README and release notes cover anything user-facing
- [ ] Spec, design, ADRs, `AGENTS.md` and skills still match the code

**Task rules**

- A task fits in a day or less; bigger ones are split.
- It starts with a verb and names its result and requirement: "Add /ticket close command (FR-03)".
- It belongs to exactly one milestone and carries its criteria and boundaries.
- One session per task, one task per worktree.
- Ideas that appear mid-build become `backlog` issues.

## Labels

`intake`, `epic`, `task`, `gate`, `decision`, `accepted`, `in-progress`, `needs-owner`, `finding`, `bug`, `backlog`, `retro`. Created by `.agents/bin/project github`. Milestones carry the plan; labels carry the state.

## Working with AI

Any agent gets full context from the repo (`AGENTS.md`, the spec, design and ADRs) plus GitHub. `CLAUDE.md` and `GEMINI.md` contain only `@AGENTS.md`, so every tool reads the same instructions.

| Phase | AI does | Owner does |
| --- | --- | --- |
| Intake, Define | Drafts the brief and EARS criteria, runs the clarify pass | Decides every answer, signs off |
| Plan, Design | Drafts milestones, tasks, design and decision issues | Accepts decisions, approves the plan |
| Build | Implements one task at a time, writes tests from criteria, verifies, reviews | Reviews and merges every PR |
| Release, Maintain | Drafts release notes and the retro, updates the spec first for changes | Tags, deploys, signs off, agrees method changes |

**Skills.** `.agents/bin/project init` generates one skill per job, prefixed with the project's short name: `-usage`, `-define`, `-task`, `-verify`, `-ui-check` (projects with a UI), `-review`, `-handoff`, `-release`. They are short on purpose: each step is a sentence an agent can follow without interpretation. Lessons learned go below the keep line of the relevant skill, where re-rendering preserves them.

**Session limits.**

- **Watch usage.** Read it at session start, before starting or delegating a task, and after each review. Stay under the limit (80% of the window by default). Pace the weekly window: weekly percent used divided by percent of the week elapsed should stay at or below one.
- **One window per session.** Don't start work that won't finish before the window resets; bring anything running to a consistent state first.
- **Subagents watch it too.** Every brief carries the limit, the current reading and the reset time. Children recheck before large steps and stop at a consistent state.
- **Never start cold.** Unfinished work gets a Handoff comment on its issue before the session stops.

**Delegation.** Only for many independent tasks where parallelism helps, and only with the same provider. Each child gets its own worktree, issue, criteria, boundaries and usage budget, and leaves uncommitted edits. The parent reviews, verifies and commits.

## Safety

- Agents never see real secrets or user data: checks run through `.agents/bin/workspace`, which starts commands with an allow-listed environment, refuses `.env` files in agent checkouts and gives each worktree its own disposable services on localhost.
- Hooks are reminders and guards, not a sandbox: the pre-commit hook blocks secrets, owner-only paths and unverified commits; pre-push blocks the default branch; the agent hook refuses destructive or owner-only commands listed in `.agents/project.json`. Rulesets and CI are the real enforcement.
- Untrusted work runs in an isolated VM with its own Docker and a clean clone. Live credentials, production services and migrations stay in the owner's environment.

## Blocker safeguards

| Blocker | Safeguard |
| --- | --- |
| Unclear tasks | Day-sized tasks with verb, result, requirement ID and criteria |
| Unclear requirements | EARS criteria and the clarify pass |
| Perfectionism | Appetite with a circuit breaker; a fixed Definition of Done |
| Low motivation | Short milestones with visible, merged output |
| Scope shifting | Build gate; backlog issues; spec changes first |
| Agents colliding | One claimed task per worktree; integrator owns shared files |
| Agents claiming success | PASS/FAIL/BLOCKED/NOT RUN evidence, review on every PR, owner merges |
| Lost context | Handoff comments; everything in the repo or on GitHub |
| Process drift | Method changes only at the retro |

## Templates

Issue forms for intake, tasks, decisions, bugs, findings and retros live in `.github/ISSUE_TEMPLATE/`; the PR template in `.github/pull_request_template.md`; the spec, design and ADR skeletons in `docs/`.

EARS patterns:

| Pattern | Use for | Form |
| --- | --- | --- |
| Ubiquitous | Always true | THE SYSTEM SHALL … |
| Event-driven | Something happens | WHEN … THE SYSTEM SHALL … |
| State-driven | While in a state | WHILE … THE SYSTEM SHALL … |
| Unwanted behaviour | Errors, bad input | IF … THEN THE SYSTEM SHALL … |
| Optional feature | Only when a feature exists | WHERE … THE SYSTEM SHALL … |

Sources: EARS (Mavin et al., 2009); Shape Up (Basecamp) for appetites, circuit breakers and cool-downs; ADRs (Nygard, 2011); `AGENTS.md` open standard.
