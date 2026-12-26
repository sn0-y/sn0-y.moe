---
name: {{slug}}-usage
description: Check quota before starting, delegating and after review.
---

{{generated}}

Run `{{usage_command}}` with --claude, --codex or --antigravity for the current provider. `--cached` answers at once when the last reading is under a minute old. Report failures before proceeding. Stop at {{usage_limit}}% session usage or before the window resets, whichever comes first. Only start work that fits.

Divide weekly percent used by percent of seven days elapsed. Once usage exceeds 15% or elapsed time exceeds 24h, if the ratio exceeds one, stop safely, leave one status line on the issue and ask before continuing.

{{keep}}
