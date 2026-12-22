---
title: Map Assistant
summary: "A map planner for Strinova players. I am its second-highest contributor. This small version is drawn for this site."
status: live
order: 6
facts:
  - label: "Status"
    value: "Live"
  - label: "For"
    value: "Competitive Strinova players"
  - label: "Kind"
    value: "Web app"
  - label: "My part"
    value: "The core drawing feature"
  - label: "My commits"
    value: "143 of 393, on 22 December 2026"
  - label: "Stack"
    value: "TypeScript, React, Pikaso, Vite"
stepsTitle: Make a plan
steps:
  - name: "Map"
    text: "Choose a map. It sits at the bottom, as a picture on a canvas."
  - name: "Draw"
    text: "Draw lines over it to show where everyone goes."
  - name: "Place"
    text: "Drag characters onto the map. Each one is another picture, laid over the first."
links:
  - label: Open the real tool
    url: https://strinova.fsltech.cn/
  - label: Repository
    url: https://github.com/fsltech-team/Strinova-Map-Assistant
image: ../../assets/work/map-assistant.webp
imageDark: ../../assets/work/map-assistant-dark.webp
imageAlt: "Made-up game map with six rooms. A dotted route runs from Start through Yard and Bridge to a flag in Tower, with a smoke on Bridge and a warning at Dock."
demo: map
---

## Who needed it

Competitive Strinova players, who want to plan a game with their own team before they play it.

## What was going wrong

We didn't really have a planner. So a few of us from the community got together to make one, as a web app
that a team can plan on. It was the first time I had worked on a project with other people.

## What I built

The core drawing feature, and the way pictures are laid over each other on the canvas. That is what turns a
picture of a map into something you can plan on. The others built the rest with me, and I am the project's
second-highest contributor.

## One hard decision

Giving up on my own canvas. I started by writing the drawing code by hand, and I wasn't good enough yet to
finish it that way. So I went looking for a library that could do it. In the project's first week I replaced
my code with one called Pikaso, and built the drawing tools and the picture layers on top of it.

## What happened next

The planner is online, and anyone can use it. The code is public too, under my old name, Mieko Hikari. I
started on it in September 2024, before AI took over coding, so everything was manual. Every line of it was
written by hand. The small version on this page is drawn for this site.
