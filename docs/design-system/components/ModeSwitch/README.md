Turns the whole site from Frozen to Live. It is in the right bar of the Menu, on every page.

Build it as `<button role="switch" aria-checked>` with a name that says what happens: "Live: break the ice and make the projects work". Both words are hidden from screen readers, because the state already says which is on. A script reveals it, so without JavaScript it isn't there.

Turning Live on shows Loading first. Returning to Frozen is instant. The choice is saved in `localStorage["mode"]`. If Live can't load, stay Frozen and say so under the bar, in an element with `role="status"`.

Don't stretch it across the page or repeat it further down. A "Go live" text link under each still demo does the same job lower down.
