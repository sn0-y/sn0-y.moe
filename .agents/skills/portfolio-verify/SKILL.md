---
name: portfolio-verify
description: Runs and reports the repo checks in two tiers, a fast task gate and a full integration gate, with a checklist of every surface a change can reach. Use before every commit, before handing work over, and when a check fails or cannot run.
---

<!-- Generated from .agents/templates by .agents/bin/project render. Add notes below the keep line; they survive rendering. -->

# Verify a change

## 1 · Pick the gate

| Gate | Who and when | Command | Covers |
| --- | --- | --- | --- |
| **Task** | Every provider, before every commit | `.agents/bin/workspace fast` | Checks with the fast gate in `.agents/project.json`, scoped to the diff where configured |
| **Integration** | Gate tasks and PR checks | `.agents/bin/workspace full` | Every full-gate check: whole suite, build, acceptance |

While you work, run single tests through `.agents/bin/workspace exec COMMAND`. Run the task gate once the change is ready, not after every edit. The pre-commit hook runs it again, and counts checks marked `reuse` that passed on exactly the same files within the last hour. CI runs both gates.

Paste the summary block into your report unedited.

| Result | Do |
| --- | --- |
| PASS | Nothing |
| FAIL | Read the named log, fix the cause, run again. If it also fails on the base commit, show that and report it as pre-existing |
| BLOCKED | Carry on with what doesn't depend on it. Report the task as **not verified**, never as done |
| NOT RUN | Copy the reason into the report |

## 2 · Hit every surface

A change is rarely in one place. Go through this list before each commit and put one line per item in the report: what you checked, or why it doesn't apply.

- [ ] **Contract.** Inputs and outputs match `docs/design.md` on both sides and in the tests, including every error. If the contract has to change, stop and ask.
- [ ] **States.** Default, loading, empty and each error look right and have a way out.
- [ ] **Way back.** Whatever can be opened, changed or lost can be undone or retried.
- [ ] **Ways in.** It works from every entry point, not only the one you added.
- [ ] **Access.** Every read and write checks permission. Another tenant, a removed grant and a signed-out caller get nothing private.
- [ ] **Screens.** For any visible change, `portfolio-ui-check` is done.
- [ ] **Other users of the code.** You searched for everything that uses what you changed.
- [ ] **Criteria.** Every issue criterion has a test or recorded observation.

Repeat the checklist during integration, especially contract and access checks.

## Know the checks

- Run `.agents/bin/workspace setup` in a dedicated linked worktree first; with services configured, Docker must be running.
- Until Design picks the stack, checks show NOT RUN. That is not evidence; record manual observations instead.
- Exclusive checks wait for other worktrees on this machine. Let them wait. If one still times out under load, run it alone before calling it a failure, and report both runs.
- `reused` in the summary means the check passed earlier on exactly these files; the log it names is from that run. To run everything again, for example after changing something outside the repo, use `.agents/bin/workspace fast --fresh`.
- Never make a check pass by skipping a test, loosening an assertion, suppressing a type or lint error, turning off a rule or raising a timeout.

Passing checks show the code holds together. They don't show that a requirement is met.

## Project notes

Stack-specific traps learned on this project:

<!-- keep: project notes -->

- `astro check` doesn't support TypeScript 7 yet. Keep `typescript` on 6.
- `bun:test` types need `@types/bun` and `"types": ["bun"]` in `tsconfig.json`.
- `bun test` also runs `*.spec.ts`. Name Playwright files `*.e2e.ts`.
- Biome checks only `apps`, `packages` and the root JSON files. Don't widen it: it would rewrite the
  method, skills and issue templates.
