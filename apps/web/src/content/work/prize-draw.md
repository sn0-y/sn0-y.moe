---
title: Prize draw
summary: "Each daily check-in earns one ticket for the shortlist. Once the finalists are chosen, everyone in each race has an equal chance, and the result is set before the carts move."
status: live
order: 5
facts:
  - label: "Status"
    value: "Finished, used for one event"
  - label: "For"
    value: "Game Test Pilot"
  - label: "Partners"
    value: "aimdle.gg, the official Valorant Discord server, Valorant LFG"
  - label: "Kind"
    value: "Web app"
  - label: "Takes in"
    value: "A CSV file: user ID, username, days"
  - label: "Shortlist"
    value: "40 people"
  - label: "Races"
    value: "Five, with eight people in each"
  - label: "Winners"
    value: "20, the first four in each race"
  - label: "Stack"
    value: "TypeScript, React, Elysia, SQLite"
stepsTitle: Follow a ticket
steps:
  - name: "Check in"
    text: "A member posts a screenshot of their score for the day."
  - name: "Count"
    text: "Our utility bot exports the messages to a zip file, small enough for an AI agent to read. The agent tallies each person's days."
  - name: "Shortlist"
    text: "The site takes the list and draws 40 people from it. More days means a better chance."
  - name: "Group"
    text: "The 40 are shuffled into five groups of eight."
  - name: "Roll"
    text: "When the start button is pressed, random numbers settle that race's finishing order."
  - name: "Race"
    text: "Eight minecarts play out that result, and the first four win."
links:
  - label: Repository
    url: https://github.com/sn0-y/aimdle-gtp-giveaway-app
image: ../../assets/work/prize-draw.webp
imageDark: ../../assets/work/prize-draw-dark.webp
imageAlt: "Six carts racing on ice to a finish line"
demo: race
---

## Who needed it

Game Test Pilot, for an event with the official Valorant Discord server and the Valorant LFG server. Everyone
played on aimdle.gg and competed for 2,000 USD. This draw was the bonus beside it, for daily check-ins.

## What was going wrong

The check-ins were screenshots in a chat. Somebody had to work out who had posted, and on how many days.
The draw also had to favour people who kept coming back.

## What I built

The path from chat to winner. Each day checked in is one ticket for the shortlist. After that everyone in a
race has the same chance. If a winner turns out not to be eligible, the place goes to the next one in that
race.

## One hard decision

Settling the result before anything moves. A race is more fun to watch than a name on a screen, but it must
not decide who wins. So the random numbers come first and the race only shows them. A cart can be a front
runner or a closer, but that only changes how it gets to its place, never which place it gets.

## What happened next

It went well. Overall engagement rose by 50%, and most members were happy with it. For me it was a fun side
project, and I borrowed the running styles from horse racing games to keep people watching. The code is open
source. The demo on this page is a small version: enter some names and start it.
