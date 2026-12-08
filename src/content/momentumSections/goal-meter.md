---
kind: goal-meter
kicker: Live now · The Momentum Fund
title: 'Our 2026 goal: raise $25,000'
linkLabel: View the campaign
linkUrl: ''
raised: '$2,572'
goal: '$25,000'
percent: 10.2
ctaLabel: Donate
order: 6
---

The fundraising progress band.

RAISED AND PERCENT UPDATE THEMSELVES. Every hour a GitHub Action
(`.github/workflows/sync-goal-meter.yml`) reads the campaign total from
Givebutter, the campaign the Donate button points at, and rewrites Raised
and Percent here, then redeploys the site. Do not edit those two by hand; the
next sync overwrites them. If Givebutter cannot be reached, the last figures
stay in place, so the band never blanks or shows $0.

GOAL IS YOURS TO EDIT. The sync never changes it, because the goal is also
written into the heading above ("Our 2026 goal: raise $25,000"). If the goal
changes, update both Goal and the heading here; the bar recalculates on the
next sync. If Givebutter's own goal differs from this one, the sync run shows a
warning.

The figures started at the board's 2026-11-29 numbers: $1,636 raised of $25,000.

Leave the Goal meter widget ID box blank. Givebutter offers no stand-alone
goal-bar widget for this account (only donation buttons and forms), and a donation
form's id there would not draw a meter.

The Goal meter link address is blank for the same reason — it points at the
Givebutter campaign page, and guessing it would send readers somewhere wrong. The
link needs BOTH boxes filled to appear, so "View the campaign" sitting in the
text box on its own draws nothing.

The Kicker and both link boxes belong to this band and disappear with it, so a
blank widget ID leaves nothing stranded on the page.
