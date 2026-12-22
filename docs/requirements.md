# Requirements v1

Status: frozen on 22 December 2026, FR-03 (#7) and FR-01 (#41) changed the same day · Track: Lite (no user data, no client depends on it; the owner set no time budget)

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

### FR-02 Frozen by default
- WHILE the switch is off THE SYSTEM SHALL request no demo or framework JavaScript and play no animation.
- IF JavaScript is unavailable THEN THE SYSTEM SHALL still show all text, images and links, let visitors choose projects and open roles, and hide both switches.

### FR-03 Work
- THE SYSTEM SHALL list the six projects from docs/content.md by name and show one at a time, with one or two sentences and a still.
- THE SYSTEM SHALL give each of the six projects its own page, an interactive spec sheet with its facts, a diagram in steps, the project's still or demo, and answers to five questions: who needed it, what was going wrong, what was built, one hard decision and why, and what happened next.
- WHEN a visitor chooses a step of the diagram THE SYSTEM SHALL mark that step and explain it in words, in Frozen and without JavaScript too.
- WHEN a visitor opens a question THE SYSTEM SHALL show its answer and leave the others as they are.
- WHILE Live is on THE SYSTEM SHALL run the project's demo on its page.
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
- WHEN a visitor turns the switch on THE SYSTEM SHALL show the emblem turning until Live has loaded, then replace every still with its demo.
- WHEN a visitor turns the switch off THE SYSTEM SHALL return to the still page at once.
- THE SYSTEM SHALL remember the choice for later visits.
- IF Live fails to load THEN THE SYSTEM SHALL stay Frozen, keep the stills and say what to do.

### FR-10 Light and dark
- THE SYSTEM SHALL follow the device's theme until the visitor uses the theme switch, then remember that choice.
- WHEN a visitor changes the theme THE SYSTEM SHALL keep the current mode.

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

## Could

### FR-14 Map planner demo
- WHEN a visitor draws routes or places markers THE SYSTEM SHALL show them, and run the plan when asked, on a map drawn for this site.

### FR-15 Living ice
- WHILE Live is on, WHEN the pointer moves over the first screen THE SYSTEM SHALL move the ice and the emblem with it, and draw nothing once they rest.

## Non-functional
- NFR-01 Performance: WHEN the home page first loads with the switch off THE SYSTEM SHALL transfer under 200 KB and score at least 95 for performance in mobile Lighthouse.
- NFR-02 Accessibility: THE SYSTEM SHALL meet WCAG 2.2 AA, work with a keyboard alone and expose the switch as a labelled control with its state.
- NFR-03 Motion: WHILE the device asks for reduced motion THE SYSTEM SHALL keep the switch and demos usable without moving transitions.
- NFR-04 Privacy: THE SYSTEM SHALL set no tracking cookies and load no third-party scripts.
- NFR-05 Sharing: THE SYSTEM SHALL give every page a title, a description and a link preview image.

## Out of scope (v1)
- Blog, CMS, contact form, accounts, analytics dashboard, Arabic version, a photo of the owner

## Cut order
There is no time budget, so nothing is cut because of a date. If the owner decides to cut, the order is FR-15, then FR-14, then the demos in the order FR-13, FR-12, FR-11, FR-09,
FR-08 and FR-07. A project whose demo is cut keeps its still. The copy, FR-01 to FR-06 and FR-10 are never cut.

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
- Q: Which projects get their own page? → A: All six (22 Dec 2026).
- Q: Who wrote the Honeypot? → A: The owner. It isn't in use yet, but soon will be in Game Test Pilot and Ordinary Oddness (22 Dec 2026).
- Q: Is the design approved? → A: Yes, Version 6, both the design system and the page (22 Dec 2026).
- Q: What is a project page? → A: An interactive spec sheet, not an article (22 Dec 2026).
- Q: Is the Honeypot in use? → A: Yes. Game Test Pilot and Ordinary Oddness are next (22 Dec 2026).
- Q: Where do Floe's staff answer? → A: In a ticket inside Discord. The dashboard is for reading and settings (22 Dec 2026).
- Q: Where are the switches? → A: In a bar of their own at the top right of every page. On phones, one icon that opens to show both (22 Dec 2026).
- Q: May the partners of the Prize draw event be named? → A: Yes, as partners (22 Dec 2026).

Open questions are on the Intake issue.
