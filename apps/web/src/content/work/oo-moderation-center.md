---
title: "OO Moderation Center"
summary: "I built a Discord bot for Ordinary Oddness. Moderators can review reports and keep case notes, and members can read the rules in four languages."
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
stepsTitle: "Follow a reminder"
steps:
  - name: "Choose"
    text: "A moderator picks the rule that applies to the conversation."
  - name: "Preview"
    text: "The bot shows the moderator the wording and where the reminder will go. They can still change their mind."
  - name: "Post"
    text: "One reminder appears in the channel in English. Everyone reading the conversation can see it."
  - name: "Choose a language"
    text: "A member presses a language button under the reminder."
  - name: "Read"
    text: "The bot shows the translation to that member alone. The conversation carries on below the original reminder."
image: "../../assets/work/moderation.svg"
imageAlt: "A channel reminder and a private reply on separate sheets"
demo: "moderation"
---

## Who needed it

I manage the Ordinary Oddness Discord server. I set up its channels and roles and wrote its rules.
The people who read those rules and the moderators who apply them use the same bot.

## What was going wrong

A rule can be easy to find when you first join a server and hard to find in the middle of a conversation.
A moderator needs to point to one line. A member might need that line in a different language.

## What I built

I built OO Moderation Center. Members can look up a rule by number and read it privately.
Moderators can bring the same rule into a conversation. When something needs a closer look,
staff can review a report, read the member’s case history and leave notes for the next moderator.

## One hard decision

Which part of a reminder should everyone see? Posting four versions would take up most of a phone
screen. Sending everything privately would leave the rest of the channel guessing which rule applied.
I kept one reminder in the conversation and made each translation private.

## What happened next

The bot is running in the Ordinary Oddness server. Try both sides of a reminder here. Pick a rule
as a moderator, then switch languages as a reader. The examples are made up for this page.
Only the reply underneath changes when you choose another language.
