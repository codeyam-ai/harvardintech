---
title: "launch -- Finalize /sponsor copy with Nicole and Ben"
mode: ui
createdAt: "2026-12-02T00:00:00Z"
prefix: "launch"
source: manual
---

## Summary

This plan is what remains of `launch--prepare-giving-and-sponsor-page-copy-for-relaunch` (completed 2026-12-02 as **draft only**). A draft of the /sponsor copy is already applied: headline, intro, empty-wall message, inquiry body and meta description. The full inventory is in `docs/copy/fundraising-copy-sheet.md`, with Current / Draft / Final columns. **The owner said the copy is not done.** Nicole and Ben still need to review it. This plan takes their final wording and their answers to the sheet's 8 open decisions, then applies them. /sponsor stays hidden throughout. Relisting it is `launch--relaunch-sponsor-page-on-11-30`.

**Blocked on (Nicole/Ben):** the sheet's "Final" column, and answers to "Decisions needed from Nicole/Ben" (ship or not, partnership levels, how visitors find the page, inquiry route, HAA wording, Do Good Points Foundation, the empty-wall link, the numbers).

## Key Decisions

- Same rules as the parent plan. Edit `src/content/sponsorPage/sponsor.md` and its twin `src/data/sponsorPage.json` together (`pageCopyDrift.test.ts`). Structural fields are read-only. A blank Final cell means "keep the draft".
- Keep the chapter count in the intro ("four city chapters and a global community online") unless `presenceConsistency.test.ts` is changed on purpose.
- /donate is out of scope. It shipped on 2026-11-30.

## Implementation

1. Get the filled-in sheet back from Nicole and Ben. Then map each Final cell to its source field.
2. Apply the Final copy to `sponsor.md` + `sponsorPage.json`, `src/content/sponsorLevels/*.md` (if the levels return, per decision 2), and the meta description in `src/pages/sponsor.astro`.
3. Decision 7: if the levels stay hidden, remove the "See partnership levels" link from the empty partner wall (`src/components/sponsor/`). This is a code change and needs a test.
4. Feed decisions 1, 3 and 4 into `launch--relaunch-sponsor-page-on-11-30`.
5. Run the unit suite. Recapture `sponsor-route-*`, `sponsorpage-*`, `sponsorlevels-*`, `sponsorwall-*` and `sponsorinquiry-*` at desktop and phone width.

## Scenarios to Demonstrate

- /sponsor with no partners, showing the final copy, at desktop and phone width
- The empty partner wall without the dead "See partnership levels" link (if the levels stay hidden)
