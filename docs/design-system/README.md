sn0-y is Snowy's brand: a developer who builds and runs the software that online communities depend on. The site is a gallery of that work. It opens as a still page called **Frozen**. One switch breaks the ice, and the page goes **Live**: everything on it can be used.

## Three rules

1. **One thing at a time.** Each screen has one idea and room around it. Show one project, not six. When a page feels crowded, cut something; don't shrink it.
2. **Only controls have a shape.** Buttons, chips, switches, fields and the menu are shaped, because you press them or type in them. Content has no box: no cards, panels, tags or tinted sections. Space and hairlines separate it. The exceptions are things that are boxes in life: a chat bubble, a picture, a room on a map.
3. **Glass is for controls, ice is for looking at.** Glass floats above the page: the menu and the Frozen and Live switch. Ice is the emblem, the sheet behind the first screen and the server cubes. Text never sits on glass unless it is a control's label.

## Frozen and Live

| | Frozen | Live |
| --- | --- | --- |
| What it is | Plain HTML, CSS and pictures | The same page, with every demo running |
| Movement | None at all | Answers the pointer and the visitor |
| Heading letters | Cut at an angle, like split ice | Flat and soft |
| Glass | Frosted | Clear, bending what is behind it |
| First screen | A solid sheet of ice | Floes that part around the pointer |

Going Live shows the emblem turning until the code has loaded. Going back is instant.

Frozen is a finished page, not a preview. Every word, picture and link is there without JavaScript.

## Themes

Two switches, four themes: Frozen or Live, light or dark. `data-theme` on `<html>` is `frozen`, `frozen-dark`, `live` or `live-dark`. Without a saved choice the page follows the device, and that works without JavaScript too.

- **Frozen** is cold near-white with navy ink.
- **Frozen dark** is the emblem's own near-black navy.
- **Live** is flooded with cyan, with deep blue marks.
- **Live dark** is bright navy with the emblem's full cyan.

Keep both Frozen themes quiet, so that Live looks like something switched on.

## Colour

- Text is `ink` on `ground`. Dates, captions and hints are `ink-muted`.
- `mark` points at the answer: the chosen project, the winning bar, the connection being followed. One per view.
- `accent` fills the button that runs something in a demo. It never colours text.
- `danger` appears only inside a demo, next to words that say the same thing.
- The `facet` colours cut ice into lit and shaded faces. Use all of them together or none.

Text is at least 4.5:1 on its background in all four themes. Control edges are at least 3:1.

## Type

One family, Geologica, in one 29 KB file. Its sharpness axis, `SHRP`, cuts the ends of letters at an angle. Headings use 100 in Frozen and 0 in Live, through `--shrp`. Body text stays at 0, so nothing reflows when the mode changes.

- `brand` is for sn0-y, once.
- `statement` opens a section with a full sentence. `title` is a plain heading.
- Nothing except `brand` goes above 44px. An earlier version did, and it felt like being shouted at.
- Sentence case everywhere. No capitals for labels, no small labels above headings, no single coloured word in a headline.

## Layout

- Everything aligns left, within `container`.
- Sections have `space-8` above and below; on phones, `space-7`.
- Where a section has two sides, names go on the left and substance on the right.
- Lines of text stop at `measure`.
- Pages fit from 320px up, with no sideways scrolling.

## Spec sheets

A project page is a spec sheet, not an article. It uses the parts that already exist:

- Facts are a two-column list with hairlines: label in `ink-muted`, value in `ink`. No box and no icons.
- The diagram is a Picker laid out in a row. `mark` shows the chosen step, and only that.
- Questions are Folds.
- The demo is the one from the home page, not a second version.

## Motion

- Frozen never moves. The stylesheet enforces it.
- In Live, move only in answer to the visitor. Nothing loops, except typing dots while someone is "typing".
- Canvases stop drawing when nothing changes.
- With reduced motion, every change is immediate and every demo still gives its result.

## Words

Write as Snowy, in the first person, in plain words. Say what was built and for whom.

- The brand leads. The full name is a small line on the first screen.
- It is a gallery, so never ask for work: no "looking for", no "hire me", no job title under the name.
- Name actions exactly: "Start race", "Close thread". Problems say what to do next.
- Strinova, Fate Trigger, Game Test Pilot and Ordinary Oddness may be named. Any other client is "one more under NDA", in text, alt text, file names and source. Partners listed in [ADR-003](../decisions/ADR-003-named-clients.md) may be named with the Prize draw only.
- People in demos are made up: Amna, Bilal, Chen, Dana, Emir, Farah.

## Demos

A demo does the real thing in small. The leak tracer really marks the picture and really reads the mark back; the honeypot really compares picture hashes. Each one says something true about how the original works.

- Give the visitor something to try and something to beat: "Now try to hide it".
- Draw pictures for the demo. Never use a client's art, settings, volumes or code.
- Show servers as roles and shapes. Never show addresses, host names, port numbers or which client runs where.

## Never

Fake terminals, falling snow, skill bars, typing headlines, glow gradients, game characters, logos of technologies, statistics about the site itself, arrows after link text, or entrances triggered by scrolling.

## Using these files

| File | What it is |
| --- | --- |
| `tokens.json` | Every colour, size and time, with what it is for |
| `tokens.css` | The same as CSS variables and type classes. Written from `tokens.json`; change both together |
| `components/bundle.css` | All component styles, `s-` classes, no JavaScript needed |
| `components/<Name>/` | What the component is for, and a live preview |
| `assets/`, `fonts/`, `licenses/` | The emblem, favicon, ice pictures, and Geologica under the OFL |
| `index.html` | Everything on one page, in all four themes |

Load `tokens.css`, then `components/bundle.css`. The previews need a web server, not a double-click:

    python3 -m http.server 8000 --directory docs

Then open <http://localhost:8000/design-system/> or <http://localhost:8000/site/>.
