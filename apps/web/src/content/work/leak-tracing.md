---
title: Leak tracing
summary: "Each image carries a unique watermark tied to its recipient. If it leaks, the original recipient can be identified."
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
    value: "The picture, whose copy it was, and when they opened it"
  - label: "Stack"
    value: "TypeScript, discord.js, Sapphire, PostgreSQL, S3, sharp, bwip-js"
stepsTitle: Follow a picture
steps:
  - name: "Upload"
    text: "A tester posts a screenshot. The bot takes it, keeps it in S3 storage and tracks it in a database under a media ID."
  - name: "Button"
    text: "The chat gets a message with a button, tied to that media ID. The picture itself isn't shown."
  - name: "Open"
    text: "Another tester presses the button, and the bot queues a watermark job for them."
  - name: "Mark"
    text: "The job marks their copy with a viewer ID, made for that one person and that one picture."
  - name: "Trace"
    text: "If the copy turns up outside, the ID traces it to the picture, its recipient and the time."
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

A bot that stands between the person who posts a picture and the people who look at it. Nobody sees a
picture until they ask for it, and asking is what creates their marked copy. Two people who open the same
screenshot get two different copies, so a leaked copy can be traced back to its recipient.

## One hard decision

Leaving video out. Marking a video for every viewer is expensive. The cheaper way is to send people to a
website to watch it, but members are wary of being sent to a website from a chat. Neither was good enough,
so the bot does one thing, and does it for pictures only.

## What happened next

Testers can share screenshots again, through the bot, and a leaked copy can be traced back to its recipient. Video is still unsolved.
The demo on this page uses a general technique I wrote for this site, not the one the bot uses. You can mark
a picture for a recipient, edit it, and see whether the mark still identifies whose copy it was.
