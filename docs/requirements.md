# Requirements v1

Status: FR-18 expanded for #134 on 29 December 2026. FR-03 and FR-18 updated for #130 on 29 December 2026. Previously frozen on 22 December 2026, FR-03 (#7), FR-01 (#41), movement (#52: FR-02, FR-03, FR-06, FR-15 to FR-17, NFR-01 to NFR-03, NFR-06) changed the same day, and first-screen action (#7: FR-01, FR-06) changed on 23 December 2026, and the change plays to the end (#95: FR-06, NFR-06) and the theme changes the same way (#96: FR-02, FR-10, NFR-03, NFR-06) and controls answer every press (#97: FR-02, FR-16) changed on 24 December 2026 · Track: Lite (no user data, no client depends on it; the owner set no time budget)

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
- THE SYSTEM SHALL give each of the seven projects its own page, an interactive spec sheet with an opening scene (FR-17), a diagram in steps, the project's still or demo, its facts, and answers to five questions: who needed it, what was going wrong, what was built, one hard decision and why, and what happened next.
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
- THE SYSTEM SHALL let the page get deeper in colour below the first screen, with a few large sheets of ice under the content, in Frozen and without JavaScript too.
- WHILE Live is on THE SYSTEM SHALL let those sheets pass at their own speed as the page scrolls and give way to the pointer, then rest.

### FR-17 Project scenes
- THE SYSTEM SHALL open each project page with a scene of that project, drawn for this site.
- WHEN a visitor chooses a step THE SYSTEM SHALL show that step in the scene, in Frozen and without JavaScript too.
- WHILE Live is on THE SYSTEM SHALL move the scene from one step to the next.
- WHILE Live is on and the steps have an order, WHEN a visitor presses "Play the steps" THE SYSTEM SHALL go through them, and stop when the visitor presses it again or chooses a step.

## Could

### FR-14 Map planner demo
- WHEN a visitor draws routes or places markers THE SYSTEM SHALL show them, and run the plan when asked, on a map drawn for this site.

### FR-15 Living ice
- WHILE Live is on, WHEN the pointer moves over the first screen THE SYSTEM SHALL move the ice and the emblem with it, and draw nothing once they rest.
- WHILE Live is on, WHEN the pointer moves over the opening of a project page THE SYSTEM SHALL move its ice in the same way.

## Non-functional
- NFR-01 Performance: WHEN the home page first loads with the switch off THE SYSTEM SHALL transfer under 200 KB and score at least 95 for performance in mobile Lighthouse. WHILE the switch is off THE SYSTEM SHALL load at most 10 KB of compressed script on any page.
- NFR-02 Accessibility: THE SYSTEM SHALL meet WCAG 2.2 AA, work with a keyboard alone and expose the switch as a labelled control with its state. Movement that starts by itself SHALL end within 5 seconds.
- NFR-03 Motion: WHILE the device asks for reduced motion THE SYSTEM SHALL keep the switch and demos usable without moving transitions, change modes, themes and pages at once, and keep the emblem and the scenes still.
- NFR-04 Privacy: THE SYSTEM SHALL set no tracking cookies and load no third-party scripts.
- NFR-05 Sharing: THE SYSTEM SHALL give every page a title, a description and a link preview image.
- NFR-06 Smoothness: THE SYSTEM SHALL never delay, block or take over scrolling, except while the mode or the theme changes (FR-06, FR-10). Movement SHALL cause no main-thread task over 50 ms while the visitor scrolls, measured in Chromium with the CPU slowed 4 times. THE SYSTEM SHALL draw nothing for movement that is off screen, at rest or in a hidden tab.

## Out of scope (v1)
- Blog, CMS, contact form, accounts, analytics dashboard, Arabic version, a photo of the owner

## Cut order
There is no time budget, so nothing is cut because of a date. If the owner decides to cut, the order is FR-17, then FR-16, then FR-15, then FR-14, then the demos in the order FR-13, FR-12, FR-11, FR-09,
FR-08 and FR-07. A project whose demo is cut keeps its still, and one whose scene is cut opens with its title on the ice. The copy, FR-01 to FR-06 and FR-10 are never cut.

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

Open questions are on the Intake issue.
