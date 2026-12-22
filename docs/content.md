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
| 4 | Floe Modmail | A support desk for Discord communities, in development. Members write to one bot, and staff answer from a dashboard. | FR-08 | Own product. _confirm:_ today staff answer in Discord, and the dashboard is for reading and settings |
| 5 | Prize draw | A fair draw for a community challenge. Every day you check in is one more ticket, and the result is fixed before the race is shown. | FR-07 | Made for Game Test Pilot |
| 6 | Map Assistant | A map planner for Strinova players. I am its second-highest contributor. This small version is drawn for this site. | FR-14 | Link: [Open the real tool](https://strinova.fsltech.cn/). [Repository](https://github.com/fsltech-team/Strinova-Map-Assistant): 143 of 393 commits on 22 December 2026, under the owner's old Git name, Mieko Hikari |

Under each still: "Go live to use this one."

The text of each project's own page is under [Project pages](#project-pages).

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

- **CommandKit:** added radio and checklist support for Discord modals. Small, so left out.

## Project pages

Each project page is a spec sheet: facts, a diagram you step through, and five rows that open. What each
part does is in [design.md](design.md#project-pages). The facts, steps and rows together are 300 to 400
words. The summary under the title is the copy from the Work table.

### Leak tracing

| Fact | Value |
| --- | --- |
| Status | In use |
| For | Communities that run closed beta tests |
| Kind | Discord bot |
| Handles | Images only |
| A trace gives | The picture, whose copy it was, and when they opened it |
| Stack | TypeScript, discord.js, Sapphire, PostgreSQL, S3, sharp |

**Follow a picture**

1. **Upload.** A tester posts a screenshot. The bot takes it and stores it under a media ID.
2. **Button.** The chat gets a message with a button. The picture itself isn't shown.
3. **Open.** Another tester presses the button, and the bot queues a watermark job for them.
4. **Mark.** The job marks their copy with a viewer ID, made for that one person and that one picture.
5. **Trace.** If the copy turns up outside, the ID leads back to the picture, the person and the time.

**Who needed it**

Communities that host beta tests and let their testers talk to each other. When testers can share what they
see and coordinate, the feedback is worth much more.

**What was going wrong**

Members were stealing each other's screenshots. A stolen picture still had the first player's in-game
watermark on it, so it pointed at the wrong person. It forced us to turn attachments off for everyone.

**What I built**

A bot that stands between the person who posts a picture and the people who look at it. Nobody sees a
picture until they ask for it, and asking is what creates their marked copy. Two people who open the same
screenshot get two different copies, so a leaked one belongs to exactly one of them.

**One hard decision**

Leaving video out. Marking a video for every viewer is expensive. The cheaper way is to send people to a
website to watch it, but members are wary of being sent to a website from a chat. Neither was good enough,
so the bot does one thing, and does it for pictures only.

**What happened next**

Testers can share screenshots again (_confirm_), and a leaked one can be traced. Video is still unsolved.
The demo on this page uses a general technique I
wrote for this site, not the one the bot uses. You can mark a picture, leak it, and then try to hide who
did it.

### Playtest access

| Fact | Value |
| --- | --- |
| Status | In use, adjusted for each event |
| For | Strinova and Fate Trigger |
| Kind | Discord bot |
| Versions | Three |
| Gives out | Roles, test accounts or keys |
| Stack | TypeScript, discord.js, Spraxium |

**Choose a version**

1. **Member list.** For Strinova. The bot checks whether you are on the list of testers. If you are, you get the role that opens the playtest channels.
2. **First come, first served.** For Fate Trigger. There is a pool of test accounts. Each person who asks gets the next one, until none are left.
3. **Matched in advance.** Every key is matched to a Discord user before the event starts. You can collect yours and nobody else's.

**Who needed it**

Strinova came first. It ran beta tests for new and upcoming features and characters, and the testers needed
a place to talk about them. Fate Trigger needed it more recently, to hand test accounts to players around
the world.

**What was going wrong**

Playtest channels hold confidential information, so only the right members can be let in. Each of them needs
a role of their own, and some need an account or a key as well. That is a lot of small steps to get right,
and a mistake lets in someone who shouldn't be there.

**What I built**

A bot that answers two questions: are you allowed in, and what do you get? The three versions answer them
differently. One checks a list and gives a role. One hands out whatever is next in the pool. One already
knows what belongs to whom, and only has to deliver it.

**One hard decision**

Not pretending that one bot fits every event. The versions look alike from the outside, but the rule about
who gets what is different each time, and that rule is the part that has to be right. So I still adjust the
bot to what each recruitment event really needs.

**What happened next**

The need came back, in a new shape each time. The bot isn't as flexible as I want yet, so it still needs work
before each event. The demo on this page shows staff choosing testers, and each
tester collecting a key.

### Honeypot

| Fact | Value |
| --- | --- |
| Status | Built, not in use yet |
| Going to | Game Test Pilot and Ordinary Oddness |
| Kind | Discord bot |
| Watches | One trap channel, and every picture posted anywhere else |
| Compares | Picture hashes |
| Stack | discord.js, sharp, SQLite |

**Follow a scam**

1. **Post.** A hacked account posts a scam picture.
2. **Trap.** If it lands in the trap channel, the account is caught, whatever the picture shows.
3. **Compare.** Anywhere else, the bot turns the picture into a hash and compares it with the hashes of known scams.
4. **Act.** If they are close enough, the bot acts on the account.
5. **Report.** It posts a similarity report to a channel, showing what matched and how closely.

**Who needed it**

Large communities. The more members there are, the harder it is to find the one account that has been taken
over, and the more people see what it posts.

**What was going wrong**

Compromised accounts got past every rule we had. They belong to real members, so there is little to tell
them apart by until they start posting.

**What I built**

Two checks in one bot. The first is a trap: a channel that nobody has a reason to post in, so anything
posted there gives the account away. The second looks at every picture attached anywhere in the server and
compares its hash with known scams. A hash describes what a picture looks like, so a small change to the
picture makes only a small change to the hash.

**One hard decision**

Checking every picture, and not only the trap. A trap alone is simpler, but it only catches accounts that
walk into it. Checking pictures means the bot can act on a resemblance, and a resemblance can be wrong. So
every time it acts on a match, it posts a report that people can check (_confirm_).

**What happened next**

It is finished but not running anywhere yet. Game Test Pilot and Ordinary Oddness are first. In the demo on
this page you can change a scam picture and see whether the bot still recognises it.

### Floe Modmail

| Fact | Value |
| --- | --- |
| Status | In development |
| For | Communities of any size |
| Kind | Discord bot, API and dashboard |
| Works now | Private messages, reading and settings on the dashboard |
| Built for | Millions of members |
| Stack | TypeScript, Bun, Spraxium, Next.js, Elysia, PostgreSQL, Redis |

**Follow a message**

1. **Write.** A member sends the bot a message. They don't need to know who is on duty.
2. **Look up.** The API finds what belongs to that member. Lookups are built to stay quick as a community grows.
3. **Answer.** Staff reply from a private forum post in Discord, and the bot delivers the reply to the member.
4. **Read back.** The whole conversation is on the dashboard, notes between staff included.

**Who needed it**

Any community whose members need to reach its staff in private, from a small server to one with millions of
members. I moderate communities myself, so I know the need from the staff's side.

**What was going wrong**

I couldn't find a public modmail bot I wanted to keep. Some are missing things that a busy team needs: a
dashboard, snippets for common answers, a queue, or storage for attachments. Others have them, but put most
of the essentials behind a paywall.

**What I built**

A support desk in three parts: a bot, a dashboard and an API. The bot carries messages between members and
staff. The dashboard is where staff find past conversations and change the settings. Not everything on my own
list is there yet. Snippets, for example, aren't built.

**One hard decision**

Building for a community of millions from the start, while keeping it open to small ones. It would be quicker
to build for small servers first and worry about size later (_confirm_). I am building it carefully instead,
with efficient lookups and a lot of safeguards, so that one project can serve both.

**What happened next**

It is still in development, and it is my main project. The goal is simple to say: once a community has Floe,
it never needs to look for another modmail bot. In the demo on this page you can be the member and the staff
at the same time, and see what each side sees.

### Prize draw

| Fact | Value |
| --- | --- |
| Status | Made for one event |
| For | Game Test Pilot |
| Kind | Web app |
| Takes in | A CSV file: user ID, username, days |
| Shortlist | 40 people |
| Races | Five, with eight people in each |
| Winners | 20, the first four in each race |
| Stack | TypeScript, React, Elysia, SQLite |

**Follow a ticket**

1. **Check in.** A member posts a screenshot of their score for the day.
2. **Count.** Our utility bot exports the messages to a zip file, small enough for an AI agent to read. That gives a tally of the days each person checked in.
3. **Shortlist.** The site takes the list and draws 40 people from it. More days means a better chance.
4. **Group.** The 40 are shuffled into five groups of eight.
5. **Roll.** When the start button is pressed, random numbers settle that race's finishing order.
6. **Race.** Eight minecarts play out that result, and the first four win.

**Who needed it**

Game Test Pilot, during an event it ran with partner communities. Everyone played the same daily game and
competed for a prize pool. This draw was for the bonus beside it, a giveaway that rewarded daily check-ins.

**What was going wrong**

The check-ins were screenshots in a chat. Before anyone could win, somebody had to work out who had posted
and on how many days. The draw also had to favour people who kept coming back.

**What I built**

The path from chat to winner. Each day checked in is one ticket for the shortlist. After that everyone is equal, with
the same chance in their race. If a winner turns out not to be eligible, the place goes to the next one in that race.

**One hard decision**

Settling the result before anything moves. A race is more fun to watch than a name on a screen, but it must
not decide who wins. So the random numbers come first and the race only shows them. A cart can be a front
runner or a closer, but that only changes how it gets to its place, never which place it gets.

**What happened next**

_confirm: how the draw went._ It was a fun side project, and I borrowed the running styles from horse racing
games to keep people watching. The demo on this page is a small version. Enter some names and start it.

### Map Assistant

| Fact | Value |
| --- | --- |
| Status | Live |
| For | Competitive Strinova players |
| Kind | Web app |
| My part | The core drawing feature |
| My commits | 143 of 393, on 22 December 2026 |
| Stack | TypeScript, React, Pikaso, Vite |

**Make a plan**

1. **Map.** Choose a map. It sits at the bottom, as a picture on a canvas.
2. **Draw.** Draw lines over it to show where everyone goes.
3. **Place.** Drag characters onto the map. Each one is another picture, laid over the first.

**Who needed it**

Competitive Strinova players, who want to plan a game with their own team before they play it.

**What was going wrong**

We didn't really have a planner. So a few of us from the community got together to make one, as a web app
that a team can plan on. It was the first time I had worked on a project with other people.

**What I built**

The core drawing feature, and the way pictures are laid over each other on the canvas. That is what turns a
picture of a map into something you can plan on. The others built the rest with me, and I am the project's
second-highest contributor.

**One hard decision**

Giving up on my own canvas. I started by writing the drawing code by hand, and I wasn't good enough yet to
finish it that way. So I went looking for a library that could do it. In the project's first week I replaced
my code with one called Pikaso, and built the drawing tools and the picture layers on top of it.

**What happened next**

The planner is online, and anyone can use it. The code is public too, under my old name, Mieko Hikari. I
started on it in September 2024, before AI took over coding, so everything was manual. Every line of it was
written by hand. The small version on this page is drawn for this site.

Links: [Open the real tool](https://strinova.fsltech.cn/),
[Repository](https://github.com/fsltech-team/Strinova-Map-Assistant)

## Assets

| Asset | Status | Who |
| --- | --- | --- |
| Snowflake emblem and favicons | Done: `docs/design-system/assets/Emblem` | |
| Stills of the demos | Done: `docs/site/img` | |
| Floe screenshots, made-up names, for its project page | Mockups exist; export 2 or 3 | Owner |
| Map Assistant screenshot, for its project page | To capture | Owner picks, agent captures |
| General CV, PDF, clients as in ADR-003 | Current CV targets one role | Owner |
| Link preview image | To make from the emblem and hero line | Agent |

## Leave out

Cancelled projects, private repos presented as links, and anything that points to the client under NDA.
