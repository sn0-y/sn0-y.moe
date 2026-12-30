# Events, the water and the experiences

The approved prototype for FR-19 to FR-24 (#138, #143). It adds a trial to the real site's
build, in memory. The site itself isn't changed.

    .agents/bin/workspace exec bun docs/site/events/preview.mjs

Open <http://127.0.0.1:8198/>. Another port can go at the end.

## Open the selector

Press up, up, down, down, left, right, left, right, B, A. On a phone, press the snowflake in the menu six times.
Choose an event, then On the day or The week before. The choice follows you to every page until you choose Today
or close the tab.

## What to look at

- **Countdown.** The emblem grows its centre on the first day, then one arm a day. The ring counts seconds in Live.
- **Events.** Forty-five palettes and effects: nine holidays, eight personal events and twenty-eight characters' days, nineteen birthdays and nine release days. The holidays have messages; the owner writes the personal ones (#144). The pointer, a press on the ice and the button under the message all do something in Live. Commemoration Day stays still.
- **Welcomes.** Forty-four, no two alike, each four to five seconds. Click, Escape or Skip ends one. Replay the welcome is below the first screen.
- **Water.** In Live, follow a More about link from the home page: the page breaks where you pressed.
- **Experiences.** In Live, each project opens with the problem, then what was built.

## Files

| File | What it does |
| --- | --- |
| `data.mjs` | The events, their hues and their effect colours. Messages come from `docs/content.md` |
| `palettes.mjs` | Works out 364 palettes and stops if any falls below 4.5:1 for text or 3:1 for edges |
| `head.js` | Runs before paint: the date, the event and the break in the ice (ADR-005) |
| `page.js`, `effects.js`, `bubbles.js` | The line on the first screen, the message and what Live draws |
| `welcomes.js` | The welcomes, loaded only when one plays |
| `motifs.js` | The things each character is known for, drawn for this site |
| `experiences.js` | The seven experiences |
| `selector.js` | The hidden selector |
| `lettering.js` | Calligraphy and signature as outlines, from Aref Ruqaa, Amiri and Nothing You Could Do (OFL, `licenses/`) |

## Not settled here

- No character artwork. The selector lists what is missing.
- The Hijri dates are calculated. No confirmed UAE date is in the table yet.
- The 50 ms limit of NFR-06 has to be measured on a machine with a graphics card. Without one, the current site misses it too.
- The build should send one event's palettes, not all of them, to stay inside NFR-01.
