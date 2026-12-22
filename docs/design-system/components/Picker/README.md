Project names on one side, the chosen project on the other. One at a time is the whole point: it is what keeps the page from feeling crowded.

The names are radio buttons in a `fieldset`, and CSS shows the matching panel, so it works without JavaScript and with the arrow keys. The page adds one rule per project: `.s-picker:has(#p-leak:checked) [data-panel="leak"]{display:block}`. A browser without `:has()` shows every project, one after the other.

The marker slides to the chosen name. In Live the old panel blends into the new one; in Frozen the panel changes at once.

Each panel has one or two sentences, then the demo. Below 900px the names sit above the project.
