# Requirements v1

Status: draft, frozen when its PR is merged · Track: Lite (5 days or less, no user data, no client depends on it)

**Goal:** help the owner get a junior software engineering job in the UAE. A recruiter should
understand who he is, what he has built and how to reach him in under a minute. An engineer should
find enough depth to want an interview.

**Terms.** *Frozen* is the default page, with the switch off. *Live* is the page with the switch on.

## Must

### FR-01 First screen
As a recruiter, I want the basics at once, so that I can decide whether to read on.
- WHEN a visitor opens the home page on a 390 x 844 screen THE SYSTEM SHALL show name, role, location, CV link, contact link and the switch without scrolling.

### FR-02 Frozen by default
- WHILE the switch is off and no demo has been opened THE SYSTEM SHALL request no demo or framework JavaScript and play no animation.
- IF JavaScript is unavailable THEN THE SYSTEM SHALL still show all text, images and links, and hide the switch.

### FR-03 Work
- THE SYSTEM SHALL list the four main projects from docs/content.md, each with a one-line result and a link to its own page.
- THE SYSTEM SHALL answer five questions on each project page: who needed it, what was going wrong, what was built, one hard decision and why, and what happened next.
- WHERE a project is unreleased THE SYSTEM SHALL label it "In development".

### FR-04 Experience, education and contact
- THE SYSTEM SHALL show experience, education, awards and certificates as plain text.
- WHEN a visitor selects the CV link THE SYSTEM SHALL open a PDF.
- THE SYSTEM SHALL link to email, LinkedIn and GitHub.

### FR-05 Client privacy
- THE SYSTEM SHALL name no client in text, images, links, file names, alt text, metadata or page source.
- WHERE client work is shown THE SYSTEM SHALL use neutral names and art, and made-up data.

## Should

### FR-06 Live switch
- WHEN a visitor turns the switch on THE SYSTEM SHALL load the demos, replace each demo project's screenshot and remember the choice for later visits.
- WHEN a visitor turns the switch off THE SYSTEM SHALL return to the still page.
- WHEN a visitor selects "Try it" on one project THE SYSTEM SHALL load only that demo.
- IF a demo fails to load THEN THE SYSTEM SHALL keep its screenshot and say that the demo is unavailable.

### FR-07 Prize draw demo
- WHEN a visitor enters names and starts a race THE SYSTEM SHALL pick the finishing order with `crypto.getRandomValues` before anything moves, then show the race.
- THE SYSTEM SHALL keep entered names in the browser and send them nowhere.

### FR-08 Support desk demo (Floe)
- WHEN a visitor sends a message as a member THE SYSTEM SHALL show it in the staff view as a ticket.
- WHEN the visitor replies as staff THE SYSTEM SHALL show the reply in the member view.
- THE SYSTEM SHALL label the demo as a simplified version.

## Could

### FR-09 Leak tracing demo
- WHEN a visitor "leaks" a marked sample image THE SYSTEM SHALL read the mark back and show which made-up tester it belonged to.
- THE SYSTEM SHALL use a generic technique written for this site, never client code.

## Non-functional
- NFR-01 Performance: WHEN the home page first loads with the switch off THE SYSTEM SHALL transfer under 200 KB and score at least 95 for performance in mobile Lighthouse.
- NFR-02 Accessibility: THE SYSTEM SHALL meet WCAG 2.2 AA, work with a keyboard alone and expose the switch as a labelled control with its state.
- NFR-03 Motion: WHILE the device asks for reduced motion THE SYSTEM SHALL keep the switch and demos usable without moving transitions.
- NFR-04 Privacy: THE SYSTEM SHALL set no tracking cookies and load no third-party scripts.
- NFR-05 Sharing: THE SYSTEM SHALL give every page a title, a description and a link preview image.

## Out of scope (v1)
- Blog, CMS, contact form, accounts, analytics dashboard, Arabic version, a photo of the owner

## Cut order
When the appetite runs out: FR-09, then FR-08, then FR-07 and FR-06. The copy and FR-01 to FR-05 are never cut.

## Clarify log
- Q: Can client names appear? → A: No. Projects may be shown if names are redacted or replaced with demo data (22 Dec 2026).
- Q: What job is the site for? → A: Software engineering, not only web development (22 Dec 2026).
- Q: Can Floe be shown before launch? → A: Yes, marked "In development" (22 Dec 2026).
- Q: Is Strinova Map Assistant client work? → A: No, community work. It can be named and linked (22 Dec 2026).
- Q: Whose commits are "Mieko Hikari"? → A: The owner's old Git name (22 Dec 2026).
- Q: Priority against Floe? → A: Floe comes first (22 Dec 2026).

Open questions are on the Intake issue.
