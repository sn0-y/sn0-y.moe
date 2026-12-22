# The approved page

Version 6 of the home page, approved by the owner on 22 December 2026, with the header split in two the same day (#41), as plain HTML, CSS and
JavaScript. It is a working prototype: the Astro site copies its look and behaviour, and its code is
written again in TypeScript ([ADR-004](../decisions/ADR-004-typescript-preact-demos.md)).

It needs a web server, because browsers don't load JavaScript modules from a double-clicked file:

    python3 -m http.server 8000 --directory docs

Open <http://localhost:8000/site/>.

| File | What it is |
| --- | --- |
| `index.html` | The whole Frozen page. Works without JavaScript |
| `site.css` | Layout and demo styles. Colours, type and components come from `../design-system` |
| `js/site.js` | The two switches and the loading screen. The only script Frozen loads |
| `js/live.js` | Loaded by the switch. Starts each demo when it comes near the screen |
| `js/emblem.js`, `js/glass.js`, `js/kit.js` | The breaking emblem, the clear glass, and shared helpers |
| `js/demos/` | One file per demo. Each exports a function that takes an element and returns a function that stops it |
| `img/` | Stills of the demos for Frozen |

## Not here yet

- Movement (#52): the gradient change in both directions, the emblem moving in Frozen, and one project page with its scene. They are added here first, and the owner approves them before the site is changed
- The other project pages (FR-03)
- The CV link: there is a comment in `index.html` where it goes (issue 8)
- The link preview image (NFR-05)
- Entering names in the prize draw (FR-07). Here the six names are fixed
- Drawing on the map with a keyboard (NFR-02). The ready-made plan can be run with one; drawing a new route needs a pointer
