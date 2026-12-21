---
name: {{slug}}-task
description: Start and implement a GitHub issue.
---

{{generated}}

Read the pinned Build gate, the epic, the requirements and the latest Handoff comment. Run .agents/bin/status for ready tasks in the open milestone. Claim one with in-progress and a comment naming the branch and files. Check for overlapping work. Start a clean linked worktree with .agents/bin/workspace new and run .agents/bin/workspace fast as the baseline.

Map each criterion to evidence. Reproduce bugs before fixing. Review the diff independently and verify every affected surface with {{slug}}-verify. Record decisions and check off proven criteria on the issue. Anything outside the task becomes a backlog issue, never extra scope. If the milestone due date passes, stop and tell the integrator: scope is cut, the date does not move. Use {{slug}}-review for delivery.

{{keep}}
