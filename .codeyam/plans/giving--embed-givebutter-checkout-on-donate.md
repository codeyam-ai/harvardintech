---
title: "giving -- Embed Givebutter checkout on /donate"
mode: ui
createdAt: "2026-11-30T18:00:00Z"
prefix: "giving"
source: manual
---

> **SUPERSEDED 2026-11-30, do not build.** What shipped instead (commits a8d1ba40, 97887124 and 8fdbc8f2, plus the round-3 polish): the in-hero form was tried and **reverted at the owner's request** ("ruined the hero"). Every Donate link now opens a dismissable Givebutter pop-up, and the form also sits inline beside "Support Harvard Alumni in Tech" (`why.md` `donateForm: true`). Both open on $100 one-time; the form id `j2Ox12` is a site setting. Everything below is the original, now-outdated plan. Retire this file at the next finalize.

## Summary

Keep visitors on our site when they give. Today every Donate button links out to
the Givebutter campaign page. Replace that with Givebutter's own embedded
checkout: an always-open donation form in the /donate hero, plus Donate
buttons elsewhere that bring the visitor to that form or a Givebutter pop-up
checkout. Every link still goes to the Givebutter page if Givebutter's script
fails to load.

**Donation form widget id: `j2Ox12`** (created by the owner 2026-11-30, campaign
"Help Power What Comes Next", goal bar off). Its preview defaults to $100
*monthly* because the campaign's default frequency is monthly, so the embed
must pass `frequency="once"`. Account id is already set in `siteIntegrations`.

## Key Decisions (agreed with owner 2026-11-30)

- **SAME DEFAULTS AS THE CURRENT LINK — owner requirement.** The embedded form
  and pop-up must open on exactly what the link does today:
  **$100 preselected, one-time** (the link is
  `https://givebutter.com/the-network-that-gives-back-to-the-network-dxidie/donate?amount=100&frequency=once`).
  Givebutter documents `amount` and `frequency` as widget HTML attributes
  (help article 4868782, "How to leverage URL and HTML parameters"): emit
  `<givebutter-widget id="…" amount="100" frequency="once">`. The HTML attribute
  wins over a URL param, but only selects options the campaign already offers.
  The owner was asked to confirm One-time is enabled and is the default in the
  campaign's Tools → Donation settings. Campaign: "Help Power What Comes Next".
  Verify in a real browser that the form opens on $100 / one-time, not
  Givebutter's own default.
- **/donate hero:** the Givebutter form is open in the hero, no click needed.
  Desktop: headline on the left, form card on the right (`HeroDonateForm`, built;
  the photo moves to a band below). Mobile: headline, a 1–2 sentence pitch,
  then the form, with the amount buttons visible within about one scroll. Remove the hero's own Donate
  button while the form is present (it would be redundant).
- **Other Donate buttons on /donate:** scroll to the hero form (or open the
  pop-up) — one checkout, never two different forms.
- **Header Donate + other pages:** open the Givebutter pop-up checkout (or go to
  /donate). Confirm in Givebutter's docs how its button/pop-up widget is
  attached before building.
- **Fallback:** every button keeps its `href` to the Givebutter page, so a
  blocked/slow script still converts.
- Live goal bar: set `widgetId` on `momentumSections/goal-meter.md` once that
  widget exists (it then replaces the typed-in figures).
- Givebutter form styling (in their dashboard): crimson brand colour, trim
  optional fields (phone, address) to keep the form short.

## Implementation

1. Owner creates the form widget (and optionally the goal bar widget) with the defaults above; sends IDs.
2. Set `heroDonateWidgetId` in `pageCopy/donate.md` + `donatePage.json` fallback.
3. Hide `HeroActions`' Donate when the form renders; mid-page Donate buttons → `#donate-form` anchor (or pop-up).
4. Header/other pages → pop-up (per Givebutter docs), keeping the href fallback.
5. Mobile layout pass on the hero stack.

## Verification

- In a browser (desktop + phone width): form loads, opens on **$100 / one-time**, page doesn't jump while loading.
- With Givebutter's script blocked: every Donate button still reaches the Givebutter page.
- Capture /donate hero at Desktop and Mobile; compare visits-to-gifts in Givebutter analytics before/after.
