sn0-y is Snowy's brand: a developer who builds and runs the software that online communities depend on. The site is a gallery of that work. It opens as a quiet, light page called **Frozen**. One switch breaks the ice, and the page goes **Live**: everything on it moves and can be used.

## Editorial layout

The home page reads like an illustrated index. The opening pairs the name and a drawing of the emblem at equal scale. Its six axes set the shape of the small marks on the section rules. The reader can follow a numbered project from the index to its own sheet. The numbers are positions from [content.md](../content.md), never scores or rankings.

This is the revision proposed in #70. Version 6 remains the approved baseline until owner review. Load `components/editorial.css` after the bundle for this layout. Astro imports the base files directly, so new layout rules stay opt-in until the implementation tasks adopt them.

## Three rules

1. **One thing at a time.** Each screen has one idea and room around it. Show one project, not six. When a page feels crowded, cut something; don't shrink it.
2. **Only controls have a shape.** Buttons, chips, switches, fields and the menu are shaped, because you press them or type in them. Content has no box: no cards, panels, tags or tinted sections. Space and hairlines separate it. The exceptions are things that are boxes in life: a chat bubble, a picture, a room on a map.
3. **Glass is for controls, ice is for looking at.** Glass floats above the page: the two bars of the menu. Ice is the emblem, the sheet behind the first screen and the server cubes. Text never sits on glass unless it is a control's label.

## Frozen and Live

| | Frozen | Live |
| --- | --- | --- |
| What it is | Plain HTML, CSS and pictures | The same page, with every demo running |
| Movement | The emblem, and small answers to the visitor | The whole page answers the pointer and the visitor |
| Heading letters | Cut at an angle, like split ice | Flat and soft |
| Glass | Frosted | Clear, bending what is behind it |
| First screen | A solid sheet of ice, with the emblem glinting on it | Floes that part around the pointer |
| Under the page | Large still sheets, cut sharp and finely cracked | The same sheets as floes that drift with the scrolling and the pointer |

The change looks the same in both directions: the emblem turns once, and a soft gradient edge spreads the new mode from the control that was pressed. Going Live takes longer only while its code loads.

Light and dark change in a related but quieter way. An edge spreads from the theme switch, but it is narrower, has one tone instead of a bright rim, and takes about 0.6 seconds. The emblem doesn't turn: that belongs to breaking the ice. When the device changes its own theme, the page follows at once.

Frozen is a finished page, not a preview, and it is the light one: it loads fast and leaves the work to Live. Every word, picture and link is there without JavaScript.

## Themes

Two switches, four themes: Frozen or Live, light or dark. `data-theme` on `<html>` is `frozen`, `frozen-dark`, `live` or `live-dark`. Without a saved choice the page follows the device, and that works without JavaScript too.

- **Frozen** is cold near-white with navy ink.
- **Frozen dark** is the emblem's own near-black navy.
- **Live** is flooded with cyan, with deep blue marks.
- **Live dark** is bright navy with the emblem's full cyan.

Keep both Frozen themes quiet, so that Live looks like something switched on.

## Colour

- The first screen is `ground`. Below it the page gets deeper, through `deep-1` to `deep-2`, like going down under the ice. See [Deep](components/Deep/README.md).
- Text is `ink` on any of these. Dates, captions and hints are `ink-muted`.
- `mark` points at the answer: the chosen project, the winning bar, the connection being followed. One per view, besides the line in the menu.
- `accent` fills the button that runs something in a demo. It never colours text.
- `danger` appears only inside a demo, next to words that say the same thing.
- The `facet` colours cut ice into lit and shaded faces. Use all of them together or none.

Text is at least 4.5:1 on its background in all four themes, on a sheet and beside it. Control edges are at least 3:1.

## Type

One family, Geologica, in one 29 KB file. Its sharpness axis, `SHRP`, cuts the ends of letters at an angle. Headings use 100 in Frozen and 0 in Live, through `--shrp`. Body text stays at 0, so nothing reflows when the mode changes.

- `masthead` is sn0-y, once. Tight spacing keeps the name together. `standfirst` carries the quieter sentence beneath it.
- `display` is for the project name, invitation to contact and next project. `deck` carries the first sentence in Work and Servers. Keep both balanced and let long titles wrap.
- `folio` sets the small tabular numbers in the index. Keep the native label and selected underline. Numbers are decorative.
- Keep `brand`, `statement`, `title` and `lead` for the existing site until it adopts the new scale.
- Use sentence case throughout. Keep a heading in a single colour. Section names sit on a rule that separates two parts of the page.

## Layout

- The menu, cover, section rules and final links share a `page-width` of up to 1200px. Use `gutter` on both sides. The collapsed menu can extend into the gutter to fit 320px.
- Leave one `section-gap` between sections. Inside a section, pair a six-spoke mark with the name and a thin line. Use the same rule between the name and country in the byline.
- From 768px, pair the masthead and emblem, then the section statement and supporting copy. Below that, give the emblem its own row and keep the whole cover within 390 × 844.
- From 900px, put the index on the left and its one example on the right. On smaller screens, keep a compact, wrapping index above the example. Keep each choice at least `target` high.
- Use a static, fine-line circular construction drawing behind the emblem. Align six divisions with the six points. Only the original ice and emblem move. Keep the drawing out of the tab order and away from text.
- Lines of text stop at `measure`.
- Pages fit from 320px up, with no sideways scrolling.

## Spec sheets

A project page is a spec sheet, not an article. It uses the parts that already exist:

- It opens with the project's scene on the ice: title and summary on one side, the scene on the other, and the steps under it.
- Facts are a two-column list with hairlines: label in `ink-muted`, value in `ink`. No box and no icons.
- The project number and name match the home index. Keep the scene alongside them from 900px.
- The diagram is a Picker laid out in a row, with a wrapping grid on phones. Number ordered steps only. `mark` shows the chosen step, and only that. Choosing a step changes the scene.
- A scene is one drawing with a state for each step, in the site's own colours. It shows what happens, not a logo or a screenshot.
- Questions are Folds.
- The demo is the one from the home page, not a second version.

## Motion

- **Frozen is light.** Only three things move: the emblem, the change to another mode, theme or page, and small answers: a control showing it is pressed, a marker sliding to the choice, the menu's line sliding to the current link. All of it is CSS or a few lines of script.
- **Every press shows at once.** Menu links, both switches, project names, steps, folds, buttons, chips, toggles and links get a 2px line inside their edge the moment they are pressed, by mouse, finger or key. Menu links, switches, buttons and chips also shrink a little, except with reduced motion, and spring back in Live. A press near an edge still counts, so nothing as wide as a fold shrinks.
- **A choice moves one thing.** The marker slides to a project or step in 0.24 seconds, and the menu's line to a link in 0.32. In Live a project also settles into place, folds take 0.22 seconds, and the rule above the section a visitor goes to draws in. One page blends into the next in 0.18 seconds, while the project's title takes 0.32.
- **The last choice wins.** A new choice starts from where the movement is now. Nothing queues, and a fold can be reversed halfway.
- **Hover is extra.** It shows only on devices that have it. Keyboard focus keeps its outline.
- **Live is alive.** Every section answers: panels blend, roles unfold, headings soften, scenes act out their steps.
- **Movement ends.** What starts by itself rests within 5 seconds: the emblem's glints, one request between the servers. Nothing loops, except the emblem while Live loads and typing dots while someone is "typing". Anything longer has a button that starts and stops it.
- **The visitor comes first.** Movement never delays, blocks or takes over scrolling, with one exception: a change of mode (about 1.3 seconds) or theme (about 0.6) plays to the end, and holds the page still until then. Escape or Cancel stops it while Live is still loading.
- **Text is always there.** Only decoration may wait for scrolling. Words and controls never fade in.
- Move with `transform` and `opacity`. Anything else, such as the gradient edge, has to be measured on a slowed CPU first.
- Canvases stop drawing when nothing changes, off screen and in a hidden tab.
- With reduced motion, every change is immediate, the emblem and scenes hold still, and every demo still gives its result.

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

Fake terminals, falling snow, skill bars, typing headlines, glow gradients, game characters, logos of technologies, statistics about the site itself, arrows after link text, text that stays hidden until you scroll to it, or scrolling that is slowed or held, except during the change between modes.

One exception: on a game's own anniversary, or a character's birthday or release day, its characters may appear, once the owner has artwork that may be used (FR-22).

A glow gradient is a coloured blur behind something to make it look exciting. The gradient edge between Frozen and Live isn't one: it is there only during the change.

## Using these files

| File | What it is |
| --- | --- |
| `tokens.json` | Every colour, size and time, with what it is for |
| `tokens.css` | The same as CSS variables and type classes. Written from `tokens.json`; change both together |
| `components/editorial.css` | Cover, section rules, index and folds for revision 7 |
| `components/bundle.css` | All component styles, `s-` classes, no JavaScript needed |
| `components/<Name>/` | What the component is for, and a live preview |
| `assets/`, `fonts/`, `licenses/` | The emblem, favicon, ice pictures, and Geologica under the OFL |
| `index.html` | Everything on one page, in all four themes |

Load `tokens.css`, `components/bundle.css` and finally `components/editorial.css`. The previews need a web server, not a double-click:

    python3 -m http.server 8000 --directory docs

Then open <http://localhost:8000/design-system/> or <http://localhost:8000/site/>.
