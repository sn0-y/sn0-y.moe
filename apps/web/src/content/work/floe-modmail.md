---
title: Floe Modmail
summary: "A support desk for Discord communities, in development. Members write to one bot, staff answer in a ticket inside Discord, and a dashboard keeps every conversation."
status: in-development
order: 4
facts:
  - label: "Status"
    value: "In development"
  - label: "For"
    value: "Communities of any size"
  - label: "Kind"
    value: "Discord bot, API and dashboard"
  - label: "Works now"
    value: "Tickets in Discord, with a dashboard for reading and settings"
  - label: "Built for"
    value: "Millions of members"
  - label: "Stack"
    value: "TypeScript, Bun, Spraxium, Next.js, Elysia, PostgreSQL, Redis"
stepsTitle: Follow a message
steps:
  - name: "Write"
    text: "A member sends the bot a message. They don't need to know who is on duty."
  - name: "Look up"
    text: "The API finds what belongs to that member. Lookups are built to stay quick as a community grows."
  - name: "Answer"
    text: "Staff reply in a private ticket inside Discord, and the bot delivers the reply to the member."
  - name: "Read back"
    text: "The whole conversation is on the dashboard, notes between staff included."
image: ../../assets/floe/threads.webp
imageAlt: "Design of Floe's dashboard with made-up members: a list of five open conversations, each with its category, tags, priority and who has claimed it"
demo: floe
---

## Who needed it

Any community whose members need to reach its staff in private, from a small server to one with millions of
members. I moderate communities myself, so I know the need from the staff's side.

## What was going wrong

I couldn't find a public modmail bot I wanted to keep. Some are missing things that a busy team needs: a
dashboard, snippets for common answers, a queue, or storage for attachments. Others have them, but put most
of the essentials behind a paywall.

## What I built

A support desk in three parts: a bot, a dashboard and an API. The bot carries messages between members and
staff. The dashboard is where staff look up conversations and change the settings. Not everything on my own
list is there yet. Snippets, which the demo shows, aren't built.

## One hard decision

Building for a community of millions from the start, while keeping it open to small ones. It would be quicker
to build for small servers first and worry about size later. But I need it for a community that expects a
large intake, so it has to be just as ready for that, with efficient lookups and a lot of safeguards.

## What happened next

It is still in development, and it is what I work on most. The free plan is meant to be generous, and the paid
one is for servers as they scale. Once a community has Floe, it should never need another modmail bot. In the demo on this page you can be the member and the staff
at the same time, and see what each side sees.
