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
| 1 | Leak tracing | Each tester gets a personal, watermarked copy of a screenshot. If it leaks, staff can compare it with the copies the bot handed out. | FR-09 | General technique, never client code |
| 2 | Playtest access | The bot checks who can join a playtest. Depending on the event, it grants a Discord role, hands out a test account or delivers a personal key. | FR-12 | Used for Fate Trigger and Strinova |
| 3 | Honeypot | I built a bot that catches compromised accounts through a trap channel and recognises edited copies of known scam images. It's already in use, with Game Test Pilot and Ordinary Oddness next. | FR-11 | Own work, inspired by communities the owner has worked for. Change the last sentence when it runs in those two |
| 4 | Floe Modmail | I'm building a Discord support desk where members message a bot and staff reply in private tickets. The dashboard keeps the conversation history and staff notes. | FR-08 | Own product. Staff never answer from the dashboard |
| 5 | Prize draw | Each daily check-in earns one ticket for the shortlist. Once the finalists are chosen, everyone in each race has an equal chance, and the result is set before the carts move. | FR-07 | Made for Game Test Pilot and its event partners |
| 6 | Map Assistant | I built the drawing tools and image layers that Strinova teams use to plan routes together. Try a smaller version here. | FR-14 | Link: [Open the real tool](https://strinova.fsltech.cn/). [Repository](https://github.com/fsltech-team/Strinova-Map-Assistant): 143 of 393 commits on 22 December 2026, under the owner's old Git name, Mieko Hikari |
| 7 | OO Moderation Center | I built the Discord moderation bot for Ordinary Oddness. It takes a report from the first flagged message through evidence, staff review and a private explanation for the member. | FR-18 | Link from Ordinary Oddness in Experience |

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
- Built OO Moderation Center for reports, case files, ban reviews, member notices and server moderation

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
| A trace gives | A side-by-side comparison when there’s a clear match |
| Stack | TypeScript, Bun, PostgreSQL, Drizzle ORM |

**Follow a picture**

1. **Upload.** A tester uploads up to ten screenshots at once. The bot keeps the originals private.
2. **Button.** The bot posts a button in chat under the tester’s name. The screenshots stay hidden.
3. **Open.** Another tester presses the button. Only they can see the copies the bot sends them.
4. **Mark.** Each copy carries a watermark unique to that viewer and picture. Open it again and you get the same copy.
5. **Trace.** Staff compare a leaked picture with a matching copy side by side. If the match is unclear, the bot names nobody.

**Who needed it**

Communities that host beta tests and let their testers talk to each other. When testers can share what they
see and coordinate, the feedback is worth much more.

**What was going wrong**

Members were stealing each other's screenshots. A stolen picture still had the first player's in-game
watermark on it, so it pointed at the wrong person. It forced us to turn attachments off for everyone.

**What I built**

I built a Discord bot that gives each viewer a different copy of the same screenshot. If a picture
turns up outside the test, the bot compares it with the copies it handed out. Staff review a match
before they confirm it. The mark tells them whose copy it was. It can’t tell them who posted it.

**One hard decision**

I decided the bot should sometimes leave staff without a name. Two copies can look close enough
that picking the nearest one would put the wrong tester under suspicion. In that case, the bot
reports no clear match.

**What happened next**

Testers can share screenshots again. Staff can check several leaked images together and see how many point to the same viewer.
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

### OO Moderation Center

| Fact | Value |
| --- | --- |
| Status | In use |
| For | Ordinary Oddness |
| Kind | Discord bot |
| Languages | English, Japanese, Korean and Traditional Chinese |
| Stack | TypeScript, discord.js, Drizzle ORM |

**Follow a report**

1. **Report.** A member reports a drawing posted without credit. The report goes to the staff queue.
2. **Claim.** A moderator takes the report and opens the member’s history.
3. **Check.** The moderator checks the message against the rule, adds a reason and previews a strike.
4. **Review.** In this example the strike brings the case to senior staff. They can approve a ban or choose a temporary timeout.
5. **Notify.** The member gets a private explanation. Staff can see the decision and whether the notice arrived.

**Who needed it**

I manage the Ordinary Oddness Discord server. A member can flag a message in a few clicks.
The moderator who picks it up needs the original message, the relevant rule and the history
behind it. A second moderator may have to review that decision later.

**What was going wrong**

A message can disappear before another moderator sees it. A timeout tells the next person on
shift what happened to the account, but it doesn’t explain why. And a member who has direct
messages turned off can miss the explanation altogether.

**What I built**

I built a Discord bot that connects the report queue, evidence and moderation history. Staff
can start from a message or a member, check earlier cases and preview an action. The case
file keeps the reason, supporting material and later corrections together. Members have their
own view of their standing, notices and cases.

**One hard decision**

What should happen when another strike could mean a ban? I built a review step into that path.
Senior staff can read the earlier cases alongside the new one and choose between a ban and a
timeout. The record shows which decision they made.

**What happened next**

The bot is running in Ordinary Oddness. Try the report above from both sides. Issue a strike,
open the member’s profile, then revoke the case and see what changes. The examples use a
fictional drawing club.

## Moderation demo copy

Use “Rule”, “Preview”, “Post reminder”, “Channel”, “Only you can see this” and “Reset”.
These are fictional rules for a drawing club.

| Rule | English | 日本語 | 한국어 | 繁體中文 |
| --- | --- | --- | --- | --- |
| Credit | Name the artist when you share a drawing. | 絵を共有するときは作者の名前を書いてください。 | 그림을 공유할 때는 작가의 이름을 적어 주세요. | 分享畫作時，請註明作者姓名。 |
| Feedback | Ask before giving feedback. | 感想を伝える前に、相手に聞いてください。 | 피드백을 주기 전에 먼저 물어봐 주세요. | 提供意見前，請先徵得對方同意。 |

## OO Moderation Center showcase

### What the bot handles

Each numbered title and description appears in Frozen. The following “Try” line describes the Live interaction.

1. **Reports and evidence.** Report a message from Discord’s context menu. Staff can claim the report, inspect history, dismiss it, delete the message or issue a strike. A case can include the original message, attachments and a snapshot, or an explanation when evidence is missing.

   Try claiming a report about an uncredited drawing. Compare dismissing it with previewing a strike. Show the attached drawing and preserve the draft when the evidence explanation is missing.

2. **Strikes and ban review.** Staff choose a rule, severity and reason, then check the proposed outcome. Senior staff review escalated cases and choose whether to approve a ban or use a temporary timeout.

   Try both decisions on the same fictional history. Show who made the decision and how a banned member can reach the appeal route.

3. **Case files and staff notes.** Staff can search by case number or member, review evidence, edit reasons, add information, resume unfinished cases and reopen or revoke decisions. Private notes can be added, edited and removed. The log also tracks actions taken directly in Discord.

   Try completing a case started outside the bot. Add a sample staff note, correct the reason, then revoke the case and choose whether to lift the restriction.

4. **Leak cases and agreements.** Staff can preserve evidence before removing a post, decide what the member sees, request an explanation and send an agreement. The acceptance receipt records the wording, language and time. Staff can then unmute the member.

   Try following a fictional unreleased sketch from removal to agreement, acceptance and unmute. Keep the staff evidence separate from the member’s notice.

5. **Member standing and notices.** Members can see their standing, active restrictions and recent cases, read reasons and shared evidence, choose a language, contact staff or follow a ban appeal link. A private inbox keeps notices accessible when direct messages fail.

   Try turning off direct messages. Open the missed notice from the inbox and compare the profile with the staff case file.

6. **Direct actions.** Moderators can apply or end timeouts and mutes, kick, softban, ban or unban a member. They can also remove a message without saving it as case evidence.

   Try choosing an action and inspecting its effect before confirming or cancelling. Compare removing a message with preserving it for a case.

7. **Channel controls.** Staff can clear messages, change slowmode, lock or unlock a channel and start or end a wider lockdown.

   Try slowing a busy drawing challenge, locking the channel and restoring the prior state. Preview a cleanup before applying it.

8. **Rules and announcements.** Staff can preview, publish and update rules in place, post reminders and send announcements. Members can look up a rule privately in English, Japanese, Korean or Traditional Chinese.

   Try the existing reminder. Switch languages and watch only the private reply change.

9. **Server settings and member data.** Server leads can configure permissions, protected members, mute roles, staff attribution, reusable reasons and wording. They can review and export a member’s stored data or erase selected categories.

   Try comparing the actions available to two staff roles. Preview which fictional records would be removed by a scoped data request and cancel or confirm it.

10. **Team statistics.** Monthly summaries show case types, reports handled, median first response time and later revocations by moderator.

    Try moving between two example months. Show the reports behind the median and label every figure as sample data.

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

## UAE holiday messages (v1.1, FR-21)

Reviewed by the owner on 29 December 2026. The New Year message names 2027, its first showing. Ask the
owner for a new one before 1 January 2028.

### New Year's Day

**Hello World,**

Somewhere between the things I finished, the things I abandoned, and the things I promised myself I'd get back to, another year passed.

It's 2027 and I suppose I'm not too proud of where I am, but sometimes you've got to stand tall and tough it out until the very end. For people like us, giving up is never an option.

This year, I hope I spend a little less time worrying about where I should be and a little more enjoying where I am.

Happy New Year. I hope it's kind to you.

— snowy

### Eid Al Fitr

**Eid Mubarak!**

There's something about the morning of Eid. The unfamiliar feeling of having breakfast again, the familiar voices, new clothes and the sweets we fill ourselves up with.

May Allah accept our fasts, our prayers, and the little good deeds nobody else saw.

تقبل الله منا ومنكم

— snowy

### Arafah Day

**Some days are worth slowing down for.**

I spend a lot of my time thinking about what I want to build next. Today, I want to think about who I want to become.

May Allah forgive our shortcomings, accept our duas, and grant us the things we haven't found the words to ask for.

Remember me in yours.

— snowy

### Eid Al Adha

**Eid Mubarak!**

Growing up, I think I understood the celebration long before I understood the sacrifice.

The older I get, the more I appreciate what it means to give something you genuinely care about, to trust Allah with what comes next, and to make sure someone else gets to celebrate too.

May your home be full, your heart be content, and your plate never empty.

— snowy

### Islamic New Year

**A quieter beginning.**

I like that we get another moment in the year to start again. No countdown, no fireworks, just a chance to sit with ourselves and reconsider the direction we're heading.

May Allah bring us closer to Him, make us better to the people around us, and put barakah in the time we're given.

عام هجري مبارك

— snowy

### Prophet Muhammad's Birthday ﷺ

**اللهم صل وسلم على نبينا محمد**

I often think about how much patience it takes to be gentle when you have every reason not to be.

There's so much to learn from the character of the Prophet ﷺ, especially in the way he treated people. I hope I carry more of that kindness into the way I speak, the way I work, and the way I handle disagreements.

— snowy

### UAE Flag Day

Even though it's a country that reminds me I'm not of their blood, it's the only country I know that I can call home.

— snowy

### Commemoration Day

**In remembrance.**

Today I remember those who gave their lives in service of the UAE and the families who carry their absence every day.

I think about people all over the world, too. Everyone has devoted their life to some kind of work, and I too strive for that kind of perfection.

رحم الله شهداء الوطن

— snowy

### UAE National Day · Eid Al Etihad

**Happy birthday to the place I call home. 🇦🇪**

Somewhere between the late nights writing code, the communities I've become part of, and all the things I'm still figuring out, I've been building a life here.

The UAE has given me room to dream a little bigger than I otherwise might have. I hope that one day, something I build gives a little of that back.

كل عام والإمارات بخير

— snowy

## Personal event messages (v1.3, FR-22)

**Drafts. The owner has not approved these.** They are written in the first person to be corrected, so
nothing here may ship until the owner has edited it.

### Honkai: Star Rail

**All aboard.**

Some stories are better from a window seat, with no idea what the next stop looks like.

Happy anniversary to Honkai: Star Rail, and to Firefly, who deserved every sunrise she got.

— snowy

### Wuthering Waves

**Happy anniversary, Wuthering Waves.**

I know this one from both sides. I play it, and I help look after the people who play it, as a moderator of its official Discord server.

On the loud days it's easy to forget that everyone in there turned up because they love the same thing. Today the waves can be as loud as they like.

— snowy

### Zenless Zone Zero

**Be kind, rewind.**

Happy anniversary, Zenless Zone Zero. It made a video shop feel like the coolest place in the city, and I've had a soft spot for old televisions ever since.

Turn the volume up. Astra Yao would.

— snowy

### snowy's birthday

**Apparently, it's my birthday.**

Another year older, considerably more experienced at creating problems for myself, and occasionally better at solving them.

I'm still figuring things out. There are things I thought I'd have achieved by now, and things I've achieved that I never thought I could.

If you're reading this today, thank you for stopping by. Consider yourself invited. Have some cake. It's on me.

— snowy

### Hatsune Miku

**ミク、お誕生日おめでとう！**

Today is a perfectly reasonable excuse for the entire website to turn turquoise.

There's something wonderful about a voice that has allowed so many people to find their own. Thousands of producers, artists, animators and creators, each contributing something entirely theirs.

Somewhere along the way, I became one of the many people who found a little happiness in all of it.

39!

— snowy

### Programmer's Day

**Happy day 256.**

It's the 256th day of the year, one for every value that fits in a byte, so naturally somebody made it a holiday.

To everyone who fixed one bug today and found two more behind it: same.

Light up all the pixels. One of them is a bug. Let's call it a feature.

— snowy

### Genshin Impact

**Happy anniversary, traveler.**

I went in to look at the view and came out with a list of favourites far too long for one page.

Furina is at the top of it. Don't tell the others.

— snowy

### Strinova

**Happy anniversary, Strinova.**

Most people launch a game expecting to play it. Somehow, I ended up building things for the people playing it.

Behind every tournament, playtest, community event and seemingly simple Discord interaction, there's an extraordinary amount of work that nobody ever sees.

I'm glad I got to be part of some of it.

— snowy
