---
title: "giving -- Do Good fiscal-sponsor compliance language on /donate"
mode: ui
createdAt: "2026-12-01T00:20:00Z"
prefix: "giving"
source: manual
---

## Summary

Do Good Foundation, HIT's fiscal sponsor, asked for compliance changes to /donate
in the "Donate page compliance" Google Doc
(https://docs.google.com/document/d/1e0AVyxcSGNdO76ECATJnztXMXr8mqSnlZ6PJ87dXEsg,
read 2026-12-01). It links two other sources: the Partner Toolkit
(https://docs.google.com/document/d/1vCxrFGg8rcedFArwHuWlSdBlNwqazVNDz-SmiA1BHIU)
and a "Powered by Do Good" badge (Drive file 1Lh6DEfys7AFITbt23orOef4nO-77HBo3, a
600x200 PNG). Three changes:

1. **Top of the page:** the hero subhead's last sentence ("All donations are
   501(c)3 tax-deductible (details).") becomes, verbatim: "Donations are made to
   Do Good Foundation (EIN 85-4368754), a 501(c)(3) nonprofit and fiscal sponsor
   of HIT, and are tax-deductible to the extent allowed by law (details)." Keep
   "(details)" linking to `#fiscal-sponsorship`.
2. **Wherever donations are collected:** directly under the Givebutter form,
   both inline (the "Support Harvard Alumni in Tech" section) and in the pop-up,
   show as small print, verbatim: "Donations are made to Do Good Foundation (EIN
   85-4368754), a 501(c)(3) nonprofit and fiscal sponsor of the Leadership for
   Good Initiative. Tax-deductible to the extent allowed by law." It must be
   CMS-editable: one site-wide field, since the pop-up is site-wide.
3. **Bottom of the page:** the fiscal-sponsorship note.
   - "Harvard Alumni in Tech: Leadership for Good Initiative is fiscally
     sponsored by…" becomes "Harvard Alumni in Tech is fiscally sponsored by…".
   - "registered 501(c)(3)" becomes "501(c)(3) nonprofit".
   - DAF: donors can contact us for help, but the grant must be recommended to
     Do Good Foundation with "Harvard Alumni in Tech" in the memo.
   - Add the "Powered by Do Good" badge, linked to https://dogoodnaas.com (the
     toolkit requires the link).
   - Title "About our 501(c)3 Fiscal Sponsorship" becomes "About our 501(c)(3)
     fiscal sponsorship" to match the doc's "(c)(3)", in sentence case.

## Key Decisions

- Copy is used **verbatim** from the compliance doc, including the "Do Good
  Foundation" name it uses. The toolkit names the legal entity "Do Good Points
  Foundation" and says that name must appear with the EIN. Flag this to the
  owner; don't change it unilaterally.
- Flag to the owner: item 2's wording ("fiscal sponsor of the Leadership for Good
  Initiative") contradicts item 1 and the doc's own Scope note, which says the
  sponsorship covers HIT as a whole. Build it verbatim, and make it a one-field
  edit in the CMS.
- Scope note (informational): every gift through this Givebutter form is a gift
  to Do Good Foundation for HIT's charitable work. Non-charitable activities
  (members-only socials, ticket sales) must not be raised through it. No site
  change.
- The badge ships as a local, optimised asset under `public/images/partners/`
  with alt text "Powered by Do Good", not hot-linked from Drive.

## Implementation

- `src/content/pageCopy/donate.md` + `src/data/donatePage.json`: `heroSubhead`,
  `fiscalSponsorshipTitle` and `fiscalSponsorshipBody` (twins must match, per
  `pageCopyDrift.test.ts`).
- Site-wide setting for the under-form note (siteIntegrations, next to the form
  id): schema, CMS field, both twins. Render it in `DonateFormCard.astro` under
  the form, so the inline form and the pop-up both get it.
- `FiscalSponsorshipNote.astro`: optional badge, linked to dogoodnaas.com, with
  its fields in pageCopy.
- Tests: copy-drift twins, the sentence-case guard, and any test pinning the old
  fiscal text.

## Scenarios to Demonstrate

- /donate hero showing the new compliance sentence (desktop and phone).
- Inline form with the note under it; the pop-up with the note under it.
- Fiscal-sponsorship note with the new copy and the Do Good badge.
