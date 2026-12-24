Round, because it is something you press.

| Class | Use |
| --- | --- |
| `s-button` | The one main action in a section: Break the ice, Email me |
| `s-button s-button--run` | Runs something inside a demo |
| `s-button s-button--quiet` | The lesser of two actions |

Add the `label` type class. Say what happens: "Start race", not "Go". No arrows or icons.

A button that is busy for a moment, such as while a race runs, gets `aria-disabled="true"` instead of `disabled`. It looks the same and keeps the focus.

A press shows at once as a line inside the edge, and the button shrinks a little. Hold Enter or Space and it stays for as long: a script sets `data-pressed` on the control and takes it off on release, or when focus, the window or the page changes. Menu links, switches, project names, steps, folds, chips, toggles and links do the same. Give a plain button inside a demo the class `s-press` for the same answer. A busy or disabled button doesn't answer.
