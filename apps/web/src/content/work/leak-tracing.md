---
title: Leak tracing
summary: "Each tester gets a personal, watermarked copy of a screenshot. If it leaks, staff can compare it with the copies the bot handed out."
status: live
order: 1
facts:
  - label: "Status"
    value: "In use"
  - label: "For"
    value: "Communities that run closed beta tests"
  - label: "Kind"
    value: "Discord bot"
  - label: "Handles"
    value: "Images only"
  - label: "A trace gives"
    value: "A side-by-side comparison when there’s a clear match"
  - label: "Stack"
    value: "TypeScript, Bun, PostgreSQL, Drizzle ORM"
stepsTitle: Follow a picture
steps:
  - name: "Upload"
    text: "A tester uploads up to ten screenshots at once. The bot keeps the originals private."
  - name: "Button"
    text: "The bot posts a button in chat under the tester’s name. The screenshots stay hidden."
  - name: "Open"
    text: "Another tester presses the button. Only they can see the copies the bot sends them."
  - name: "Mark"
    text: "Each copy carries a watermark unique to that viewer and picture. Open it again and you get the same copy."
  - name: "Trace"
    text: "Staff compare a leaked picture with a matching copy side by side. If the match is unclear, the bot names nobody."
image: ../../assets/work/leak-tracing.webp
imageAlt: "Night scene with an ice tower, marked for one tester"
demo: leak
---

## Who needed it

Communities that host beta tests and let their testers talk to each other. When testers can share what they
see and coordinate, the feedback is worth much more.

## What was going wrong

Members were stealing each other's screenshots. A stolen picture still had the first player's in-game
watermark on it, so it pointed at the wrong person. It forced us to turn attachments off for everyone.

## What I built

I built a Discord bot that gives each viewer a different copy of the same screenshot. If a picture
turns up outside the test, the bot compares it with the copies it handed out. Staff review a match
before they confirm it. The mark tells them whose copy it was. It can’t tell them who posted it.

## One hard decision

I decided the bot should sometimes leave staff without a name. Two copies can look close enough
that picking the nearest one would put the wrong tester under suspicion. In that case, the bot
reports no clear match.

## What happened next

Testers can share screenshots again. Staff can check several leaked images together and see how many point to the same viewer.
The demo on this page uses a general technique I wrote for this site, not the one the bot uses. You can mark
a picture for a recipient, edit it, and see whether the mark still identifies whose copy it was.
