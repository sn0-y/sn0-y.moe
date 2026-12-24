Two glass bars that float at the top of every page. The left one is navigation: the emblem and three links. The right one is controls: Frozen or Live, and light or dark.

They sit at the edges of the container and use `glass-menu`, which is denser than other glass because any part of the page can pass beneath it. The emblem links to the top. Keep it to three links and two switches. Both bars fit a 320px screen.

A line in the left bar, `mark` in colour, sits under the link to where the visitor is and slides to the next one. It is one `<i class="s-marker" aria-hidden="true">` at the end of the bar, 100px wide before its `transform`. A script places it and sets `data-move` only when it should slide, so it doesn't slide on a resize or a new page. The current link also has `aria-current="location"`. A project page marks Work. With no matching section, or without JavaScript, there is no line.

The switches lie straight on the glass, without a tint of their own, so every label keeps at least 4.5:1.

Below 768px there is no room for both, so the right bar is one icon, two sliders. Pressing it opens the bar over the navigation, and the icon becomes a cross. A second press, Escape or a press outside closes it. Build the icon as `<button aria-expanded aria-controls>` named "Live and theme".

A script reveals the right bar, so without JavaScript only the navigation is there. If Live can't load, the message shows under this bar on `surface`, because it floats over the page. A press anywhere else clears it.
