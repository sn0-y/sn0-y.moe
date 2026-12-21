---
name: portfolio-release
description: Close a milestone, prepare a release and run the retro. Use when the last task of a milestone has merged.
---

<!-- Generated from .agents/templates by .agents/bin/project render. Add notes below the keep line; they survive rendering. -->

**Close.** Run the integration gate on main. Check the Definition of Done from PROJECT_METHOD.md as a comment on the epic, one line of evidence per box. Move unfinished tasks back to the backlog with a reason. Ask the owner to close the milestone.

**Release.** Draft a GitHub release with generated notes: it is the changelog. The owner tags vX.Y.Z, deploys and publishes. Full track: add handover notes to the release. Record unattended operation on the epic: version, how it was checked and clean logs. Full track: sign-off is a comment there.

**Cool-down.** 1–2 days of small fixes, tidying and docs only. No new features.

**Retro.** Open a retro issue: what worked, what didn't, counts of review findings, reopenings, owner interventions and setup failures, and elapsed time and usage per comparable task within one provider. Propose at most a few method changes. Method changes land in PROJECT_METHOD.md only from a retro. Then Define the next milestone.

<!-- keep: project notes -->
