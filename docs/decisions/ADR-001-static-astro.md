# ADR-001: Static Astro site, demos loaded on request
Status: Accepted
Date: 2026-12-22

## Context
The page must be light at first and become interactive when the visitor chooses. The owner scaffolds
web projects with Better-T-Stack.

## Options
1. Astro, static - plain HTML by default and React only for demos / new to the owner
2. Next.js - familiar to the owner / sends React to every visitor, even with the switch off

## Decision
Astro through Better-T-Stack, with static output and no backend. Demos are React components loaded by
dynamic import.

## Consequences
- Update, 22 December 2026: the approved demos are plain JavaScript modules, so React isn't needed.
  The decision stands: static output, demos loaded by dynamic import.
- The default page needs no framework JavaScript, and hosting is a folder of files.
- The scaffold defaults to server output and must be changed (see docs/design.md).
- Anything that needs a server, such as a contact form, needs a new decision.
