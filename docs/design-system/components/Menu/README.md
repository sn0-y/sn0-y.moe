Two glass bars that float at the top of every page. The left one is navigation: the emblem and three links. The right one is controls: Frozen or Live, and light or dark.

They sit at the edges of the container and use `glass-menu`, which is denser than other glass because any part of the page can pass beneath it. The emblem links to the top. Keep it to three links and two switches. Both bars fit a 320px screen.

Below 768px there is no room for both, so the right bar is one icon, two sliders. Pressing it opens the bar over the navigation, and the icon becomes a cross. A second press, Escape or a press outside closes it. Build the icon as `<button aria-expanded aria-controls>` named "Live and theme".

A script reveals the right bar, so without JavaScript only the navigation is there. If Live can't load, the message shows under this bar on `surface`, because it floats over the page. A press anywhere else clears it.
