---
title: "launch -- Apply fundraising page doc feedback to /donate"
mode: ui
createdAt: "2026-11-29T22:43:10Z"
prefix: "launch"
source: manual
---

## Summary

Apply the board's feedback from the **"HIT Fundraising Page"** Google Doc (https://docs.google.com/document/d/1crFHo6KpucFarfLQUK7_Yl7m9iXa65RFILvcZijp_js, read 2026-11-29, with all open comment threads and the accepted inline suggestions) to /donate. The doc is a full rewrite of the page. It changes the opening, rewrites almost every band's copy, introduces the real campaign numbers ($25,000 first goal, $1,636 raised, 6.5%), puts "Donate Now" buttons after the key sections, adds a fiscal-sponsorship note at the bottom, and asks for photo changes: the group-photo opening, no photo featuring Peter, and photos on the "What your gift powers" cards. A visitor should land on a photo hero that reads "Help Us Build the Next Chapter" and scroll through the doc's sections in the doc's order.

Reference screenshots the doc embeds (copied into this plan's assets):

- ![Current hero the doc strikes out](assets/launch--apply-fundraising-page-doc-feedback-to-donate/doc-current-hero.png)
- ![Group-photo hero the doc asks for ("Let's go further together" design)](assets/launch--apply-fundraising-page-doc-feedback-to-donate/doc-wanted-photo-hero.png)
- ![Stats strip the doc places under Our Mission](assets/launch--apply-fundraising-page-doc-feedback-to-donate/doc-stats-strip.png)
- ![Gift pillar cards with photos, the doc's reference for "What your gift powers"](assets/launch--apply-fundraising-page-doc-feedback-to-donate/doc-pillars-with-photos.jpg)
- ![/donate as it rendered when this plan was written](assets/launch--apply-fundraising-page-doc-feedback-to-donate/donate-before-full.png)

## Key Decisions

- **The group-photo hero replaces the network band, and the band leaves the page for now.** The doc strikes every line of the band's copy ("The Momentum Fund", "Invest in our community.", the launches-soon line, "Other ways to help →") and gives it no new spot. With no donors it is an empty grid. Nicole and Ben both chose "the group photo with Let's Go Further Together" with Ben's new copy. `MomentumNetwork.astro` and `momentumSections/donors.md` stay in the tree so the band can return once donors exist; this page just stops rendering it. This was a recommendation made in the planning session; the user can redirect it at review (the alternative was moving it below the goal meter under new copy).
- **Restore `MomentumHero` from git rather than redesign a hero.** It was deleted in `e4233246` ("One visual language across every page"); the last good copy is `git show e4233246^:src/components/donate/MomentumHero.astro`. It already does photo + headline + subhead + button + `?name=` personalisation + optional video backdrop, and `heroImage` / `heroSubhead` are still in `pageCopy/donate.md`, unused. Bring it back and restyle to the current visual language (tokens from `src/styles/tokens.css`), so it matches the bands below it rather than the old Canva look.
- **This plan applies the doc as the copy source for /donate.** It does the /donate half of `launch--prepare-giving-and-sponsor-page-copy-for-relaunch` (the doc *is* the owner's WIP copy doc), plus the structural changes that plan deliberately left out. /sponsor copy and the relisting in `launch--relaunch-donate-page-on-11-30` are untouched: /donate stays unlisted.
- **Every "Donate Now" uses `GiveButton`, so nothing links anywhere until `donateUrl` is set.** With `donateUrl` blank, `GiveButton` renders the "giving soon" note instead of a link. That stays correct. Setting the Givebutter link later switches every button at once.
- **One campaign figure everywhere: $25,000.** The doc moves the first goal from $10,000 to $25,000 (the 2027 goal of $100,000 is struck, and Nadia's thread resolved to "EOY 2027"). Every place that still says $10,000 is updated in the same pass so the site's numbers agree (`GIVING_SOON_MESSAGE` in `src/lib/giving.ts`, `donorsEmptyMessage`, `src/data/givePage.json` `goal`, the goal meter, and the priorities entry).
- **Card photos ship with placeholders.** No Drive links were shared, so each gift pillar gets a photo slot filled with real event photos already under `public/images/events/`. Each placeholder is marked in the entry's notes so Nadia can swap images in the CMS later without a code change.
- **Copy is taken verbatim from the doc, including accepted suggestions.** Suggestions applied: "Looking forward," (drops "to the next 15 years"), "With your support", "the 400,000+ alumni", "Our 2027 Milestones and Goals", "Sustaining organizational momentum", "Launching Leadership for Good Initiative". Struck-through text is removed. Every scalar is written to both `src/content/pageCopy/donate.md` and `src/data/donatePage.json` (`pageCopyDrift.test.ts`).

## Implementation

### 1. Opening: photo hero with the doc's copy

**File**: `src/components/MomentumFundPage.astro`
**New file**: `src/components/donate/MomentumHero.astro` (restored from `e4233246^`)
**File**: `src/content/pageCopy/donate.md` and `src/data/donatePage.json`
**File**: `src/content/config.ts` (pageCopy schema) and `src/data/collections.json` (CMS fields)

- Render `MomentumHero` as the fixed opening frame in place of `MomentumNetwork`; keep filtering `donors` out of the flow so the band renders nowhere. Update the long comment block that explains why the network band is the hero.
- Copy: no kicker; headline **"Help Us Build the Next Chapter"** (`heroHeadlineGeneric`; `heroHeadlineNamed` becomes "{name}, help us build the next chapter"). Subhead: "Support Harvard Alumni in Tech's (HIT) first fundraising campaign to build and steward the future of technology through furthering innovation, developing ethical leaders, connecting alumni, and supporting local communities. All donations are 501(c)3 tax-deductible (details)." "(details)" links to `#fiscal-sponsorship` (change 6).
- Big **"Donate Now →"** button (`GiveButton`), then a smaller **"Learn More"** text link to `#mission` (add the id to the mission band).
- Image: `/images/bg/hero-bg.jpg`, the group photo in the doc's reference screenshot. Verify it is that frame.
- New pageCopy fields as needed: `heroCtaLabel` and `heroLearnMoreLabel`. Make `heroSubhead` support the one inline link (e.g. a `{details}` token the component turns into the anchor) rather than raw HTML in copy.
- **Open item:** Ben asked for a Givebutter donate widget at the top "like https://apexforyouth.org/donate/"; Nadia asked which widget and where it should go. Do NOT build it now. Leave a note in `donors.md`/hero notes; it becomes a follow-up once Ben answers and the Givebutter campaign exists.

### 2. Mission, stats strip, and the rewritten "Support" narrative

**File**: `src/content/momentumSections/mission.md`
**New file**: `src/content/momentumSections/stats.md`
**File**: `src/content/momentumSections/why.md`
**File**: `src/components/donate/MomentumNarrative.astro`

- Mission: kicker "Our mission", heading "Building a global alumni community to inspire and steward the future of tech." Body: "Founded in 2013 as Harvard University's official alumni organization for technology, Harvard Alumni in Tech's mission is to build a global alumni community to inspire and steward the future of technology. We do so by:" followed by the three bullets (Develop thought leaders and ethical stewards… / Build a network of alumni who give back… / Produce high-quality events, resources, and connections). Flag to the owner that "We do so by: Develop…" mixes verb forms ("Developing…" would read correctly). Keep it verbatim unless they agree.
- Add a `stats` section (order right after mission) and set `stats` in pageCopy to the doc's strip: **6+** Active communities, **150+** Events hosted, **10,000+** Event attendees, **2013** Founded (matches the homepage `stats` collection).
- `why.md` becomes: kicker "The Momentum Fund", heading "Support Harvard Alumni in Tech", the three paragraphs from the doc with the suggestions applied, and no pull-quote (the old body and its blockquote are struck). Use the default layout, not `columns`, unless three paragraphs read better in columns in the preview.
- Give `narrative` bands an optional CTA: render `GiveButton` under the body when the section's `ctaLabel` is set (the field already exists on `momentumSections`; today only `pillars` reads it). Set `ctaLabel: Donate Now` here. Update the field hint in `collections.json`.

### 3. Milestones, accomplishments, goal meter, testimonials

**File**: `src/content/momentumSections/priorities.md`
**File**: `src/content/momentumSections/accomplishments.md`
**File**: `src/content/momentumSections/goal-meter.md`
**File**: `src/content/momentumSections/testimonials.md`
**File**: `src/content/pillars/launch-the-2026-fundraising-campaign.md` (delete)
**New file**: `src/content/pillars/sustaining-organizational-momentum.md`
**New file**: `src/content/pillars/laying-the-foundation.md`
**New file**: `src/content/pillars/launching-leadership-for-good.md`
**File**: `src/content/accomplishments/events-hosted-and-co-hosted.md`
**File**: `src/content/accomplishments/linkedin-followers.md`
**File**: `src/content/testimonials/jessica-li.md`
**File**: `src/content/testimonials/mohammed-ally.md`

- Priorities: kicker "What's next", heading "Our 2027 Milestones and Goals", `ctaLabel: Donate Now`. Three `group: priorities` entries with `amount`: "$25,000 goal"; "$75,000 goal (+$50,000)"; "$150,000+ goal (+$75,000)", with titles and descriptions verbatim from the doc. Delete the single "Launch our fundraising campaign and raise $10,000" entry. Nadia's open comment ("Milestones? Milestones & Priorities? Milestones and Goals?") is settled by her own accepted suggestion, "Milestones and Goals".
- Accomplishments: kicker "What we've accomplished so far", heading **"Let's Go Further Together"**. The events card label becomes "Events hosted since 2013" and its description "…from founder dinners to panels with alumni technologists and operators." LinkedIn description: "…the widest reach this community has had to date." WhatsApp and newsletter are unchanged.
- Goal meter: kicker "Launching soon", heading "Our 2026 goal: raise $25,000", raised `$1,636`, goal `$25,000`, percent `6.5`. Update the entry's notes with the new as-of date. **Confirm with the owner that $1,636 is real before shipping**, per that file's own "keep them true" rule.
- Testimonials: kicker "Moving us forward", body "Behind every event, chapter, and member of our network, is a shared experience that helped someone move forward. These are a few of them, in the words of the people they happened to:". Jessica's affiliation becomes "Harvard College Alumni · Class of 2019". Mohammed's quote: "follow-ups that turn".
- **Open item:** Nicole says Ben and Nadia should each add a quote. Nobody has written them yet, so add nothing. List it for the owner.

### 4. "What your gift powers": copy plus a photo slot on each card

**File**: `src/content/momentumSections/pillars.md`
**File**: `src/content/pillars/create-meaningful-connections.md`
**File**: `src/content/pillars/expand-access-to-knowledge.md`
**File**: `src/content/pillars/strengthen-the-network.md`
**File**: `src/content/config.ts` (pillars schema), `src/data/collections.json` (pillars CMS fields)
**File**: `src/components/donate/GiftPillarCard.astro`, `src/components/donate/GiftPillars.astro`

- Heading: "Three ways your support moves the Harvard Alumni in Tech community forward." Card 1 title "Create conversations that matter", new description from the doc, link "Check out our past events." → `/events`. Card 2 description: "Power industry leading content, mentorship, and conversations that support mission-driven founders, innovators, and technologists." Card 3 is unchanged.
- Add optional `photos` (list of image paths, up to 3) and `photoCaption` to the pillars collection, editable in the CMS as an image list. In the grid layout, render the doc's reference arrangement: one wide photo over two smaller ones, with a centred caption below. With no photos, the card renders exactly as today. The `list` layout used by priorities ignores the field.
- Placeholders from existing assets, each noted in the entry body as "placeholder, swap for …":
  - Card 1 (Nicole: recent event pictures): `sf-engineering-panel-2026` frames; caption "Conversations at community gatherings".
  - Card 2 (Nicole: screenshots from James's AI weekly roundup): event frames for now; caption "Learning through expert discussions".
  - Card 3 (Nicole: volunteer pictures): `london-mixer-2026` frames; caption "The people behind our community".

### 5. Closing ask: new copy, no Peter photo

**File**: `src/content/pageCopy/donate.md` and `src/data/donatePage.json`
**File**: `src/components/donate/MomentumClose.astro`

- Body becomes three paragraphs: "Every gift to the Momentum Fund will support the events, chapters, and connections that make this a community we are proud to call our own." / "Join fellow alumni in helping build the next decade of Harvard Alumni in Tech." / "Our first fundraising campaign goal is $25,000 to support our day-to-day operations." Tagline: "One community. Sustained momentum. Leading technology together."
- Button "Donate Now", then an "Other ways to help" link (reuse `GivingSoonNote`'s `/volunteer` link target so it matches the rest of the site).
- **Replace `ctaImage`** (`/images/events/founders-reception-trio.webp`; Ben: Peter must approve any photo featuring him). Use a group placeholder from `public/images/events/` that does not include Peter, and note it as a placeholder. If the build cannot tell who is in a frame, drop the image (the band has a supported photo-less `solo` layout) rather than guess.
- **Open item:** the doc also lists "CTA Button: Become a Founding Supporter" (Nicole: "Add a CTA Button") right after "Donate Now". This plan uses "Donate Now" so all the page's buttons match. Ask the owner whether they want a second button, or this label instead.

### 6. Fiscal sponsorship note and the remaining $10,000 references

**File**: `src/components/MomentumFundPage.astro`
**New file**: `src/components/donate/FiscalSponsorshipNote.astro`
**File**: `src/content/pageCopy/donate.md`, `src/data/donatePage.json`, `src/content/config.ts`, `src/data/collections.json`
**File**: `src/lib/giving.ts`, `src/data/givePage.json`

- After the close, in the fixed frame, render a centred note with `id="fiscal-sponsorship"` (the hero's "(details)" target), heading "About our 501(c)3 Fiscal Sponsorship", and the doc's paragraph verbatim. "contact us" links to `mailto:donations@harvardintech.com`. New CMS-editable pageCopy fields: `fiscalSponsorshipTitle` and `fiscalSponsorshipBody`. This follows Nicole's placement ("end of the page centered below the last CTA") and Nadia's point that it should also be reachable early, which the hero link covers.
- Update `GIVING_SOON_MESSAGE` in `src/lib/giving.ts`, `donorsEmptyMessage`, and `givePage.json` `goal` from $10,000 to $25,000 so every giving surface agrees. Update the tests and isolated-component pages that pin $10,000.

## Reused existing code

- `MomentumHero` from `git show e4233246^:src/components/donate/MomentumHero.astro`: the photo hero to restore
- `GiveButton` from `src/components/donate/GiveButton.astro` and `GivingSoonNote` from `src/components/donate/GivingSoonNote.astro`: every Donate Now / Other ways to help
- `isGivingOpen` and `resolveGiveHref` from `src/lib/giving.ts`
- `MomentumStats` from `src/components/donate/MomentumStats.astro`: the `stats` section kind already renders it
- `cardsInGroup` from `src/lib/sectionGroups.ts` and the `amount` field on pillars: the priorities band
- `mergeDonateFrame` from `src/lib/pageCopyMerge.ts` and `src/lib/pageCopyDrift.test.ts`: the markdown/JSON twin rule
- `withBase` from `src/lib/url.ts` for every new image path
- Existing-implementation survey: nothing on `pillars` carries images today, and `ctaLabel` is read only by the `pillars` renderer. `photos`, `photoCaption`, `fiscalSponsorship*`, `heroCtaLabel` and `heroLearnMoreLabel` are new.

## Open items for the owner (not built here)

1. Givebutter donate widget at the top of the page: which widget, and where. This waits on Ben's answer and the live Givebutter campaign.
2. Quotes from Ben and Nadia for the testimonials band.
3. Real photos for the three gift cards and the closing band (Drive links plus which photo goes where), to replace the placeholders.
4. Confirm $1,636 raised is current.
5. Second "Become a Founding Supporter" button in the close, or not.
6. "We do so by: Develop…" grammar in the mission.

## Scenarios to Demonstrate

- /donate, public visitor, campaign not open: photo hero with the new copy, every Donate Now showing the giving-soon note, goal meter at 6.5%, fiscal note at the bottom (desktop and phone)
- /donate with a giving platform chosen (`momentum-fund-a-giving-platform-is-chosen`): every Donate Now is a live link to the same URL, including the hero and the narrative
- /donate arriving from the donor email (`?name=Alex`): the hero headline greets by name
- Gift pillars with photos vs. without: one card with three photos and a caption, one with none, both rendering cleanly
- Closing band with no image (solo layout) in case no approved photo is chosen