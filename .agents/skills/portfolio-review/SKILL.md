---
name: portfolio-review
description: Deliver verified changes through a pull request and resolve review findings.
---

<!-- Generated from .agents/templates by .agents/bin/project render. Add notes below the keep line; they survive rendering. -->

Commit with (#issue), push the branch and open or update a PR to main using the template. Use Closes #n only with evidence for every criterion. Wait for the review comment from qodo-code-review[bot]: watch the PR where your client can, otherwise check `gh pr view --comments` and, for findings on single lines, `gh api repos/{owner}/{repo}/pulls/NUMBER/comments` every few minutes. If no review arrives within 15 minutes, say so on the PR and ask the owner for a review instead. Fix or explain each finding and link deferred finding issues. Rerun checks and push. Comment /qodo-review after substantial revisions and repeat until resolved. Check usage again. Leave merge to the owner.

<!-- keep: project notes -->
