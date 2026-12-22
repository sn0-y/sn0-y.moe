---
title: Honeypot
summary: "Catches hacked accounts that post scams. A trap channel gives them away, and known scam pictures are recognised even after someone changes them. I built it, it is in use, and it will soon run in Game Test Pilot and Ordinary Oddness too."
status: live
order: 3
facts:
  - label: "Status"
    value: "In use"
  - label: "Next"
    value: "Game Test Pilot and Ordinary Oddness"
  - label: "Kind"
    value: "Discord bot"
  - label: "Watches"
    value: "One trap channel, and every picture posted anywhere else"
  - label: "Compares"
    value: "Picture hashes"
  - label: "Stack"
    value: "discord.js, sharp, Tesseract, SQLite"
stepsTitle: Follow a scam
steps:
  - name: "Post"
    text: "A hacked account posts a scam picture."
  - name: "Trap"
    text: "If it lands in the trap channel, the account is caught, whatever the picture shows."
  - name: "Compare"
    text: "Anywhere else, the bot turns the picture into a hash and compares it with the hashes of known scams."
  - name: "Act"
    text: "If they are close enough, the bot acts on the account."
  - name: "Report"
    text: "It posts a similarity report to a channel, showing what matched and how closely."
image: ../../assets/work/honeypot.webp
imageAlt: "Made-up scam picture offering free coins"
demo: honeypot
---

## Who needed it

Large communities. The more members there are, the harder it is to find the one account that has been taken
over, and the more people see what it posts.

## What was going wrong

Compromised accounts got past every rule we had. They belong to real members, so there is little to tell
them apart by until they start posting.

## What I built

Two checks in one bot. The first is a trap: a channel that nobody has a reason to post in, so anything
posted there gives the account away. The second looks at every picture attached anywhere in the server and
compares its hash with known scams. A hash describes what a picture looks like, so a small change to the
picture makes only a small change to the hash.

## One hard decision

Checking every picture, and not only the trap. A trap alone is simpler, but it only catches accounts that
walk into it. Checking pictures means the bot can act on a resemblance, and a resemblance can be wrong. Every
time it acts on a match, it posts a report of how similar the two pictures were.

## What happened next

It is running, and Game Test Pilot and Ordinary Oddness are next. In the demo on
this page you can change a scam picture and see whether the bot still recognises it.
