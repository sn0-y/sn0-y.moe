# Content

The approved copy, settled on 23 December 2026 (#7). Change it here first, then on the page.

Clients that may be named: Strinova, Fate Trigger, Game Test Pilot, Ordinary Oddness. Any other is
"one more under NDA". Partners of the Prize draw event may be named with it: aimdle.gg, the official Valorant
Discord server and the Valorant LFG server. See [ADR-003](decisions/ADR-003-named-clients.md).

## Page order

First screen, Work, Servers, Experience, Contact.

## First screen

> **sn0-y**
>
> I build and run the software that online communities depend on.
>
> _Sheikh Showhanur Rahman, United Arab Emirates_

Button: **Break the ice** (shown in Frozen when JavaScript is available; activates Live through the emblem without scrolling).

While Live takes more than a second to load, on any page: **Cancel**.

The switches, **Frozen / Live** and light or dark, are at the top right of every page.

## Work

> **I build the tools behind gaming communities.**
>
> I work with Strinova, Fate Trigger, Ordinary Oddness, Game Test Pilot and one more under NDA.

| Order | Project | Copy | Demo | Notes |
| --- | --- | --- | --- | --- |
| 1 | Leak tracing | Each image carries a unique watermark tied to its recipient. If it leaks, the original recipient can be identified. | FR-09 | General technique, never client code |
| 2 | Playtest access | The bot checks who can join a playtest. Depending on the event, it grants a Discord role, hands out a test account or delivers a personal key. | FR-12 | Used for Fate Trigger and Strinova |
| 3 | Honeypot | I built a bot that catches compromised accounts through a trap channel and recognises edited copies of known scam images. It's already in use, with Game Test Pilot and Ordinary Oddness next. | FR-11 | Own work, inspired by communities the owner has worked for. Change the last sentence when it runs in those two |
| 4 | Floe Modmail | I'm building a Discord support desk where members message a bot and staff reply in private tickets. The dashboard keeps the conversation history and staff notes. | FR-08 | Own product. Staff never answer from the dashboard |
| 5 | Prize draw | Each daily check-in earns one ticket for the shortlist. Once the finalists are chosen, everyone in each race has an equal chance, and the result is set before the carts move. | FR-07 | Made for Game Test Pilot and its event partners |
| 6 | Map Assistant | I built the drawing tools and image layers that Strinova teams use to plan routes together. Try a smaller version here. | FR-14 | Link: [Open the real tool](https://strinova.fsltech.cn/). [Repository](https://github.com/fsltech-team/Strinova-Map-Assistant): 143 of 393 commits on 22 December 2026, under the owner's old Git name, Mieko Hikari |

Under each still: "Go live to use this one."
Then a link to the project's own page: "More about Leak tracing", and so on.

The text of each project's own page is under [Project pages](#project-pages).

## Servers

> **It all runs on servers I look after.**
>
> I run three servers. One builds and deploys the software. The other two run it.

| Part | Caption |
| --- | --- |
| Control server | Dokploy: builds and deploys |
| Worker 1 | Client bots, PostgreSQL |
| Worker 2 | Modmail, wikis, Redis |
| Backups | S3 storage |
| GitHub, Visitors, Discord | My code; Open a site; Members and messages |

> I used to connect the servers through a WireGuard mesh I configured by hand. Now each worker has its own Docker, Traefik and firewall, so it can run independently.

## Experience

**Freelance software developer**, game studios and communities, since 2025

> I build and host Discord bots and web apps for game studios and their communities.

- For Fate Trigger and Strinova: playtest access
- For Game Test Pilot: message exports and a prize draw app
- Before this: bots for clients on Fiverr, 2020 to 2023, 4 delivered

**Lead moderator**, Strinova

> I lead moderation on Strinova's official Discord and build the tools our moderators use.

- Wrote Strinova Navigator, the server's open-source bot: events, prize claims, weekly moderator reports and bulk roles
- Host its support desk and documentation
- Second-highest contributor to the community map planner

**Community manager**, Ordinary Oddness

> I set up the Ordinary Oddness Discord server and manage the community through to launch.

- Built the server from nothing: channels, roles and permissions
- Wrote and published its rules
- Built OO Moderation Center so staff can look up rules in four languages, review reports and keep case notes

**Administrator**, Game Test Pilot

> I manage bots, moderation, events and documentation for a community that tests games before release.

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

## Project pages

Each project page is a spec sheet: a scene with steps you go through, the demo, facts, and five rows that open. What each
part does is in [design.md](design.md#project-pages). The facts, steps and rows together are 300 to 400
words. The summary under the title is the copy from the Work table.

Button under the steps, in Live only: **Play the steps**, and **Stop** while they play. Playtest access has
versions instead of steps, so it has no button. The page ends with a link to the next project in the order of
the Work table, "Next: Playtest access", and the last one leads back to the first.

### Leak tracing

| Fact | Value |
| --- | --- |
| Status | In use |
| For | Communities that run closed beta tests |
| Kind | Discord bot |
| Handles | Images only |
| A trace gives | The picture, whose copy it was, and when they opened it |
| Stack | TypeScript, discord.js, Sapphire, PostgreSQL, S3, sharp, bwip-js |

**Follow a picture**

1. **Upload.** A tester posts a screenshot. The bot takes it, keeps it in S3 storage and tracks it in a database under a media ID.
2. **Button.** The chat gets a message with a button, tied to that media ID. The picture itself isn't shown.
3. **Open.** Another tester presses the button, and the bot queues a watermark job for them.
4. **Mark.** The job marks their copy with a viewer ID, made for that one person and that one picture.
5. **Trace.** If the copy turns up outside, the ID traces it to the picture, its recipient and the time.

**Who needed it**

Communities that host beta tests and let their testers talk to each other. When testers can share what they
see and coordinate, the feedback is worth much more.

**What was going wrong**

Members were stealing each other's screenshots. A stolen picture still had the first player's in-game
watermark on it, so it pointed at the wrong person. It forced us to turn attachments off for everyone.

**What I built**

A bot that stands between the person who posts a picture and the people who look at it. Nobody sees a
picture until they ask for it, and asking is what creates their marked copy. Two people who open the same
screenshot get two different copies, so a leaked copy can be traced back to its recipient.

**One hard decision**

Leaving video out. Marking a video for every viewer is expensive. The cheaper way is to send people to a
website to watch it, but members are wary of being sent to a website from a chat. Neither was good enough,
so the bot does one thing, and does it for pictures only.

**What happened next**

Testers can share screenshots again, through the bot, and a leaked copy can be traced back to its recipient. Video is still unsolved.
The demo on this page uses a general technique I wrote for this site, not the one the bot uses. You can mark
a picture for a recipient, edit it, and see whether the mark still identifies whose copy it was.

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
| Status | In use |
| Next | Game Test Pilot and Ordinary Oddness |
| Kind | Discord bot |
| Watches | One trap channel, and every picture posted anywhere else |
| Compares | Picture hashes |
| Stack | discord.js, sharp, Tesseract, SQLite |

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
walk into it. Checking pictures means the bot can act on a resemblance, and a resemblance can be wrong. Every
time it acts on a match, it posts a report of how similar the two pictures were.

**What happened next**

It is running, and Game Test Pilot and Ordinary Oddness are next. In the demo on
this page you can change a scam picture and see whether the bot still recognises it.

### Floe Modmail

| Fact | Value |
| --- | --- |
| Status | In development |
| For | Communities of any size |
| Kind | Discord bot, API and dashboard |
| Works now | Tickets in Discord, with a dashboard for reading and settings |
| Built for | Millions of members |
| Stack | TypeScript, Bun, Spraxium, Next.js, Elysia, PostgreSQL, Redis |

**Follow a message**

1. **Write.** A member sends the bot a message. They don't need to know who is on duty.
2. **Look up.** The API finds what belongs to that member. Lookups are built to stay quick as a community grows.
3. **Answer.** Staff reply in a private ticket inside Discord, and the bot delivers the reply to the member.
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
staff. The dashboard is where staff look up conversations and change the settings. Not everything on my own
list is there yet. Snippets, which the demo shows, aren't built.

**One hard decision**

Building for a community of millions from the start, while keeping it open to small ones. It would be quicker
to build for small servers first and worry about size later. But I need it for a community that expects a
large intake, so it has to be just as ready for that, with efficient lookups and a lot of safeguards.

**What happened next**

It is still in development, and it is what I work on most. The free plan is meant to be generous, and the paid
one is for servers as they scale. Once a community has Floe, it should never need another modmail bot. In the demo on this page you can be the member and the staff
at the same time, and see what each side sees.

### Prize draw

| Fact | Value |
| --- | --- |
| Status | Finished, used for one event |
| For | Game Test Pilot |
| Partners | aimdle.gg, the official Valorant Discord server, Valorant LFG |
| Kind | Web app |
| Takes in | A CSV file: user ID, username, days |
| Shortlist | 40 people |
| Races | Five, with eight people in each |
| Winners | 20, the first four in each race |
| Stack | TypeScript, React, Elysia, SQLite |

**Follow a ticket**

1. **Check in.** A member posts a screenshot of their score for the day.
2. **Count.** Our utility bot exports the messages to a zip file, small enough for an AI agent to read. The agent tallies each person's days.
3. **Shortlist.** The site takes the list and draws 40 people from it. More days means a better chance.
4. **Group.** The 40 are shuffled into five groups of eight.
5. **Roll.** When the start button is pressed, random numbers settle that race's finishing order.
6. **Race.** Eight minecarts play out that result, and the first four win.

**Who needed it**

Game Test Pilot, for an event with the official Valorant Discord server and the Valorant LFG server. Everyone
played on aimdle.gg and competed for 2,000 USD. This draw was the bonus beside it, for daily check-ins.

**What was going wrong**

The check-ins were screenshots in a chat. Somebody had to work out who had posted, and on how many days.
The draw also had to favour people who kept coming back.

**What I built**

The path from chat to winner. Each day checked in is one ticket for the shortlist. After that everyone in a
race has the same chance. If a winner turns out not to be eligible, the place goes to the next one in that
race.

**One hard decision**

Settling the result before anything moves. A race is more fun to watch than a name on a screen, but it must
not decide who wins. So the random numbers come first and the race only shows them. A cart can be a front
runner or a closer, but that only changes how it gets to its place, never which place it gets.

**What happened next**

It went well. Overall engagement rose by 50%, and most members were happy with it. For me it was a fun side
project, and I borrowed the running styles from horse racing games to keep people watching. The code is open
source. The demo on this page is a small version: enter some names and start it.

Links: [Repository](https://github.com/sn0-y/aimdle-gtp-giveaway-app)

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
that a team can plan on.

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
started contributing in September 2024. It was my first team project. The small version on this page is
drawn for this site.

Links: [Open the real tool](https://strinova.fsltech.cn/),
[Repository](https://github.com/fsltech-team/Strinova-Map-Assistant)

## Seventh project for FR-18

Move this row into Work and the case study into Project pages when the seventh page ships.
The Work table above tracks the current build.

| Order | Project | Copy | Demo | Notes |
| --- | --- | --- | --- | --- |
| 7 | OO Moderation Center | I built a Discord bot for Ordinary Oddness. Moderators can review reports and keep case notes, and members can read the rules in four languages. | FR-18 | Link from Ordinary Oddness in Experience |

### OO Moderation Center

| Fact | Value |
| --- | --- |
| Status | In use |
| For | Ordinary Oddness |
| Kind | Discord bot |
| Languages | English, Japanese, Korean and Traditional Chinese |
| Stack | TypeScript, discord.js, Drizzle ORM |

**Follow a reminder**

1. **Choose.** A moderator picks the rule that applies to the conversation.
2. **Preview.** The bot shows the moderator the wording and where the reminder will go. They can still change their mind.
3. **Post.** One reminder appears in the channel in English. Everyone reading the conversation can see it.
4. **Choose a language.** A member presses a language button under the reminder.
5. **Read.** The bot shows the translation to that member alone. The conversation carries on below the original reminder.

**Who needed it**

I manage the Ordinary Oddness Discord server. I set up its channels and roles and wrote its rules.
The people who read those rules and the moderators who apply them use the same bot.

**What was going wrong**

A rule can be easy to find when you first join a server and hard to find in the middle of a conversation.
A moderator needs to point to one line. A member might need that line in a different language.

**What I built**

I built OO Moderation Center. Members can look up a rule by number and read it privately.
Moderators can bring the same rule into a conversation. When something needs a closer look,
staff can review a report, read the member’s case history and leave notes for the next moderator.

**One hard decision**

Which part of a reminder should everyone see? Posting four versions would take up most of a phone
screen. Sending everything privately would leave the rest of the channel guessing which rule applied.
I kept one reminder in the conversation and made each translation private.

**What happened next**

The bot is running in the Ordinary Oddness server. Try both sides of a reminder here. Pick a rule
as a moderator, then switch languages as a reader. The examples are made up for this page.
Only the reply underneath changes when you choose another language.

## Moderation demo copy

Use “Rule”, “Preview”, “Post reminder”, “Channel”, “Only you can see this” and “Reset”.
These are fictional rules for a drawing club.

| Rule | English | 日本語 | 한국어 | 繁體中文 |
| --- | --- | --- | --- | --- |
| Credit | Name the artist when you share a drawing. | 絵を共有するときは作者の名前を書いてください。 | 그림을 공유할 때는 작가의 이름을 적어 주세요. | 分享畫作時，請註明作者姓名。 |
| Feedback | Ask before giving feedback. | 感想を伝える前に、相手に聞いてください。 | 피드백을 주기 전에 먼저 물어봐 주세요. | 提供意見前，請先徵得對方同意。 |

## Assets

| Asset | Status | Who |
| --- | --- | --- |
| Snowflake emblem and favicons | Done: `docs/design-system/assets/Emblem` | |
| Stills of the demos | Done: `docs/site/img` | |
| Floe screenshots, made-up names, for its project page | Done: `apps/web/src/assets/floe` | |
| General CV, PDF, clients as in ADR-003 | Drafted: `docs/cv` | Owner approves and publishes |
| Link preview image | Done: `docs/design-system/assets/LinkPreview` | |

## Leave out

Cancelled projects, private repos presented as links, and anything that points to the client under NDA.
