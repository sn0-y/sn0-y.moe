# Feedback trial · #97

Start the [current preview](README.md#current-preview) and open [Work](http://127.0.0.1:8197/#work).
Choose Prize draw with the arrow keys. Use the glass bar to visit Experience,
open a role, go to Contact and return to Work. The selected project and open
role stay in place. Follow “More about Prize draw” to the [project sheet](http://127.0.0.1:8197/work/prize-draw/).
Choose a ticket step, scroll to Questions and open an answer. Both are on that
sheet. Repeat in Live and with reduced motion.

The homepage keeps its native section links, scrolling and browser history.
The original mode switch, glass bars, demos and project scene still run.
With reduced motion, the indicators, press inset and focus outline update
immediately. The old trial link redirects to Work.

Approved by the owner on 24 December 2026. The rules are in the [design system](../design-system/README.md#motion). #102 and #103 build the rest on the site.

## Reference and interpretation

The [owner’s description in #97](https://github.com/sn0-y/snowy-project-portfolio/issues/97#issuecomment-8020859317)
singles out transitions between menus and the overall feel of DJMAX Respect V.
In this trial the underline travels between menu links and the Prize draw title
carries across the page change. No game assets or audio are used.

The other interactions are proposals for this site. A press gets an immediate
inset, keyboard focus gets an outline and selection moves the marker. In Live,
folds open and close smoothly. Reversing a choice mid-transition retargets the
movement so the last input wins.

## Cost and limits

The preview adds one module, `js/feedback.js`, for the menu underline and
keyboard press feedback. It costs **892 bytes gzip** in Frozen, measured with
`gzip -9nc docs/site/js/feedback.js | wc -c`. Live adds **zero extra script
bytes for feedback**. It uses the site's own project crossfade, demo lifecycle
and step playback. These numbers exclude the site's existing modules.

The menu underline takes 320 ms. Project and step markers retarget over
240 ms. In Live the new panel settles 10 px over 240 ms as the site blends
the projects. Folds take 220 ms where intrinsic size transitions work.
Browsers with native page transitions blend the pages over 180 ms and
carry the matching project title for 320 ms.
