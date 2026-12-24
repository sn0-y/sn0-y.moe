# Feedback trial · #97

Open [Work](index.html#work) on the [local docs server](README.md).
Choose Prize draw with the arrow keys. Use the glass bar to visit Experience,
open a role, go to Contact and return to Work. The selected project and open
role stay in place. Follow “More about Prize draw” to the [project sheet](prize-draw.html).
Choose a ticket step, scroll to Questions and open an answer. Both are on that
sheet. Repeat in Live and with reduced motion.

The homepage keeps its native section links, scrolling and browser history.
The original mode switch, glass bars, demos and project scene still run.
With reduced motion, the indicators, press inset and focus outline update
immediately. The old trial link redirects to Work.

Proposal only. Shared rules wait for owner approval and the merge of #95 and #96.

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

Measured with `gzip -9nc FILE | wc -c` on each external module separately.

| Mode | Added script for feedback | What it does |
| --- | --- | --- |
| Frozen | 894 bytes | Keyboard press handling and the menu underline in `js/feedback.js` |
| Live | 751 more bytes | `js/blend.js` (733 bytes) and its registration in `js/live.js` (18 bytes) |

The five Frozen modules together cost 6,522 bytes gzip, including the existing
site, mode change, emblem and picker scripts. These figures describe the docs
prototype. The production page still has its own NFR-01 budget.

The menu underline takes 320 ms. Project and step markers retarget over
240 ms. In Live the previous project becomes inert immediately and fades
over 140 ms. The new one settles 10 px over 240 ms. Another selection cancels
the previous pair. Step text blends over 140 ms and folds take 220 ms where
intrinsic size transitions work. Browsers with native page transitions blend
the homepage and project sheet over 180 ms and carry the title for 320 ms.
