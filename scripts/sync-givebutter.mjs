/**
 * Copy the Momentum Fund's raised total and goal from Givebutter into the
 * /donate goal meter (`src/content/momentumSections/goal-meter.md`).
 *
 * Usage:
 *   GIVEBUTTER_API_KEY=… node scripts/sync-givebutter.mjs [--dry-run]
 *
 * Run hourly by `.github/workflows/sync-goal-meter.yml`, which commits the file
 * only when the figures changed and then triggers a deploy.
 *
 * WHICH CAMPAIGN. `GIVEBUTTER_CAMPAIGN` (an id or code) when set; otherwise the
 * campaign named in the site's own Donate link, read from the same place the
 * site reads it: the CMS entry (`donateUrl` in `src/content/pageCopy/donate.md`,
 * Page settings → donate) first, then the `src/data/donatePage.json` fallback.
 * So the meter always tracks the campaign the Donate button sends people to,
 * even after an editor changes that link in the CMS.
 *
 * IT NEVER BLANKS THE METER. Any failure writes nothing and leaves the last good
 * figures in place:
 *   - No API key: exits 0 with a notice (forks, local runs).
 *   - Network error: exits 0; the next hourly run catches up.
 *   - HTTP error, campaign not found, or an unusable response: exits 1, so a
 *     revoked key or renamed campaign shows up as a failed run instead of a
 *     meter that silently stops moving. (The Luma import learned this the hard
 *     way — see `scripts/import-luma.mjs`.)
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  GIVEBUTTER_API,
  campaignSegmentFromUrl,
  findCampaign,
  meterFigures,
  readFrontmatterValue,
  withMeterFigures,
} from '../src/lib/goalMeterSync.js';

const METER_FILE = 'src/content/momentumSections/goal-meter.md';
const DONATE_PAGE = 'src/data/donatePage.json';
const DONATE_COPY = 'src/content/pageCopy/donate.md';
/** Givebutter pages campaigns; a hard cap so a bad `next` link cannot loop. */
const MAX_PAGES = 20;

/** Every campaign on the account, following `links.next`. */
async function fetchCampaigns(apiKey, fetchImpl) {
  const campaigns = [];
  let url = `${GIVEBUTTER_API}/campaigns`;
  for (let page = 0; url && page < MAX_PAGES; page++) {
    let response;
    try {
      response = await fetchImpl(url, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      });
    } catch (error) {
      return { unreachable: error.message };
    }
    if (!response.ok) return { refused: response.status };
    let body;
    try {
      body = await response.json();
    } catch (error) {
      return { invalid: `unreadable response: ${error.message}` };
    }
    if (!Array.isArray(body?.data)) return { invalid: 'response has no campaign list' };
    campaigns.push(...body.data);
    url = body.links?.next ?? null;
  }
  return { campaigns };
}

/**
 * @param {{
 *   argv?: string[],
 *   env?: Record<string, string | undefined>,
 *   meterFile?: string,
 *   donatePage?: string,
 *   donateCopy?: string,
 *   fetchImpl?: typeof fetch,
 * }} [options]
 * @returns {Promise<{ ok: boolean, changed: boolean, figures?: object, reason?: string }>}
 */
export async function main({
  argv = process.argv.slice(2),
  env = process.env,
  meterFile = METER_FILE,
  donatePage = DONATE_PAGE,
  donateCopy = DONATE_COPY,
  fetchImpl = globalThis.fetch,
} = {}) {
  const dryRun = argv.includes('--dry-run');
  const apiKey = env.GIVEBUTTER_API_KEY?.trim();
  if (!apiKey) {
    console.log('GIVEBUTTER_API_KEY is not set — leaving the goal meter as it is');
    return { ok: true, changed: false, reason: 'no-key' };
  }

  // The CMS entry wins over the JSON fallback, exactly as `loadDonateUrl` does
  // for the page itself; a blank CMS field falls through.
  const cmsUrl = fs.existsSync(donateCopy)
    ? readFrontmatterValue(fs.readFileSync(donateCopy, 'utf8'), 'donateUrl')?.trim()
    : undefined;
  const donateUrl = cmsUrl || JSON.parse(fs.readFileSync(donatePage, 'utf8')).donateUrl;
  const wanted = env.GIVEBUTTER_CAMPAIGN?.trim() || campaignSegmentFromUrl(donateUrl);
  if (!wanted) {
    console.error('::error::no campaign to sync: set GIVEBUTTER_CAMPAIGN or point donateUrl at a givebutter.com campaign');
    return { ok: false, changed: false, reason: 'no-campaign' };
  }

  const fetched = await fetchCampaigns(apiKey, fetchImpl);
  if (fetched.unreachable) {
    console.error(`givebutter unreachable (${fetched.unreachable}) — leaving the goal meter as it is`);
    return { ok: true, changed: false, reason: 'unreachable' };
  }
  if (fetched.refused) {
    const hint = fetched.refused === 401 || fetched.refused === 403 ? ' — check the GIVEBUTTER_API_KEY secret' : '';
    console.error(`::error::givebutter refused the request (HTTP ${fetched.refused})${hint}`);
    return { ok: false, changed: false, reason: 'refused' };
  }
  if (fetched.invalid) {
    console.error(`::error::givebutter: ${fetched.invalid}`);
    return { ok: false, changed: false, reason: 'invalid' };
  }

  const campaign = findCampaign(fetched.campaigns, wanted);
  if (!campaign) {
    console.error(
      `::error::no single Givebutter campaign matches "${wanted}". Campaigns on the account: ` +
        fetched.campaigns.map((c) => `${c.title} (code ${c.code}, id ${c.id})`).join('; '),
    );
    return { ok: false, changed: false, reason: 'not-found' };
  }

  const before = fs.readFileSync(meterFile, 'utf8');
  const figures = meterFigures(campaign, readFrontmatterValue(before, 'goal'));
  if (!figures) {
    console.error(`::error::campaign "${campaign.title}" has no usable raised amount (${campaign.raised})`);
    return { ok: false, changed: false, reason: 'invalid' };
  }

  if (figures.goalMismatch) {
    console.error(
      `::warning::Givebutter's goal is ${figures.apiGoal} but the page says ${figures.goal}. ` +
        'The page keeps its own goal (it is also in the heading); update it in /admin if the goal changed.',
    );
  }

  const after = withMeterFigures(before, figures);
  const changed = after !== before;
  console.log(
    `${campaign.title}: raised ${figures.raised} of ${figures.goal} (${figures.percent}%) — ` +
      (changed ? (dryRun ? 'would update' : 'updated') : 'unchanged'),
  );
  if (changed && !dryRun) fs.writeFileSync(meterFile, after);
  return { ok: true, changed, figures };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await main();
  if (!result.ok) process.exit(1);
}
