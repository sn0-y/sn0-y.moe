---
title: "OO Moderation Center"
summary: "I built the Discord moderation bot for Ordinary Oddness. It takes a report from the first flagged message through evidence, staff review and a private explanation for the member."
status: "live"
order: 7
facts:
  - label: "Status"
    value: "In use"
  - label: "For"
    value: "Ordinary Oddness"
  - label: "Kind"
    value: "Discord bot"
  - label: "Languages"
    value: "English, Japanese, Korean and Traditional Chinese"
  - label: "Stack"
    value: "TypeScript, discord.js, Drizzle ORM"
stepsTitle: "Follow a report"
steps:
  - name: "Report"
    text: "A member reports a drawing posted without credit. The report goes to the staff queue."
  - name: "Claim"
    text: "A moderator takes the report and opens the member’s history."
  - name: "Check"
    text: "The moderator checks the message against the rule, adds a reason and previews a strike."
  - name: "Review"
    text: "In this example the strike brings the case to senior staff. They can approve a ban or choose a temporary timeout."
  - name: "Notify"
    text: "The member gets a private explanation. Staff can see the decision and whether the notice arrived."
image: "../../assets/work/moderation.svg"
imageAlt: "A reported mountain drawing and case #42 with a private timeout notice"
demo: "moderation"
---

## Who needed it

I manage the Ordinary Oddness Discord server. A member can flag a message in a few clicks.
The moderator who picks it up needs the original message, the relevant rule and the history
behind it. A second moderator may have to review that decision later.

## What was going wrong

A message can disappear before another moderator sees it. A timeout tells the next person on
shift what happened to the account, but it doesn’t explain why. And a member who has direct
messages turned off can miss the explanation altogether.

## What I built

I built a Discord bot that connects the report queue, evidence and moderation history. Staff
can start from a message or a member, check earlier cases and preview an action. The case
file keeps the reason, supporting material and later corrections together. Members have their
own view of their standing, notices and cases.

## One hard decision

What should happen when another strike could mean a ban? I built a review step into that path.
Senior staff can read the earlier cases alongside the new one and choose between a ban and a
timeout. The record shows which decision they made.

## What happened next

The bot is running in Ordinary Oddness. Try the report above from both sides. Issue a strike,
open the member’s profile, then revoke the case and see what changes. The examples use a
fictional drawing club.
