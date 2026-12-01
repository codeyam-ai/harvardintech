---
title: "Donate mission copy: We aim to"
mode: ui
createdAt: "2026-12-01T13:51:57Z"
step: 11
source: prototype
---

## Summary

Copy edit on /donate: the yellow "Our Mission" band's lead-in changes from "We do so by:" to "We aim to:". The new phrasing reads correctly with the three imperative bullets below it ("Develop…", "Build…", "Produce…"). That resolves open item 6 ("We do so by: Develop…" grammar) from `launch--apply-fundraising-page-doc-feedback-to-donate`.

## Status: already committed and pushed

The user needed this live immediately, so the change was committed out-of-workflow (`codeyam-editor editor commit --out-of-workflow`; static checks and the test-cache gate passed) and pushed to `main` with `editor push --allow-deferred --reason "this is a small copy change; just make the change"`. The pushed tip is recorded as the tested tip. The branch-wide finalize is still owed, because it covers this commit plus the earlier `chore: refresh codeyam tooling` hook changes.

Build should **not** re-apply the edit. It only needs to finalize: confirm that no test or snapshot pins the old string, then run the finalize this push deferred.

## Files touched

- `src/content/momentumSections/mission.md`: body text, "We do so by:" → "We aim to:"

## Notes

- The live preview reads content from the sandbox copy at `.codeyam/tmp/content-sandbox/content`, which was seeded before the edit. The same one-line edit was applied there so the preview showed the change. Restarting the dev server alone did not reseed it.
- No scenarios were registered. The existing /donate page view covers it (`/donate#mission`).
- Verified in the preview: the mission band reads "…steward the future of technology. We aim to:" followed by the three bullets.

## Scenarios to Demonstrate

- /donate, mission band: the lead-in reads "We aim to:" above the three bullets.