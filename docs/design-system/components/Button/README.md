Round, because it is something you press.

| Class | Use |
| --- | --- |
| `s-button` | The one main action in a section: Break the ice, Email me |
| `s-button s-button--run` | Runs something inside a demo |
| `s-button s-button--quiet` | The lesser of two actions |

Add the `label` type class. Say what happens: "Start race", not "Go". No arrows or icons.

A button that is busy for a moment, such as while a race runs, gets `aria-disabled="true"` instead of `disabled`. It looks the same and keeps the focus.
