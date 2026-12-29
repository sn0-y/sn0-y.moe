# ADR-005: Work out event dates without a server
Status: Accepted
Date: 2026-12-30
Decision issue: #140

## Context
FR-21 starts nine UAE holidays by date in Asia/Dubai. Five follow the Hijri calendar, and the UAE confirms
them by sighting the moon, so a calculated date can be a day off. The site has no server (ADR-001), loads
nothing from third parties (NFR-04) and has 10 KB of script to spend in Frozen (NFR-01).

## Options
1. A table of confirmed UAE dates, with the browser's own `islamic-umalqura` calendar for every holiday without an entry - about 1 KB, no dependency / someone has to update the table
2. A Hijri calendar package with the same table - the same result in every browser / more script, and the table is still needed
3. A holiday API - updates itself / breaks NFR-04 and can fail or arrive late

## Decision
Option 1.

## Consequences
- Once a year, and when the UAE announces a date that differs, someone updates the table and deploys.
- An entry replaces the calculated date of that one holiday in that year. Holidays without an entry stay calculated and can be a day off.
- The date check runs in the head, before anything is drawn, so an event never flashes the everyday colours.
- If a browser we support turns out not to have `islamic-umalqura`, use option 2 for the fallback.
- Tests set the clock.
