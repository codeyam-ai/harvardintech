---
title: "Open giving on /donate and add Donate CTAs"
mode: ui
createdAt: "2026-11-30T17:19:32Z"
step: 11
source: prototype
---

# Open giving on /donate and add Donate CTAs through the page

## What was prototyped

1. **Giving opened on the real Givebutter link.** `donateUrl` set to
   `https://givebutter.com/the-network-that-gives-back-to-the-network-dxidie/donate?amount=100&frequency=once`
   in both `src/content/pageCopy/donate.md` (CMS source) and
   `src/data/donatePage.json` (fallback). `isGivingOpen` is now true, so every
   giving CTA renders as a button to that URL and the "opens soon" notes are gone.
   NOTE: `src/pages/index.astro` also reads `loadDonateUrl()` — the homepage
   giving band (currently Draft) will switch to buttons too if un-drafted.

2. **One label: "Donate".** Owner decision: "Donate" everywhere, not "Donate
   Now" and not a mix (matches the header button; same action, same label).
   Changed `heroCtaLabel` + `ctaLabel` in `pageCopy/donate.md` and
   `donatePage.json`, and `ctaLabel` in `momentumSections/why.md` and
   `priorities.md`.

3. **Primary/secondary pill per section.**
   - `GiveButton.astro`: new `variant: 'outline'` → the site's `.btn-out` pill.
   - `src/lib/giving.ts`: new `giveVariant(ctaStyle)` — `secondary` → `outline`,
     anything else (blank, `primary`, typo) → `crimson` (solid). Needs unit tests.
   - `src/content/config.ts` + `src/lib/momentumSections.ts`: new optional
     `ctaStyle` string on `momentumSections`.
   - `GiftPillars.astro`: accepts `ctaStyle`, passes `giveVariant(ctaStyle)`.

4. **New CTA slots.**
   - `MomentumAccomplishments.astro`: optional `ctaLabel`/`ctaStyle`/`donateUrl`/
     `email`/`campaignName`; button under the strip, only while giving is open
     (`showGiveCta(..., true)`), `.acc-cta` margin-top 36px.
   - `GoalMeter.astro`: same props; button under the static bar (in
     `.gm-static`) and under the widget variant (`.wrap.gm-cta`), open-only,
     `.gm-cta` margin-top 32px.
   - `MomentumFundPage.astro`: passes `ctaLabel`/`ctaStyle`/`donateUrl`/`email`/
     `campaignName` to GoalMeter and MomentumAccomplishments, and `ctaStyle` to
     GiftPillars.

5. **Content wiring (resulting order on /donate):**
   | Band | Button |
   |---|---|
   | Hero | Donate solid + Learn More outline |
   | Support HIT (`why.md`) | Donate solid |
   | Priorities (`priorities.md`) | Donate **outline** (`ctaStyle: secondary`) |
   | Accomplishments (`accomplishments.md`) | Donate **outline** (new) |
   | Goal meter (`goal-meter.md`) | Donate solid (new) |
   | What your gift powers (`pillars.md`) | Donate solid (new) |
   | Closing ask | Donate solid + Other ways to help outline |

## Scenarios

- Registered `momentum-fund-donate-buttons-through-the-page` (application,
  `/donate`, Desktop, **no seed** — renders source content). Register warned it
  has no seed; Build should give it an explicit seed (pageCopy with the
  Givebutter URL + section ctaLabel/ctaStyle) for deterministic captures.
- Existing `momentum-fund-a-giving-platform-is-chosen` embeds a pageCopy seed
  that still says "Donate Now" and a placeholder Givebutter URL — update its
  seed/description to the "Donate" label.
- Component scenarios to add/refresh: GiveButton outline variant, GoalMeter
  with CTA, MomentumAccomplishments with CTA; HeroActions/CloseActions/
  NarrativeCta "Giving Open" scenarios likely still say "Donate Now".

## Verified

- `astro build` output for `/donate`: header + 7 in-page giving links, all to
  the Givebutter URL, all labelled "Donate"; classes solid/solid/out/out/solid/
  solid/solid in page order. The build's only error was the
  `internal-paths-and-passphrase` build-done hook (no `ADMIN_PASSPHRASE` locally).

## Open items / follow-ups

- Goal meter kicker still reads "Launching soon" — wrong once giving is open;
  asked owner whether to change (e.g. "The Momentum Fund").
- CMS admin field for `ctaStyle` (select: primary/secondary) if the admin
  config is not schema-derived.
- Givebutter embeds (owner getting account login): hero donation form
  (`heroDonateWidgetId`, account id already set in siteIntegrations) and live
  goal bar (`widgetId` on goal-meter section); optionally the Givebutter
  button/modal checkout. Separate follow-up once widget IDs exist.
- Owner wants this live fast once confirmed; deploy = push to `main`. Local
  `main` also carries an unpushed `chore: refresh codeyam tooling` commit.
- Preflight flagged overlap with the in-flight plan
  `ns--recompose-the-momentum-network-to-the-reference-design` on
  `MomentumFundPage.astro`, `pageCopy/donate.md`, `donatePage.json`.