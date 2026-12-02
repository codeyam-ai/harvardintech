/**
 * Pure rules behind `scripts/sync-givebutter.mjs`, which keeps the /donate goal
 * meter's figures in step with the Givebutter campaign.
 *
 * WHY A SYNC AND NOT GIVEBUTTER'S WIDGET. Givebutter's widget catalog for this
 * account offers donation buttons, donation forms and signup forms — no
 * stand-alone goal bar — so the `widgetId` mode of `GoalMeter.astro` has nothing
 * to point at. Instead an hourly workflow reads the campaign's `raised` and
 * `goal` from the Givebutter API and rewrites the three figures in
 * `src/content/momentumSections/goal-meter.md`. The band keeps its own design,
 * and it renders without JavaScript.
 *
 * Plain ESM with no `fs` so vitest exercises every rule directly; the script
 * owns the network and the file.
 */

/** Givebutter's public API (https://docs.givebutter.com/api-reference). */
export const GIVEBUTTER_API = 'https://api.givebutter.com/v1';

/**
 * The campaign's path segment from a Givebutter link, e.g.
 * `https://givebutter.com/the-network-…-dxidie/donate?amount=100` →
 * `the-network-…-dxidie`. `undefined` for anything that is not a givebutter.com
 * URL, so a Donate link pointing elsewhere cannot match a campaign by accident.
 * @param {string | undefined} url
 * @returns {string | undefined}
 */
export function campaignSegmentFromUrl(url) {
  if (!url) return undefined;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  if (!/(^|\.)givebutter\.com$/i.test(parsed.hostname)) return undefined;
  const first = parsed.pathname.split('/').filter(Boolean)[0];
  return first ? decodeURIComponent(first).toLowerCase() : undefined;
}

/**
 * The campaign in `campaigns` that `wanted` names. `wanted` is either an
 * explicit id / code (the `GIVEBUTTER_CAMPAIGN` override) or the path segment
 * of the site's Donate link, so it is compared against the id, the code, the
 * slug, and the first path segment of the campaign's own url. Exactly one match
 * or `undefined`: two matches means the identifier is ambiguous, and guessing
 * would put another campaign's total on our page.
 * @param {Array<Record<string, any>>} campaigns
 * @param {string | undefined} wanted
 */
export function findCampaign(campaigns, wanted) {
  const key = wanted?.trim().toLowerCase();
  if (!key) return undefined;
  const matches = campaigns.filter((c) => {
    const ids = [c.id, c.code, c.slug, campaignSegmentFromUrl(c.url)]
      .filter((v) => v !== undefined && v !== null && v !== '')
      .map((v) => String(v).toLowerCase());
    return ids.includes(key);
  });
  return matches.length === 1 ? matches[0] : undefined;
}

/**
 * Whole dollars, "$1,636". Rounded DOWN: a meter on a donation page may
 * understate by a few cents but never overstate.
 * @param {number} amount
 */
export function formatDollars(amount) {
  return `$${Math.floor(amount).toLocaleString('en-US')}`;
}

/** "$25,000" → 25000; `undefined` when there is no number in it. */
export function parseDollars(text) {
  const digits = String(text ?? '').replace(/[^0-9.]/g, '');
  const n = Number.parseFloat(digits);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * How full the bar is drawn: one decimal, rounded down, clamped to 0–100, so a
 * campaign past its goal draws a full bar rather than an overflowing one.
 * @param {number} raised
 * @param {number} goal
 */
export function percentOf(raised, goal) {
  if (!(goal > 0)) return 0;
  const pct = Math.floor((raised / goal) * 1000) / 10;
  return Math.max(0, Math.min(100, pct));
}

/**
 * The meter's figures from a Givebutter campaign.
 *
 * THE GOAL ON THE PAGE WINS. The goal is editorial: it is also typed into the
 * band's heading ("Our 2026 goal: raise $25,000") and into `givePage.json`, and
 * a test holds those in agreement. Letting the sync rewrite it would let a
 * Givebutter setting contradict the heading, or fail the deploy's test gate.
 * So the sync moves `raised` and `percent` only, and the percentage is worked
 * out against the page's goal so the bar and the figures beside it agree. The
 * API's goal is used only when the page has none. `goalMismatch` reports a
 * disagreement so the run can warn about it.
 *
 * Returns `undefined` when `raised` is not a usable number — writing "$NaN" to a
 * donation page is worse than leaving yesterday's figure.
 * @param {{ raised?: unknown, goal?: unknown }} campaign
 * @param {string | undefined} currentGoal  the goal text already in the file
 */
export function meterFigures(campaign, currentGoal) {
  const raised = Number(campaign.raised);
  if (campaign.raised === null || campaign.raised === undefined || !Number.isFinite(raised) || raised < 0) {
    return undefined;
  }
  const apiGoal = Number(campaign.goal);
  const hasApiGoal = campaign.goal !== null && campaign.goal !== undefined && Number.isFinite(apiGoal) && apiGoal > 0;
  const pageGoal = parseDollars(currentGoal);
  const goalAmount = pageGoal || (hasApiGoal ? apiGoal : undefined);
  return {
    raised: formatDollars(raised),
    goal: pageGoal ? currentGoal : goalAmount ? formatDollars(goalAmount) : undefined,
    percent: goalAmount ? percentOf(raised, goalAmount) : 0,
    goalMismatch: Boolean(pageGoal && hasApiGoal && Math.floor(apiGoal) !== Math.floor(pageGoal)),
    apiGoal: hasApiGoal ? formatDollars(apiGoal) : undefined,
  };
}

/** The current value of a top-level frontmatter key, unquoted. */
export function readFrontmatterValue(markdown, key) {
  const fm = /^---\n([\s\S]*?)\n---/.exec(markdown);
  if (!fm) return undefined;
  const line = new RegExp(`^${key}:\\s*(.*)$`, 'm').exec(fm[1]);
  if (!line) return undefined;
  return line[1].trim().replace(/^(['"])(.*)\1$/, '$2');
}

/**
 * `markdown` with `raised`, `goal` and `percent` set in its frontmatter. Only
 * those three lines change; every other key, and the body, is left byte for
 * byte, so a CMS edit to the heading or kicker survives every sync. A key that
 * is missing is added just before the closing `---`.
 * @param {string} markdown
 * @param {{ raised: string, goal: string | undefined, percent: number }} figures
 */
export function withMeterFigures(markdown, figures) {
  const fm = /^---\n([\s\S]*?)\n---/.exec(markdown);
  if (!fm) throw new Error('goal-meter entry has no frontmatter');
  let block = fm[1];
  const set = (key, yamlValue) => {
    const re = new RegExp(`^${key}:.*$`, 'm');
    // A replacer FUNCTION, not a string: "$1,636" as a replacement string would
    // have its "$1" read as a capture-group reference.
    block = re.test(block) ? block.replace(re, () => `${key}: ${yamlValue}`) : `${block}\n${key}: ${yamlValue}`;
  };
  set('raised', `'${figures.raised}'`);
  if (figures.goal) set('goal', `'${figures.goal}'`);
  set('percent', String(figures.percent));
  return `---\n${block}\n---${markdown.slice(fm[0].length)}`;
}
