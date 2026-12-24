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

## Cost and limits

The sample loads the same two modules in either mode. Run
`gzip -9nc FILE | wc -c` for each file separately. The switch, keyboard and
navigation code in `js/feedback.js` costs 1,365 bytes and the existing
`js/marker.js` costs 451 bytes. Frozen totals **1,816 bytes gzip**.
Live adds **0 bytes of script** for feedback. CSS handles the blend and folds.
These are sample sizes. The production page must still meet NFR-01 as a whole.

The three menu links open separate documents using one HTML file. Browsers
with native view transitions blend for 180 ms and carry the title for 320 ms.
Where the previous URL is available the underline travels from the old link.
Otherwise the destination is underlined immediately. The underlines on the
index and steps retarget over 240 ms. In Live the text blends over 140 ms and
settles 10 px, and folds take 220 ms where intrinsic size transitions work.
The race is a still. Only Prize draw has a project sheet in this trial.
