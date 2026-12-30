# Requirements

Status: v1.1 to v1.3 added on 29 and 30 December 2026 for #138 (FR-19 to FR-24; updates to FR-03, FR-16, FR-17, NFR-02, NFR-03, NFR-06, Out of scope, Cut order). v1.0.0 was released on 29 December 2026 at e358616 (FR-01 to FR-18, NFR-01 to NFR-06). Releases: v1.1 is FR-19 and FR-20; v1.2 is FR-21, FR-23 and FR-24; v1.3 is FR-22. Track: Lite (kept by the owner although the three releases together pass five days; no user accounts or server-side user data, no client depends on it; no fixed due date; Floe remains first priority).

**Goal:** show what sn0-y builds, well enough that people come to him. A visitor should understand
what he makes and for whom in under a minute, and be able to try it. It is a gallery, not a job
application: it never says he is looking for work.

**Terms.** *Frozen* is the default page, with the switch off. *Live* is the page with the switch on.

The approved design is in [site](site/README.md), and its rules in [design-system](design-system/README.md).

## Must

### FR-01 First screen
As a visitor, I want to know whose site this is and what he does, so that I can decide to look further.
- WHEN a visitor opens the home page on a 390 x 844 screen THE SYSTEM SHALL show the brand sn0-y, one line on what he does, the way to the work and the way to the switch without scrolling.
- THE SYSTEM SHALL offer the Live and theme switches on every page. WHERE the screen is too narrow for them THE SYSTEM SHALL put them behind one icon.
- THE SYSTEM SHALL show the owner's full name and "United Arab Emirates" smaller than the brand, with no city, job title or call for work.
- WHEN JavaScript is available and the page is Frozen THE SYSTEM SHALL show a "Break the ice" action on the first screen that activates Live through the emblem without scrolling, hide it while Live is on, restore it on return to Frozen, and preserve keyboard focus.

### FR-02 Frozen by default
- WHILE the switch is off THE SYSTEM SHALL request no demo or framework JavaScript.
- WHILE the switch is off THE SYSTEM SHALL move only the emblem, the change to another mode, theme or page, and small answers to what the visitor does: a control showing that it is pressed, the marker sliding to the chosen project or step, and the line in the menu sliding to the current link.
- WHEN the first screen opens THE SYSTEM SHALL move the emblem for at most 5 seconds, then let it rest.
- WHEN the pointer or a finger moves over the first screen, or the page scrolls while the emblem is in view, THE SYSTEM SHALL let the emblem answer, then rest again.
- IF JavaScript is unavailable THEN THE SYSTEM SHALL still show all text, images and links, let visitors choose projects and open roles, and hide both switches.

### FR-03 Work
- THE SYSTEM SHALL list the seven projects from docs/content.md by name and show one at a time, with one or two sentences and a still.
- THE SYSTEM SHALL give each of the seven projects its own underwater page (FR-19), an interactive technical spec sheet with a problem-to-solution experience in Live (FR-20) and its scene in Frozen (FR-17), the project's still or demo, its facts, and answers to five questions: who needed it, what was going wrong, what was built, one hard decision and why, and what happened next.
- WHEN a visitor chooses a step of the diagram THE SYSTEM SHALL mark that step and explain it in words, in Frozen and without JavaScript too.
- WHEN a visitor opens a question THE SYSTEM SHALL show its answer and leave the others as they are.
- WHILE Live is on THE SYSTEM SHALL run the project's demo on its page.
- THE SYSTEM SHALL end each project page with a link to the next project.
- WHERE a project is unfinished THE SYSTEM SHALL label it "in development".
- WHERE a finished project is not in use yet THE SYSTEM SHALL say so.

### FR-04 Experience, education and contact
- THE SYSTEM SHALL list each role by title and place.
- WHEN a visitor opens a role THE SYSTEM SHALL show what was done and for whom, and link to the matching projects.
- THE SYSTEM SHALL show education, awards and certificates in the same way.
- THE SYSTEM SHALL link to email, LinkedIn and GitHub.
- WHERE a CV has been published THE SYSTEM SHALL link to it as a PDF.

### FR-05 Client privacy
- THE SYSTEM SHALL name only the clients and partners listed in [ADR-003](decisions/ADR-003-named-clients.md), and refer to any other as "one more under NDA", in text, images, links, file names, alt text, metadata and page source.
- WHERE client work is shown THE SYSTEM SHALL use art and data made up for this site.

### FR-06 Live switch
- WHEN a visitor turns the switch on THE SYSTEM SHALL turn the emblem and spread Live over the page behind a soft gradient edge, starting from the control the visitor used (or the emblem for Break the ice), and replace every still with its demo.
- WHEN a visitor turns the switch off THE SYSTEM SHALL do the same in the other direction, stop every demo and bring the stills back.
- THE SYSTEM SHALL finish either change in one turn of the emblem, about 1.3 seconds, and take longer only while Live is still loading.
- WHILE the change is playing THE SYSTEM SHALL play it to the end, ignore presses, taps, keys, the wheel and swipes, and keep the page at its scroll position without a jump sideways. It SHALL never block the shortcuts of the browser or the system.
- WHEN the change ends, fails or is cancelled THE SYSTEM SHALL give back scrolling, input and focus.
- WHILE Live has been loading for more than a second THE SYSTEM SHALL show a Cancel button that works by touch, mouse and keyboard.
- WHEN a visitor presses Cancel or Escape while Live is loading THE SYSTEM SHALL stay Frozen. Once Live has loaded, nothing interrupts the change.
- THE SYSTEM SHALL remember the choice for later visits.
- WHEN a page opens with Live as the remembered choice THE SYSTEM SHALL show it in Live's colours from the start, without a loading screen, and replace each still when its demo is ready.
- IF Live fails to load THEN THE SYSTEM SHALL stay Frozen or return to it, keep the stills and say what to do.
- IF the browser can't show the gradient THEN THE SYSTEM SHALL change at once and keep everything else working.

### FR-10 Light and dark
- THE SYSTEM SHALL follow the device's theme until the visitor uses the theme switch, then remember that choice.
- WHEN a visitor changes the theme THE SYSTEM SHALL keep the current mode, the scroll position, the focus and the state of every demo.
- WHEN a visitor uses the theme switch THE SYSTEM SHALL spread the new theme over the page behind a soft edge, starting from that switch, in Frozen and in Live. It SHALL be shorter than the change of mode, about 0.6 seconds, with a narrower edge and without the emblem turning, so the two can be told apart.
- WHILE the theme is changing THE SYSTEM SHALL treat input and scrolling as FR-06 does while the mode changes.
- WHEN the device changes its own theme THE SYSTEM SHALL follow it at once, without the spreading edge.
- IF the browser can't show the spreading edge THEN THE SYSTEM SHALL change the theme at once.

### FR-18 OO Moderation Center demo
- THE SYSTEM SHALL list OO Moderation Center seventh, link to it from Ordinary Oddness in Experience and continue from its page to Leak tracing.
- THE SYSTEM SHALL introduce OO Moderation Center through a reported message, the moderator’s decision and the member’s private record on both Work and the project page.
- THE SYSTEM SHALL make every feature group in the OO Moderation Center showcase in content.md readable on the project page without JavaScript. The still and five-step scene SHALL follow a report through review.
- WHILE Live is on THE SYSTEM SHALL open Reports first on both surfaces and let a visitor try each example in the showcase without completing earlier examples.
- WHEN a visitor claims a report THE SYSTEM SHALL show its evidence and history and allow dismissal, message removal or a strike preview. Cancelling the preview SHALL leave the report open.
- WHEN a visitor confirms a strike THE SYSTEM SHALL update the case record and member view together. The member view SHALL omit staff notes. WHEN the case is revoked THE SYSTEM SHALL mark it revoked in both views and retain its history.
- WHEN a visitor chooses a different example THE SYSTEM SHALL preserve the current example until reset or Freeze. Reset SHALL restore the selected example and keyboard focus to its first control.
- WHILE the Rules example is selected, WHEN a visitor selects a fictional rule THE SYSTEM SHALL preview the reminder before the visitor posts it to the simulated channel.
- WHEN the visitor posts the reminder THE SYSTEM SHALL show one English message with four language choices.
- WHEN the visitor chooses English, Japanese, Korean or Traditional Chinese THE SYSTEM SHALL show that version privately below the message, replacing any previous private reply and leaving the channel unchanged.
- WHEN the visitor resets the Rules example THE SYSTEM SHALL return to the first preview and clear both messages.
- THE SYSTEM SHALL use only fictional examples and local state, with no Discord requests or stored preferences.

### FR-19 Surface and underwater depth (v1.1)
As a visitor, I want the home page to feel like standing on ice and opening a project to break through into an underwater sheet, so that going deeper into a project feels physical and distinct.
- THE SYSTEM SHALL keep the home page visually on the ice surface in both Frozen and Live, with surface ice sheets and floes and no underwater bubbles.
- THE SYSTEM SHALL render every project page (`/work/<slug>`) with a deeper underwater colour palette and an underside-of-ice top edge, in Frozen and without JavaScript too.
- WHILE the switch is off (Frozen) THE SYSTEM SHALL add no bubbles, no ice-break motion and no demo or framework JavaScript to project pages. The small movement that FR-02, FR-10 and FR-16 allow in Frozen stays.
- WHILE Live is on, WHEN a visitor navigates from the home page to a project page THE SYSTEM SHALL play a brief ice-break entry transition into the underwater sheet WHERE the browser supports it, carrying the project title across without blocking browser navigation.
- WHEN a visitor opens a project address directly with Live remembered THE SYSTEM SHALL show the page underwater from the start, with a short burst of bubbles and no ice-break transition.
- WHILE Live is on, WHEN a visitor returns from a project page to the home page THE SYSTEM SHALL surface back onto the ice cleanly.
- WHILE Live is on, WHEN a visitor navigates from one project page to another THE SYSTEM SHALL remain underwater and blend between the two underwater sheets (FR-16).
- WHILE Live is on on a project page THE SYSTEM SHALL render subtle underwater bubbles that both rise in a gentle continuous loop and react to page entry (breaking the ice), pointer movement and scrolling.
- WHEN a visitor switches from Live to Frozen on a project page THE SYSTEM SHALL stop all bubbling immediately and return the page to its still underwater state.
- WHILE the device asks for reduced motion (NFR-03) THE SYSTEM SHALL render the underwater palette with no bubbles or ice-break motion.
- WHILE the underwater layer is off screen or the tab is hidden (NFR-06) THE SYSTEM SHALL draw nothing.

### FR-20 Problem-to-solution project experiences (v1.1)
As a visitor, I want each project's technical spec sheet to let me feel the problem first-hand and see why sn0-y's solution works, rather than stepping through a passive slideshow.
- WHILE Live is on THE SYSTEM SHALL show, in place of the opening scene and its steps (FR-17), an interactive problem-to-solution experience tailored to each of the seven projects, above the full demo under "Try it", while keeping every page structured as a technical spec sheet (facts, five case-study questions, next-project link, FR-03).
- WHILE Live is on, WHEN a visitor opens any project page THE SYSTEM SHALL let the visitor trigger or interact with the real failure mode ("what was going wrong") and then apply sn0-y's solution ("what was built") to experience how the system resolves it:
  1. **Leak tracing:** experience a stolen screenshot pointing at the wrong player, then enable per-viewer personal watermarks to trace the leaked copy (and see unclear matches name nobody).
  2. **Playtest access:** experience manual role/key mistakes letting the wrong person in, then test the three event rules (member list, first-come pool, pre-matched keys) gating access cleanly.
  3. **Honeypot:** experience a compromised member account slipping edited scam art past basic filters, then watch the trap channel and perceptual image hash comparison catch and report it.
  4. **Floe Modmail:** experience scattered DMs and lost moderation context, then route a member's message into a private Discord ticket with staff-only notes and dashboard history.
  5. **Prize draw:** experience messy chat screenshot check-ins and fairness doubts, then weight check-ins, settle the race order upfront with `crypto.getRandomValues`, and play out the predetermined race.
  6. **Map Assistant:** experience ambiguous text-only strategy callouts, then layer a map, sketch routes and place markers so a team sees one shared plan.
  7. **OO Moderation Center:** experience deleted messages, unexplained timeouts and missed DMs, then preserve evidence, escalate a strike to senior review and deliver a private multilingual notice.
- WHEN a visitor interacts with a project experience THE SYSTEM SHALL give immediate visual and textual feedback, support full keyboard operation with at least 44 px targets, announce state changes politely to screen readers, and provide a Reset/Replay control.
- WHILE the page is Frozen or JavaScript is unavailable THE SYSTEM SHALL present the problem and solution clearly in static visual and text form with no framework JavaScript (FR-02, NFR-01).
- WHILE the device asks for reduced motion (NFR-03) THE SYSTEM SHALL keep every interactive problem-to-solution experience usable without moving transitions.
- THE SYSTEM SHALL use only fictional data, artwork drawn for this site, and client names cleared in ADR-003 (FR-05).

### FR-21 UAE public holiday Easter eggs (v1.2)
As a visitor visiting on a UAE holiday, I want the site to reflect the occasion with its own colours, atmosphere and a personal note from sn0-y, while staying static in Frozen and richly reactive in Live.
- THE SYSTEM SHALL support all nine UAE holidays:
  1. New Year's Day (1 January, Gregorian)
  2. Eid Al Fitr (1–3 Shawwal, Hijri)
  3. Arafah Day (9 Dhu Al-Hijjah, Hijri)
  4. Eid Al Adha (10–12 Dhu Al-Hijjah, Hijri)
  5. Islamic / Hijri New Year (1 Muharram, Hijri)
  6. Prophet Muhammad's Birthday / Mawlid Al-Nabi (12 Rabi Al-Awwal, Hijri)
  7. UAE Flag Day (3 November, Gregorian)
  8. Commemoration Day (30 November, Gregorian)
  9. UAE National Day / Eid Al Etihad (2–3 December, Gregorian)
- WHEN the current date in United Arab Emirates time (`Asia/Dubai`, UTC+4) matches one of the nine holidays THE SYSTEM SHALL automatically activate that holiday's Easter egg across the site.
- WHEN the current `Asia/Dubai` date matches neither a holiday nor a personal event (FR-22) THE SYSTEM SHALL render the standard sn0-y themes, with no holiday UI besides the countdown (FR-23) and the hidden selector (FR-24).
- THE SYSTEM SHALL resolve Gregorian and Hijri holiday dates locally without a backend service, tracking cookies or runtime third-party network requests (ADR-001, NFR-04; exact calendar mechanism settled in ADR-005).
- WHILE a holiday is active and the page is Frozen THE SYSTEM SHALL apply that holiday's static light/dark colour palette and display its greeting, if it has one, and its personal message/story from `docs/content.md` with no holiday animation, no framework JavaScript, and within NFR-01's 10 KB compressed JS and 200 KB transfer budgets.
- THE SYSTEM SHALL show the event's name as one line on the first screen, with a link to the whole message directly below that screen, and keep FR-01 true on 390 x 844.
- WHILE a holiday is active and Live is on THE SYSTEM SHALL apply that holiday's Live light/dark colour palette, display the personal message/story, and run bespoke reactive effects and animations appropriate to the holiday (including welcome calligraphy animations on celebratory/cultural holidays and a respectful, restrained treatment on Commemoration Day).
- THE SYSTEM SHALL give every event its own welcome, with its own opening and its own way of handing the page over, in at most five seconds. Commemoration Day has none.
- THE SYSTEM SHALL start the welcome animation by itself at most once per visit and event. A replay the visitor asks for doesn't count.
- IF a Hijri and a Gregorian holiday fall on the same date THEN THE SYSTEM SHALL show the Hijri one.
- WHEN a holiday welcome animation runs in Live THE SYSTEM SHALL allow the visitor to skip or dismiss it by click, tap or Escape without trapping focus or blocking navigation, and provide a way to replay it.
- FOR EVERY one of the nine holidays across all four theme states (`frozen`, `frozen-dark`, `live`, `live-dark`) THE SYSTEM SHALL maintain WCAG 2.2 AA contrast (at least 4.5:1 for text on backgrounds and ice/underwater layers, and 3:1 for control edges), verified by automated contrast tests.
- WHILE the device asks for reduced motion (NFR-03) THE SYSTEM SHALL display the holiday's static palette, static calligraphy/visuals and personal message with no moving animations.
- WHILE a holiday visual is off screen or the tab is hidden (NFR-06) THE SYSTEM SHALL draw nothing.
- THE SYSTEM SHALL source every holiday greeting and personal message/story about the owner verbatim from `docs/content.md` (never invented).
- THE SYSTEM SHALL end each message with “— snowy” as readable text. In Live the letters may appear in a single handwriting animation lasting at most five seconds. Frozen and reduced motion show the complete signature immediately.

### FR-22 Personal events (v1.3)

- WHEN no FR-21 holiday is active THE SYSTEM SHALL match the calendar date in Asia/Dubai against the following recurring events. Use the named anniversary date, independent of server reset times.
  - 26 April — Honkai: Star Rail
  - 23 May — Wuthering Waves
  - 4 July — Zenless Zone Zero
  - 25 August — snowy’s birthday
  - 31 August — Hatsune Miku
  - Day 256 — Programmer's Day (12 September in leap years, 13 September otherwise)
  - 28 September — Genshin Impact
  - 22 November — Strinova global launch
- WHILE an event is active THE SYSTEM SHALL use a static palette in Frozen and add reactive effects in Live under the same contrast, motion, local resolution and performance constraints as FR-21. Only display personal copy approved in `docs/content.md`, signed “— snowy”.
- WHEN no FR-21 holiday and no event above is active THE SYSTEM SHALL mark these characters' official birthdays, each with its own palette, welcome and Live effect:
  - Genshin Impact — Sandrone 13 January, Columbina 14 January, Citlali 20 January, Sangonomiya Kokomi 22 February, Yoimiya 21 June, Raiden Shogun 26 June, Navia 16 August, Kamisato Ayaka 28 September, Furina 13 October, Anastasya 22 December
  - Wuthering Waves — Jinhsi 6 March, Jianxin 6 April
  - Zenless Zone Zero — Astra Yao 31 January, Remielle Dan 14 March, Hoshimi Miyabi 19 June, Alice Thymefield 30 August
  - Strinova — Michele 25 March
  - Vocaloid and UTAU — Kasane Teto 1 April, Kagamine Rin and Len 27 December
- WHEN no FR-21 holiday and no event above is active THE SYSTEM SHALL mark these characters, who have no official birthday, on the date they were first playable, each with its own palette, welcome and Live effect:
  - Honkai: Star Rail — Sparkle 29 February (28 February in other years), Sparxie 3 March, Robin 8 May, Firefly 19 June, Cerydra 3 September
  - Wuthering Waves — Carlotta 2 January, Denia 21 May, Rover 23 May, Cartethyia 12 June
- THE SYSTEM SHALL call such a day the character's release day, never a birthday.
- WHEN 19 June comes, which is both Hoshimi Miyabi's birthday and Firefly's release day, THE SYSTEM SHALL give the day to Firefly in odd years and Hoshimi Miyabi in even years, and name the other beside it.
- THE SYSTEM SHALL draw a character's day with original drawings of things the character is known for, made for this site.
- WHEN 28 September shows the Genshin Impact anniversary THE SYSTEM SHALL name Kamisato Ayaka's birthday beside it. WHEN 23 May shows the Wuthering Waves anniversary THE SYSTEM SHALL name Rover's release day beside it.
- IF an event has no message in `docs/content.md` THEN THE SYSTEM SHALL show its name, palette, welcome and effects, and no note.
- THE SYSTEM SHALL never show an invented birthday.
- WHEN a UAE holiday and a personal event fall on the same date THE SYSTEM SHALL show the UAE holiday.
- WHERE the owner has supplied artwork that may be used THE SYSTEM SHALL show the event's characters on that date only, still in Frozen and moving in Live. Without artwork THE SYSTEM SHALL show no character and no empty place for one. This is the only exception to the design system's rule against game characters, and it is built last.

### FR-23 Countdown (v1.2)
As a visitor in the week before an event, I want to see it coming, so that I have a reason to come back.
- WHEN the next FR-21 or FR-22 event starts within seven days, and no event is active, THE SYSTEM SHALL show its name and the time left on the first screen, counted to midnight in Asia/Dubai.
- WHEN a character's day and any other event both start within seven days THE SYSTEM SHALL count down to the other event.
- THE SYSTEM SHALL draw the time left as a snowflake that grows: its centre on the first day, then one of its six arms on each day after, complete when the event starts. The time SHALL also be there as text.
- WHILE Live is on THE SYSTEM SHALL count in seconds. WHILE the page is Frozen THE SYSTEM SHALL show days and hours, and bring them up to date when the page opens or is returned to.
- THE SYSTEM SHALL count down only to events that have been released: the UAE holidays from v1.2, and the personal events from v1.3.
- WHEN the countdown ends while the page is open in Live THE SYSTEM SHALL start the event without a reload.
- THE SYSTEM SHALL not announce each second to screen readers.
- WHEN the next event is Commemoration Day THE SYSTEM SHALL show no countdown. It is a day of remembrance.

### FR-24 Hidden event selector (v1.2)
As the owner, I want to see every event on any day, so that I can check it before its date.
- WHEN someone enters up, up, down, down, left, right, left, right, B, A outside a text field, or presses the snowflake in the menu six times within four seconds, THE SYSTEM SHALL open a selector with every released event and each day of the countdown.
- WHILE an event is chosen in the selector THE SYSTEM SHALL show it on every page of that tab as it will look on its date, until the visitor chooses Today or closes the tab.
- THE SYSTEM SHALL load the selector only after the code is entered. It is an Easter egg and not a secret: anyone who reads the source can find it, so it SHALL show nothing private.

## Should

### FR-07 Prize draw demo
- WHEN a visitor enters names and starts a race THE SYSTEM SHALL pick the finishing order with `crypto.getRandomValues` before anything moves, then show the race.
- THE SYSTEM SHALL keep entered names in the browser and send them nowhere.

### FR-08 Support desk demo (Floe)
- WHEN a visitor writes as a member THE SYSTEM SHALL show the message in the staff view, a ticket inside Discord.
- WHEN the visitor replies as staff THE SYSTEM SHALL show the reply in the member view.
- WHEN the visitor adds a staff note THE SYSTEM SHALL keep it out of the member view.

### FR-09 Leak tracing demo
- WHEN a visitor picks who leaks a marked picture THE SYSTEM SHALL read the mark back and show whose copy it was.
- WHEN the visitor shrinks, compresses, recolours or crops the picture THE SYSTEM SHALL read the changed picture again.
- THE SYSTEM SHALL use a general technique written for this site, never client code.

### FR-11 Honeypot demo
- WHEN a visitor changes a known scam picture THE SYSTEM SHALL compare the two pictures' hashes and say whether it is still recognised.
- WHEN the visitor posts any picture in the trap channel THE SYSTEM SHALL catch it whatever it shows.

### FR-12 Playtest access demo
- WHEN a visitor selects a tester on the sign-up sheet THE SYSTEM SHALL give that tester the role, and take back the role and key when they are deselected.
- THE SYSTEM SHALL let each selected tester claim one key, refuse everyone else, and write each step to the staff log.
- IF no keys are left THEN THE SYSTEM SHALL tell the tester and the staff.

### FR-13 Servers
- WHEN a visitor picks something to follow, such as a backup, THE SYSTEM SHALL show its path between the servers and explain it in words.
- WHEN a visitor switches a server off THE SYSTEM SHALL say what stops and what keeps running.
- THE SYSTEM SHALL show no address, host name, port number or which client runs where.

### FR-16 Movement below the first screen
- WHEN a visitor presses a menu link, a switch, a project name, a step, a fold, a button, a chip, a toggle or a link THE SYSTEM SHALL show a line inside its edge at once, by mouse, touch and keyboard, for as long as it is held.
- WHEN a visitor chooses a project or a step THE SYSTEM SHALL slide the marker to it in about 0.24 seconds. WHILE Live is on THE SYSTEM SHALL also blend the old content into the new, and let a new project settle into place.
- WHEN a visitor follows a menu link THE SYSTEM SHALL slide the line in the menu to it in about 0.32 seconds. THE SYSTEM SHALL mark Work on a project page, and show no line where no section matches.
- WHILE Live is on, WHEN a visitor goes to a section THE SYSTEM SHALL draw the rule above it in.
- WHILE Live is on, WHEN a visitor opens or closes a role or a question THE SYSTEM SHALL unfold or fold it in about 0.22 seconds.
- WHEN a visitor makes several choices quickly THE SYSTEM SHALL end on the last one, with nothing queued.
- WHILE Live is on, WHEN a section comes into view THE SYSTEM SHALL soften its heading from cut letters to round ones.
- WHILE Live is on, WHEN the servers first come into view THE SYSTEM SHALL send one request along its path, then rest.
- WHEN a visitor goes from one page to another THE SYSTEM SHALL blend the two in about 0.18 seconds and carry the project's title across in about 0.32, WHERE the browser can.
- THE SYSTEM SHALL never hide text or a control until the visitor scrolls to it.
- THE SYSTEM SHALL let the page get deeper in colour below the first screen, with a few large sheets of ice under the content, in Frozen and without JavaScript too (on the home page, sheets of ice stay on the surface; project pages go underwater per FR-19).
- WHILE Live is on THE SYSTEM SHALL let those sheets pass at their own speed as the page scrolls and give way to the pointer, then rest.

### FR-17 Project scenes
_Changed for v1.1: the scene and its steps are the Frozen and no-JavaScript version of a project's opening. In Live, FR-20 takes their place, so "Play the steps" goes._
- THE SYSTEM SHALL open each project page with a scene of that project, drawn for this site.
- WHEN a visitor chooses a step THE SYSTEM SHALL show that step in the scene, in Frozen and without JavaScript too.
- WHILE Live is on THE SYSTEM SHALL show the FR-20 experience instead of the scene, its steps and the "Play the steps" button, and bring the scene and the chosen step back on return to Frozen.

## Could

### FR-14 Map planner demo
- WHEN a visitor draws routes or places markers THE SYSTEM SHALL show them, and run the plan when asked, on a map drawn for this site.

### FR-15 Living ice
- WHILE Live is on, WHEN the pointer moves over the first screen THE SYSTEM SHALL move the ice and the emblem with it, and draw nothing once they rest.
- WHILE Live is on, WHEN the pointer moves over the opening of a project page THE SYSTEM SHALL move its ice in the same way.

## Non-functional
- NFR-01 Performance: WHEN the home page first loads with the switch off THE SYSTEM SHALL transfer under 200 KB and score at least 95 for performance in mobile Lighthouse. WHILE the switch is off THE SYSTEM SHALL load at most 10 KB of compressed script on any page.
- NFR-02 Accessibility: THE SYSTEM SHALL meet WCAG 2.2 AA, work with a keyboard alone and expose the switch as a labelled control with its state. Movement that starts by itself SHALL end within 5 seconds, except in Live mode for underwater project-page bubbles (FR-19) and active holiday ambient effects (FR-21), which stop immediately when switching to Frozen and are disabled under reduced motion (NFR-03).
- NFR-03 Motion: WHILE the device asks for reduced motion THE SYSTEM SHALL keep the switch and demos usable without moving transitions, change modes, themes and pages at once, and keep the emblem, the scenes, underwater bubbles (FR-19), interactive experience transitions (FR-20) and holiday animations (FR-21) still.
- NFR-04 Privacy: THE SYSTEM SHALL set no tracking cookies and load no third-party scripts.
- NFR-05 Sharing: THE SYSTEM SHALL give every page a title, a description and a link preview image.
- NFR-06 Smoothness: THE SYSTEM SHALL never delay, block or take over scrolling, except while the mode or the theme changes (FR-06, FR-10). Movement SHALL cause no main-thread task over 50 ms while the visitor scrolls, measured in Chromium with the CPU slowed 4 times. THE SYSTEM SHALL draw nothing for movement that is off screen, at rest or in a hidden tab. This includes underwater bubbles (FR-19) and holiday animations (FR-21).

## Out of scope
- Blog, CMS, contact form, accounts, analytics dashboard, full Arabic site translation (brief Arabic greetings and calligraphy inside UAE holiday Easter eggs in FR-21 are in scope for v1.2), a photo of the owner, backend or runtime third-party holiday APIs, a visible holiday switcher (the hidden one is FR-24)

## Cut order
There is no time budget, so nothing is cut because of a date. If the owner decides to cut, the order is FR-17, then FR-16, then FR-15, then FR-14, then the demos in the order FR-13, FR-12, FR-11, FR-09,
FR-08 and FR-07. A project whose demo is cut keeps its still, and one whose scene is cut opens with its title on the ice. The copy, FR-01 to FR-06 and FR-10 are never cut. From v1.1 on, the order starts with character artwork (FR-22), then bespoke per-holiday ambient animations (FR-21), then reactive bubbles (FR-19). Holiday colours and messages and the underwater look are cut last.

## Clarify log
- Q: Can client names appear? → A: First no; then Strinova, Fate Trigger, Game Test Pilot and Ordinary Oddness yes, any other only as "+1 (NDA)" (22 Dec 2026).
- Q: What job is the site for? → A: None. It is a showcase, and the brand sn0-y leads instead of his name (22 Dec 2026).
- Q: Can Floe be shown before launch? → A: Yes, marked "In development" (22 Dec 2026).
- Q: Is Strinova Map Assistant client work? → A: No, community work. It can be named and linked (22 Dec 2026).
- Q: Whose commits are "Mieko Hikari"? → A: The owner's old Git name (22 Dec 2026).
- Q: Priority against Floe? → A: Floe comes first (22 Dec 2026).
- Q: Show the city? → A: No, only United Arab Emirates (22 Dec 2026).
- Q: Remember the switch? → A: Yes (22 Dec 2026).
- Q: Show the servers? → A: Yes, all three, with how they connect. Backups are in S3 (22 Dec 2026).
- Q: Does this repo go public? → A: Yes, at release (22 Dec 2026).
- Q: Which email goes on the site? → A: The one on the approved page (22 Dec 2026).
- Q: May the client bots be described, without names? → A: Yes, the agreements allow it (22 Dec 2026).
- Q: What is the time budget? → A: None. No appetite and no due dates, unlike PROJECT_METHOD.md (22 Dec 2026).
- Q: Which projects get their own page? → A: All six (22 Dec 2026). The owner approved a seventh, OO Moderation Center, with its own page and demo (29 Dec 2026, #130).
- Q: Who wrote the Honeypot? → A: The owner. It isn't in use yet, but soon will be in Game Test Pilot and Ordinary Oddness (22 Dec 2026).
- Q: Is the design approved? → A: Yes, Version 6, both the design system and the page (22 Dec 2026).
- Q: What is a project page? → A: An interactive spec sheet, not an article (22 Dec 2026).
- Q: Is the Honeypot in use? → A: Yes. Game Test Pilot and Ordinary Oddness are next (22 Dec 2026).
- Q: Where do Floe's staff answer? → A: In a ticket inside Discord. The dashboard is for reading and settings (22 Dec 2026).
- Q: Where are the switches? → A: In a bar of their own at the top right of every page. On phones, one icon that opens to show both (22 Dec 2026).
- Q: May the partners of the Prize draw event be named? → A: Yes, as partners (22 Dec 2026).
- Q: Does Frozen stay still? → A: No. The emblem moves too, but Frozen stays light and quick to load. Live is where movement brings the site to life (22 Dec 2026).
- Q: How long may the emblem move by itself? → A: About 5 seconds, then it rests until the visitor does something. It must never delay scrolling or hold the page up (22 Dec 2026).
- Q: What does going back to Frozen look like? → A: The same gradient and turning emblem as going Live, about 1.3 seconds (22 Dec 2026).
- Q: Does movement wait for a later version? → A: No, it is part of v1.0, before the release (22 Dec 2026).
- Q: Is the new look approved? → A: The movement and the Prize draw page, yes: "exactly how I envisioned it" (23 Dec 2026).
- Q: May the background below the first screen stay one colour? → A: No, that feels static. The page gets deeper, with sheets of ice under it, as in the approved prototype (23 Dec 2026).
- Q: What should the first-screen button do? → A: "Break the ice" replaces "See the work". It activates Live through the emblem without scrolling; Work stays in the navigation (23 Dec 2026).
- Q: May a visitor cut the change between Frozen and Live short? → A: No. It plays to the end and the page doesn't scroll until then. Escape cancels only while Live is still loading (24 Dec 2026).
- Q: How does a visitor without a keyboard get out of a slow load? → A: With a Cancel button (24 Dec 2026).
- Q: Which part of OO Moderation Center should the portfolio show? → A: The full feature set, with reminders as one part of moderation (owner, 29 Dec 2026, #134).
- Q: Keep v1.0 as-is and scope gamification, UAE holiday Easter eggs, and ice-to-underwater project pages as v1.1? → A: Yes; v1.0.0 released and closed out first, then v1.1 Intake (#138) approved to go (29 Dec 2026).
- Q: What does "gamify every experience" mean? → A: Keep each project page as a technical spec, replacing the rigid step-by-step slideshows with interactive experiences that let the visitor feel the problem and see why sn0-y's solution works (29 Dec 2026, #138).
- Q: How should underwater bubbling work with Frozen and Live? → A: Live mode only (Frozen/Live switch is the toggle). Bubbles both loop gently and react to the visitor (29 Dec 2026, #138).
- Q: Which UAE holidays should be included? → A: Nine — New Year's Day, Eid Al Fitr, Arafah Day, Eid Al Adha, Islamic/Hijri New Year, Prophet Muhammad's Birthday (Mawlid Al-Nabi), Flag Day, Commemoration Day, and UAE National Day / Eid Al Etihad (29 Dec 2026, #138).
- Q: How should holiday Easter eggs activate and appear in Frozen vs Live? → A: Auto-activate on the UAE date (`Asia/Dubai`) only. Show in both Frozen (static palette + personal message/story) and Live (highly reactive effects, site colour shifts, calligraphy welcome animations, and personal story) (29 Dec 2026, #138).
- Q: How should Hijri dates be calculated? → A: Static `Intl.DateTimeFormat` (`islamic-umalqura`) + overrides or a small calendar package (to settle in ADR-005) (29 Dec 2026, #138).

- Q: What should the nine messages say and how should they be signed? → A: Use the owner’s revisions for New Year, Eid Al Fitr, Flag Day and Commemoration Day and retain the other five drafts. Sign each “— snowy”, with optional lettering animation in Live (29 Dec 2026, #138).

- Q: Which personal dates belong on the calendar? → A: See FR-22. Exclude Floe’s anniversary. The owner was born in the UAE, so there is no move-to-UAE anniversary (29 Dec 2026, #138).

- Q: Which characters are personal favourites for FR-22? → A: The owner supplied the following preferences for design discussion (#138). Characters are allowed on their anniversary only, once there is artwork that may be used (30 Dec 2026).
  - Honkai: Star Rail — Firefly, Cerydra, Sparkle, Sparxie, Robin
  - Genshin Impact — Furina, Anastasya, Navia, Columbina, Sandrone, Citlali, Ayaka, Raiden, Yoimiya, Kokomi
  - Wuthering Waves — Jinhsi, Jianxin, Cartethyia, Carlotta, Rover (both male and female), Denia
  - Zenless Zone Zero — Astra Yao, Robin, Miyabi, Remielle, Alice
  - Strinova — Michele
  - Hatsune Miku anniversary — Teto, Kagamine Rin and Kagamine Len alongside Miku

- Q: When is the birthday event? → A: Every 25 August in Asia/Dubai (#138).

- Q: Does the experience replace the demo? → A: No. It comes first and leads into the full demo below (30 Dec 2026, #138).
- Q: How long do the holidays last? → A: Both Eids three days, National Day two, the others one (30 Dec 2026, #138).
- Q: One release or several? → A: Three: v1.1 underwater pages and experiences, v1.2 the calendar and UAE holidays, v1.3 personal events and characters (30 Dec 2026, #138).
- Q: How can the owner see an event before its date? → A: With a selector that opens after a hidden set of inputs (30 Dec 2026, #138).
- Q: Should the site say that an event is coming? → A: Yes, with a snowflake timer in the seven days before it (30 Dec 2026, #138).

- Q: Is Robin meant under Zenless Zone Zero too? → A: Yes, from the collaboration (30 Dec 2026, #142).
- Q: Who tops the Genshin list? → A: Furina (30 Dec 2026, #142).
- Q: Who writes the personal events' messages? → A: The owner, each as their own story. The drafts are out of the repo and in #144 (30 Dec 2026).
- Q: Do the characters get their own dates? → A: Yes, their birthdays (30 Dec 2026, #142).
- Q: What was wrong with the first welcomes? → A: Underwhelming, and not unique. Each event now has its own (30 Dec 2026, #142).
- Q: Which dates do the characters without an official birthday get? → A: Their release dates (30 Dec 2026, #142). Taken as the first day each could be played: Robin's is from Honkai: Star Rail, because the Zenless Zone Zero one, 2 December, is National Day. Sparkle's is a leap day.
- Q: Is the look of the water, the experiences and the events approved? → A: Yes, with the merge of the prototype (30 Dec 2026, #143).

Open question: whose artwork? The owner holds that a fan site may use any. The published rules differ: HoYoverse and Kuro allow new fan works but not copies of official art, while Piapro allows its official Miku, Rin and Len illustrations for non-commercial use with credit. Original or commissioned fan art settles it.
