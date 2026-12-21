---
name: portfolio-define
description: Run intake, requirements, planning and design on GitHub before build work. Use for a new project, a new milestone, a scope change or a hard-to-reverse decision.
---

<!-- Generated from .agents/templates by .agents/bin/project render. Add notes below the keep line; they survive rendering. -->

Every step leaves its record on GitHub. The owner decides; you draft, ask and record.

**Intake.** Complete the Intake issue: problem, users, why now, track (Full if others depend on it, it stores user data or permissions, or it needs more than 5 days) and appetite. Label needs-owner. The owner's go or no-go comment closes the phase.

**Define.** Write the spec in docs/requirements.md (Lite: a Requirements section in README.md): Musts, then Shoulds and Coulds on Full, as EARS criteria under FR/NFR IDs, plus Out of scope. Run a clarify pass on your own draft: list ambiguities, gaps, conflicts and missing edge cases as one numbered Intake comment. Record each owner answer in the clarify log. Freeze the spec through a PR. Full track: the sign-off is an Intake comment linking the merged revision.

**Plan.** The integrator creates a GitHub milestone per increment with its appetite in the description and the due date set, an epic per increment and a task sub-issue per deliverable. Tasks take a day or less, start with a verb, name requirement IDs, criteria and boundaries, and use native blocked-by links. Gate tasks depend on everything they verify. Musts come first so Coulds and Shoulds can be cut. Future ideas become backlog issues without a milestone. Record the open milestone in the pinned Build gate.

**Design.** Write docs/design.md: architecture, data model, interfaces and errors. Pick the stack, set checks, services and CI steps in .agents/project.json, run .agents/bin/project render and add stack traps to the notes in portfolio-verify. Each hard-to-reverse choice is a decision issue with context, options, decision and consequences. On owner acceptance label it accepted, add docs/decisions/ADR-NNN-name.md in a PR and close the issue with the link.

Use needs-owner for every approval. Any later scope change repeats Define first: spec, then issues, then code.

<!-- keep: project notes -->
