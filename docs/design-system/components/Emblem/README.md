The snowflake emblem, cut from glass ice. It stands in for a portrait and appears once, on the first screen.

Seventeen pieces, each split into lit and shaded faces with the `facet` colours. While Frozen it stays whole: light glints across it and it drifts a little for up to 5 seconds, then it rests. It leans as one piece when the pointer or a finger moves over the first screen, or the page scrolls. Pressing it turns Live on. In Live the pieces drift apart, lean away from the pointer and burst when pressed. When the mode changes, the lean eases back to straight while the emblem turns, and on the way back to Frozen the pieces close up, so nothing jumps. The prototype's code is in `docs/site/js/lean.js` and `docs/site/js/emblem.js`. With reduced motion it holds still in both modes.

Hide it from screen readers and from the tab order: the switch in the Menu does the same job. In the menu and at small sizes use the flat emblem from the Emblem assets.

Put the drawing inside `.s-lean`, next to an empty `.s-glint`, so the lean, the glint and the turn never share an element.
