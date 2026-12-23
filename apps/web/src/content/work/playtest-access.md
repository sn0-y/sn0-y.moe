---
title: Playtest access
summary: "The bot checks who can join a playtest. Depending on the event, it grants a Discord role, hands out a test account or delivers a personal key."
status: live
order: 2
facts:
  - label: "Status"
    value: "In use, adjusted for each event"
  - label: "For"
    value: "Strinova and Fate Trigger"
  - label: "Kind"
    value: "Discord bot"
  - label: "Versions"
    value: "Three"
  - label: "Gives out"
    value: "Roles, test accounts or keys"
  - label: "Stack"
    value: "TypeScript, discord.js, Spraxium"
stepsTitle: Choose a version
stepsOrdered: false
steps:
  - name: "Member list"
    text: "For Strinova. The bot checks whether you are on the list of testers. If you are, you get the role that opens the playtest channels."
  - name: "First come, first served"
    text: "For Fate Trigger. There is a pool of test accounts. Each person who asks gets the next one, until none are left."
  - name: "Matched in advance"
    text: "Every key is matched to a Discord user before the event starts. You can collect yours and nobody else's."
image: ../../assets/work/playtest-access.webp
imageDark: ../../assets/work/playtest-access-dark.webp
imageAlt: "The bot's reply to a made-up tester, Amna, with a key to use for this test only. Below it, the staff log says that Amna claimed a key and one key is left."
demo: access
---

## Who needed it

Strinova came first. It ran beta tests for new and upcoming features and characters, and the testers needed
a place to talk about them. Fate Trigger needed it more recently, to hand test accounts to players around
the world.

## What was going wrong

Playtest channels hold confidential information, so only the right members can be let in. Each of them needs
a role of their own, and some need an account or a key as well. That is a lot of small steps to get right,
and a mistake lets in someone who shouldn't be there.

## What I built

A bot that answers two questions: are you allowed in, and what do you get? The three versions answer them
differently. One checks a list and gives a role. One hands out whatever is next in the pool. One already
knows what belongs to whom, and only has to deliver it.

## One hard decision

Not pretending that one bot fits every event. The versions look alike from the outside, but the rule about
who gets what is different each time, and that rule is the part that has to be right. So I still adjust the
bot to what each recruitment event really needs.

## What happened next

The need came back, in a new shape each time. The bot isn't as flexible as I want yet, so it still needs work
before each event. The demo on this page shows staff choosing testers, and each
tester collecting a key.
