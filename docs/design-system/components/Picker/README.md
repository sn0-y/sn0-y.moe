Project names on one side, the chosen project on the other. One at a time is the whole point: it is what keeps the page from feeling crowded.

The names are radio buttons in a `fieldset`, and CSS shows the matching panel, so it works without JavaScript and with the arrow keys. The page adds one rule per project: `.s-picker:has(#p-leak:checked) [data-panel="leak"]{display:block}`. A browser without `:has()` shows every project, one after the other.

The marker slides to the chosen name in 0.24 seconds. In Live the old panel blends into the new one, which settles 10px into place, and the words of a step blend in 0.14 seconds; in Frozen the panel changes at once.

Each panel has one or two sentences, then the demo. The editorial index uses two columns below 640px, three from 640px and one list to the left from 900px. Each row is at least 44px high and wide. Put the decorative two-digit position before the radio. Keep the name in the span immediately after it so the marker follows the name alone.

For ordered diagram steps, `s-sequence` lays the choices in one row from 768px and wraps them on phones. Omit the numbering and connectors when showing alternatives, as in Playtest access.
