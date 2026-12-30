# Portfolio prototype

## Current preview

Run this from the repository root in a prepared worktree.

    .agents/bin/workspace exec bun docs/site/preview.mjs

Open [the homepage](http://127.0.0.1:8197/) or [Prize draw](http://127.0.0.1:8197/work/prize-draw/).
Pass a different port as the final argument if needed. The previous /site/ links
redirect to these routes.

The preview builds the local Astro site into the ignored `docs/site/dist/` directory.
It adds the [feedback trial](feedback.md) to each HTML response on localhost.
The homepage, project sheets, demos, navigation and assets all come from the same
source as the deployed site. Restart after changing the site. Reload for changes
to `feedback.css` or `js/feedback.js`. The trial stays out of production builds.

## Events, the water and the experiences (#138)

The proposal for v1.1 to v1.3 has [its own preview](events/README.md).

## Original hand-written reference

**Revision 7, proposed in #70.** The [design system](../design-system/README.md) pairs the masthead with a six-axis drawing around the original emblem. The Work link starts at the introduction. The numbered index and section rules carry through to the Prize draw sheet. The layout loads `components/editorial.css` after the base bundle.

The owner approved version 6 and the two menu bars on 22 December 2026, then the movement, Prize draw and the depth under the page on 23 December (#53). That [baseline](https://github.com/sn0-y/snowy-project-portfolio/tree/bd5ebca/docs/site) remains available for comparison. The Astro site implements the reviewed design in TypeScript under [ADR-004](../decisions/ADR-004-typescript-preact-demos.md). See #71, #72 and #73.

It needs a web server, because browsers don't load JavaScript modules from a double-clicked file:

    python3 -m http.server 8000 --directory docs

Open <http://localhost:8000/site/>. The Prize draw page is at <http://localhost:8000/site/prize-draw.html>.

| File | What it is |
| --- | --- |
| `index.html` | The whole Frozen page. Works without JavaScript |
| `site.css` | Layout and demo styles. Colours, type and components come from `../design-system` |
| `prize-draw.html` | One project page, with its scene. Written by `bun docs/site/build-prize-draw.mjs` from `index.html` and `docs/content.md`; change those, not this file |
| `movement.css` | How the site moves (#53): the change between modes, the emblem in Frozen, the markers, the project page and what lies under the page |
| `js/site.js` | The two switches. The only script Frozen loads, with the three files below |
| `js/change.js`, `js/lean.js`, `js/marker.js` | The change between modes, the emblem that leans in Frozen, and the line that slides under the chosen name |
| `js/live.js` | Loaded by the switch. Starts each demo when it comes near the screen |
| `js/emblem.js`, `js/glass.js`, `js/deep.js`, `js/steps.js`, `js/kit.js` | The breaking emblem, the clear glass, the sheets under the page, "Play the steps", and shared helpers |
| `js/demos/` | One file per demo. Each exports a function that takes an element and returns a function that stops it |
| `img/` | Stills of the demos for Frozen |

## What the change between modes costs

Measured on 23 December 2026 with the CPU slowed 4 times and no graphics card, so real devices do better. The numbers are on #53.

- The edge is a ring that is only scaled, over a page cut to a circle. A gradient mask on the page itself ran at 13 to 29 frames a second going back to Frozen, against 60 with no edge.
- Live's ice is drawn while the emblem turns, before the page changes. Drawn during the change, it stopped the page for 0.5 to 1.1 seconds.
- Whatever has a `view-transition-name` stays on the page until the change is over. Removing it makes the browser drop the change.

## Not here yet

- The other five project pages (FR-03). Next on Prize draw selects Map Assistant in the index. Without script it reveals the same summary, map and link on the sheet. Astro links to the actual project page.
- The CV link: there is a comment in `index.html` where it goes (issue 8)
- The link preview image (NFR-05)
- Entering names in the prize draw (FR-07). Here the six names are fixed
- Drawing on the map with a keyboard (NFR-02). The ready-made plan can be run with one; drawing a new route needs a pointer
