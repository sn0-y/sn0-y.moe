---
name: portfolio-ui-check
description: Checks screens in a real browser across widths, themes, keyboard and failure states, and records evidence. Use for any change in apps/web/src/, and when reviewing screens.
---

<!-- Generated from .agents/templates by .agents/bin/project render. Add notes below the keep line; they survive rendering. -->

# Check a screen

Look at the running page. Reading the code or passing a build is not evidence for these checks.

**Set up.** Run the app on a free local port with a separate browser profile. Use whichever browser tool you have. Without a live backend, intercept requests in the browser and answer with the shapes in `docs/design.md`; keep that code out of the app.

**Matrix.** For each changed screen:

| Check | Pass when |
| --- | --- |
| 390, 768, 1440px, each theme | No horizontal page scroll. Small widths stack and keep targets at least 44px |
| Long content | Very long names, numbers and words wrap or can be revealed without hover |
| Keyboard only | Everything is reachable in a sensible order, focus is always visible, dialogs and menus return focus, nothing traps it |
| Names and contrast | Every control has an accessible name. Text is at least 4.5:1, large text 3:1. Status is never colour alone |
| Reduced motion | With `prefers-reduced-motion`, nothing moves that doesn't need to |
| States | Loading, empty and each error, each with its own way out |
| Slow and out of order | Delay the first response, then move on. The late answer never replaces the newer screen |
| Console | No errors or warnings |

**Compare** with the designs referenced in `docs/design.md`. Open your screenshots and look at them: alignment, spacing, hierarchy, truncation. A deliberate difference is fine if you can say what it makes easier for users.

**Record** one row per check: requirement ID, width and theme, what you did, what you saw, screenshot path. Keep screenshots in an ignored folder such as `tmp/`. List failures too.

<!-- keep: project notes -->
