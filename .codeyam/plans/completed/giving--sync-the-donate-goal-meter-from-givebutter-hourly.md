---
title: "giving -- Sync the donate goal meter from Givebutter hourly"
mode: backend
createdAt: "2026-12-01T22:49:06Z"
prefix: "giving"
source: manual
---

## Summary

The /donate goal meter shows a hand-typed "$1,636 raised" that nobody updates as gifts arrive. Givebutter offers this account no stand-alone goal-bar widget (its widget picker lists only Donation button, Donation form and Signup form), so the existing widget-id mode of `GoalMeter.astro` has nothing to point at. Instead, an hourly GitHub Action reads the campaign total from Givebutter's API and rewrites the meter's `raised` and `percent`, then redeploys. The band keeps the site's gold-on-navy design and renders without JavaScript. The owner has already added the `GIVEBUTTER_API_KEY` repository secret.

**The implementation already exists, uncommitted, in the working tree** (written before this plan). Build should verify it against this plan, add the scenarios below, and finalize it.

## Key Decisions

- API sync over the widget: no goal-bar widget exists for the account, and a donation-form widget id would embed a second full form, not a meter.
- Only `raised` and `percent` sync; `goal` stays editorial because it is also typed into the band's heading ("Our 2026 goal: raise $25,000") and held equal to `givePage.json` by a test. The percentage is computed against the page's goal, so bar and figures always agree. A Givebutter goal that differs produces a workflow warning, not an edit.
- The campaign is found from the site's own Donate link (`donateUrl` in `src/data/donatePage.json`), matched on id, code, slug or url; exactly one match or nothing. Override with the repo variable `GIVEBUTTER_CAMPAIGN`.
- Failures never blank the meter: no key → no-op (green); network error → no-op (green); HTTP refusal, missing campaign or unusable `raised` → write nothing and fail the run (the Luma import's lesson about silent 429s).
- Dollars round down and the bar rounds down to one decimal, so the page may understate but never overstates.
- Commits only when figures change; a `GITHUB_TOKEN` push triggers no workflows, so the job dispatches `deploy.yml` itself.
- The pinned `$1,636` / `6.5` assertions in `givingContent.test.ts` are replaced with invariants. Otherwise the first synced gift would fail the deploy's test gate and block every deploy.
- Givebutter API shape verified from docs.givebutter.com: `GET https://api.givebutter.com/v1/campaigns`, Bearer auth, paginated `{ data, links.next, meta }`, campaign fields `id, code, slug, url, raised (number), goal (integer|null)`. Units (dollars vs cents) are not stated in the docs; confirm on the first real run.

## Implementation

### 1. Pure sync rules

**New file**: `src/lib/goalMeterSync.js`

ESM, no `fs`: `campaignSegmentFromUrl`, `findCampaign`, `formatDollars`, `parseDollars`, `percentOf`, `meterFigures` (page goal wins, flags `goalMismatch`), `readFrontmatterValue`, `withMeterFigures` (rewrites only the three frontmatter lines, uses a replacer function so "$1" is not read as a capture group).

### 2. The command

**New file**: `scripts/sync-givebutter.mjs`

`main({ argv, env, meterFile, donatePage, fetchImpl })`, injectable like `scripts/import-luma.mjs`; `--dry-run`; follows `links.next` up to 20 pages; GitHub `::error::` / `::warning::` annotations.

### 3. The workflow

**New file**: `.github/workflows/sync-goal-meter.yml`

Hourly at :23 plus `workflow_dispatch`; `contents: write`, `actions: write`; no `npm ci` (built-ins only); commit `content: sync goal meter from Givebutter [skip ci]`, `git pull --rebase`, push, `gh workflow run deploy.yml --ref main`.

### 4. Tests

**New file**: `src/lib/goalMeterSync.test.ts`: 20 tests covering matching, formatting, percent, goal policy, frontmatter rewrite, and the command end to end against a temp dir and stubbed fetch (pagination, no-op, no key, unreachable, 401, not found, override).

**File**: `src/lib/givingContent.test.ts`: replace "the goal meter states the board-approved figures" with invariants: raised is a dollar figure ≥ $1,636, goal is $25,000 and appears in the title, percent within 0.1 of raised ÷ goal.

### 5. Editor-facing copy

**File**: `src/content/momentumSections/goal-meter.md`: body notes explain Raised/Percent are synced hourly, Goal is editorial, and the widget ID box stays blank.

**File**: `src/data/collections.json`: hints for `raised`, `goal`, `percent` say which are automatic.

**File**: `DEPLOY_SETUP.md`: new section "The /donate goal meter syncs from Givebutter, hourly".

### 6. After deploy

Trigger "Sync goal meter from Givebutter" once from the Actions tab and check the logged total against the Givebutter dashboard (confirms dollars vs cents and the campaign match).

## Reused existing code

- `GoalMeter` static mode in `src/components/donate/GoalMeter.astro`: unchanged; it already draws `raised` / `goal` / `percent`
- Script shape (injectable `main`, refused-vs-unreachable exit codes, run-as-command guard) from `scripts/import-luma.mjs`
- Bot-commit pattern from the "Commit imported events" step in `.github/workflows/deploy.yml`

## Scenarios to Demonstrate

- Goal meter at the board's $1,636 of $25,000 (6.5%), the current state
- Goal meter after a sync, e.g. $1,987 of $25,000 (7.9%)
- Goal met or exceeded: $27,400 of $25,000, bar full at 100%