# ADR-004: Demos in TypeScript and Preact
Status: Proposed. Accepted when its PR is merged
Date: 2026-12-22
Decision issue: #21

## Context
The approved page in `docs/site` is a prototype: hand-written HTML, CSS and JavaScript with no build
step. It proves the design. The real site has to be typed, tested and accessible, and its code will be
read, because this repo goes public at release.

In the prototype each demo rebuilds its HTML from strings, and the Frozen stills are pasted copies of
that HTML. It also fails our lint check with 37 errors.

## Options
1. Move the prototype's JavaScript over as it is - least work now / keeps those problems
2. Astro, TypeScript and Preact - one component gives the still and the demo / each demo is rebuilt
3. The same with React - same code style / several times more to download, for no gain here
4. Next.js - familiar to the owner / sends framework code to every visitor, which FR-02 forbids

## Decision
Option 2.

- **Page:** Astro with static output, strict TypeScript, and the design system's plain CSS.
- **Demos:** a Preact component for the controls and text. Rules and drawing are plain TypeScript.
- **Scaffold:** Better-T-Stack with its Astro option, as in ADR-001, minus the parts a static site doesn't use.
- **Tests:** Bun for the rules, Playwright for the page.

This replaces only the React demos in ADR-001. Astro, Better-T-Stack, static output and demos loaded on
request still stand.

## Consequences
- Astro renders each demo's still at build time from the same component, so the two can't drift.
- A still that is a drawing on a canvas, such as the race, stays a picture.
- Frozen loads no framework code. In a trial with a small sample component, the first load was one
  script of 369 bytes compressed. Preact adds about 6 KB compressed, once, when Live is turned on.
- Preact is written like React, which the owner knows.
- Every demo is rewritten, not copied. The prototype stays in `docs/site` as the reference for look and
  behaviour.
- TypeScript stays on version 6, which Better-T-Stack already sets, until `astro check` supports 7.
