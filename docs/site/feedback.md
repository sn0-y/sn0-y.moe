# Feedback trial · #97

Open [Work](feedback.html) from the local docs server. Choose projects with the
arrow keys, open Prize draw, follow a ticket and try Questions. Reverse direction
mid-press. Repeat in Live and with reduced motion. This isolates navigation and
feedback, so the mode and colour switches change the sample immediately.

Frozen keeps the two glass bars, a pressed inset, visible focus, a travelling
underline and the title between documents. Live adds a short directional settle
on arrival, a blend between choices and the native fold transition. The latest
choice always owns the controls. No scroll handler, input lock or playback queue.
Reduced motion keeps the pressed inset, weight, selection and focus, with no travel.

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

The sample loads the same two modules in either mode. Run
`gzip -9nc FILE | wc -c` for each file separately. The switch, keyboard and
navigation code in `js/feedback.js` costs 1,492 bytes and the existing
`js/marker.js` costs 451 bytes. Frozen totals **1,943 bytes gzip**.
Live adds **0 bytes of script** for feedback. CSS handles the blend and folds.
These are sample sizes. The production page must still meet NFR-01 as a whole.

The three menu links open separate documents using one HTML file. Browsers
with native view transitions blend for 180 ms and carry the title for 320 ms.
Where the previous URL is available the underline travels from the old link.
Otherwise the destination is underlined immediately. The underlines on the
index and steps retarget over 240 ms. In Live the text blends over 140 ms and
settles 10 px, and folds take 220 ms where intrinsic size transitions work.
The race is a still. Only Prize draw has a project sheet in this trial.
