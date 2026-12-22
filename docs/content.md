# Content

The copy on the approved page, Version 6, 22 December 2026. Change it here first, then on the page.
Facts marked _confirm_ need the owner's answer before release.

Clients that may be named: Strinova, Fate Trigger, Game Test Pilot, Ordinary Oddness. Any other is
"one more under NDA". See [ADR-003](decisions/ADR-003-named-clients.md).

## Page order

First screen, Work, Servers, Experience, Contact.

## First screen

> **sn0-y**
>
> I build and run the software that online communities depend on.
>
> _Sheikh Showhanur Rahman, United Arab Emirates_

Button: **See the work**. Switch: **Frozen / Live**.

## Work

> **Game studios use my bots to protect their visual assets.**
>
> I work with Strinova, Fate Trigger, Ordinary Oddness, Game Test Pilot and one more under NDA.

| Order | Project | Copy | Demo | Notes |
| --- | --- | --- | --- | --- |
| 1 | Leak tracing | Every picture is marked for the person who receives it. If it leaks, the mark says who had it. | FR-09 | General technique, never client code |
| 2 | Playtest access | Staff import the sign-up sheet, chosen testers get their role, and each one collects their own key. | FR-12 | Used for Fate Trigger and Strinova |
| 3 | Honeypot | Catches hacked accounts that post scams. A trap channel gives them away, and known scam pictures are recognised even after someone changes them. I built it, and it will soon run in Game Test Pilot and Ordinary Oddness. | FR-11 | Own work, inspired by communities the owner has worked for. Not in use yet on 22 December 2026; change the last sentence when it is |
| 4 | Floe Modmail | A support desk for Discord communities, in development. Members write to one bot, and staff answer from a dashboard. | FR-08 | Own product |
| 5 | Prize draw | A fair draw for a community challenge. Every day you check in is one more ticket, and the result is fixed before the race is shown. | FR-07 | Made for Game Test Pilot |
| 6 | Map Assistant | A map planner for Strinova players. I am its second-highest contributor. This small version is drawn for this site. | FR-14 | Link: [Open the real tool](https://strinova.fsltech.cn/). [Repository](https://github.com/fsltech-team/Strinova-Map-Assistant): 143 of 393 commits on 22 December 2026, under the owner's old Git name, Mieko Hikari |

Under each still: "Go live to use this one."

Each project page is 300 to 400 words with one diagram or screenshot. Not written yet.

## Servers

> **It all runs on servers I look after.**
>
> Three of them. I used to join them with a WireGuard mesh I set up by hand. Now each one stands on its own, which is simpler and breaks less.

| Part | Caption |
| --- | --- |
| Control server | Dokploy: builds and deploys |
| Worker 1 | Client bots, PostgreSQL |
| Worker 2 | Modmail, wikis, Redis |
| Backups | S3 storage |
| GitHub, Visitors, Discord | My code; Open a site; Members and messages |

> One server only deploys. Two run everything. Each worker has its own Docker, its own Traefik and its own firewall, so neither depends on the other.

## Experience

**Freelance software developer**, game studios and communities, since 2025

> I build Discord bots and web apps for game studios and communities, then keep them running on my own servers.

- For Fate Trigger and Strinova: playtest access
- For Game Test Pilot: message exports and a prize draw app
- Before this: bots for clients on Fiverr, 2020 to 2023, 4 delivered

**Lead moderator**, Strinova

> I lead moderation in the official Strinova Discord, and build the tools the team uses.

- Wrote Strinova Navigator, the server's open-source bot: events, prize claims, weekly moderator reports and bulk roles
- Host its support desk and documentation
- Second-highest contributor to the community map planner

**Community manager**, Ordinary Oddness

> I set up the game's Discord server and run its community until the full release.

- Built the server from nothing: channels, roles and permissions
- Wrote and published its rules
- Building its moderation bot

**Administrator**, Game Test Pilot

> I look after a community that tests games before they come out: its bots, moderation, events and documentation.

- Built its playtest access, message export and prize draw tools
- Set up its documentation site
- Run community surveys and report the results to the team

**BSc Information Technology**, Curtin University Dubai, expected 2027

> Weighted average 82 out of 100.

- 2nd place, Infobip x e& AI Chatbot Hackathon, October 2025, with a university assistant
- Hackathon Coordinator, Curtin Tech Society
- Cisco Networking Academy: Switching, Routing, and Wireless Essentials; Enterprise Networking, Security, and Automation
- AWS Academy Graduate, Cloud Foundations

## Contact

> **Say hello**

Email me, LinkedIn, GitHub. The CV joins them when it is ready.

## Not on the page

- **Role dates, for the CV:** Strinova since 19 June 2024, Ordinary Oddness since 20 October 2026. Game Test Pilot since 7 June 2026.
- **Community moderator, for the CV:** the official Discord servers of Marvel Rivals, 19 February to August 2026, and Neverness to Everness, about March to August 2026. Each has thousands of members or more. Public roles, not clients; see [ADR-003](decisions/ADR-003-named-clients.md). Currently a moderator for the official Wuthering Waves Discord server.
- **CommandKit:** added radio and checklist support for Discord modals. Small, so left out.

## Assets

| Asset | Status | Who |
| --- | --- | --- |
| Snowflake emblem and favicons | Done: `docs/design-system/assets/Emblem` | |
| Stills of the demos | Done: `docs/site/img` | |
| Floe screenshots, made-up names, for its project page | Done: `apps/web/src/assets/floe` | |
| Map Assistant screenshot, for its project page | To capture | Owner picks, agent captures |
| General CV, PDF, clients as in ADR-003 | Drafted: `docs/cv` | Owner approves and publishes |
| Link preview image | Done: `docs/design-system/assets/LinkPreview` | |

## Leave out

Cancelled projects, private repos presented as links, and anything that points to the client under NDA.
