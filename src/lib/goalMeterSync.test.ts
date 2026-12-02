import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  campaignSegmentFromUrl,
  findCampaign,
  formatDollars,
  meterFigures,
  percentOf,
  readFrontmatterValue,
  withMeterFigures,
} from './goalMeterSync.js';
import { main as syncGivebutter } from '../../scripts/sync-givebutter.mjs';

const DONATE_URL =
  'https://givebutter.com/the-network-that-gives-back-to-the-network-dxidie/donate?amount=100&frequency=once';

const CAMPAIGN = {
  id: 412345,
  code: 'dxidie',
  slug: 'the-network-that-gives-back-to-the-network-dxidie',
  url: 'https://givebutter.com/the-network-that-gives-back-to-the-network-dxidie',
  title: 'The Momentum Fund',
  raised: 1987.5,
  goal: 25000,
  currency: 'USD',
};
const OTHER = { id: 9, code: 'abc123', slug: 'gala', url: 'https://givebutter.com/gala', title: 'Gala', raised: 50, goal: 100 };

const METER_MD = `---
kind: goal-meter
kicker: Live now · The Momentum Fund
title: 'Our 2026 goal: raise $25,000'
raised: '$1,636'
goal: '$25,000'
percent: 6.5
ctaLabel: Donate
order: 6
---

Body text stays exactly as it is: raised: '$1' in prose is not frontmatter.
`;

describe('finding the campaign', () => {
  // The Donate link's first path segment names the campaign the meter tracks.
  it('reads the campaign segment out of the Donate link', () => {
    expect(campaignSegmentFromUrl(DONATE_URL)).toBe('the-network-that-gives-back-to-the-network-dxidie');
  });

  // A Donate link pointing elsewhere must never match a Givebutter campaign by accident.
  it('ignores links that are not givebutter.com', () => {
    expect(campaignSegmentFromUrl('https://example.com/the-network/donate')).toBeUndefined();
    expect(campaignSegmentFromUrl('mailto:give@example.com')).toBeUndefined();
    expect(campaignSegmentFromUrl('')).toBeUndefined();
  });

  // The campaign can be named by any of its identifiers, case-insensitively.
  it('matches on slug, code, id or url', () => {
    const all = [OTHER, CAMPAIGN];
    expect(findCampaign(all, 'the-network-that-gives-back-to-the-network-dxidie')).toBe(CAMPAIGN);
    expect(findCampaign(all, 'DXIDIE')).toBe(CAMPAIGN);
    expect(findCampaign(all, '412345')).toBe(CAMPAIGN);
  });

  // Guessing would put another campaign's total on our page, so zero or two matches is no match.
  it('refuses to guess when nothing or more than one campaign matches', () => {
    expect(findCampaign([OTHER], 'dxidie')).toBeUndefined();
    expect(findCampaign([CAMPAIGN, { ...CAMPAIGN, id: 2 }], 'dxidie')).toBeUndefined();
  });
});

describe('the figures', () => {
  // A donation page may understate by cents but never overstate.
  it('formats whole dollars, rounding down', () => {
    expect(formatDollars(1636.99)).toBe('$1,636');
    expect(formatDollars(25000)).toBe('$25,000');
  });

  // A campaign past its goal draws a full bar, and a missing goal draws an empty one.
  it('draws the bar to one decimal, rounded down and clamped', () => {
    expect(percentOf(1636, 25000)).toBe(6.5);
    expect(percentOf(30000, 25000)).toBe(100);
    expect(percentOf(10, 0)).toBe(0);
  });

  // The bar's percentage is computed from raised and goal, so it always agrees with the figures beside it.
  it('works the percentage out from the money so the bar cannot contradict it', () => {
    expect(meterFigures(CAMPAIGN, '$25,000')).toMatchObject({
      raised: '$1,987',
      goal: '$25,000',
      percent: 7.9,
      goalMismatch: false,
    });
  });

  // The goal is editorial (it is also in the heading), so a different Givebutter goal only raises a warning.
  it("keeps the page's goal, and flags it, when Givebutter's differs", () => {
    expect(meterFigures({ raised: 5000, goal: 50000 }, '$25,000')).toMatchObject({
      goal: '$25,000',
      percent: 20,
      goalMismatch: true,
      apiGoal: '$50,000',
    });
  });

  // With no goal on the page, Givebutter's goal is the only one there is.
  it("uses Givebutter's goal only when the page has none", () => {
    expect(meterFigures({ raised: 5000, goal: 50000 }, undefined)).toMatchObject({ goal: '$50,000', percent: 10 });
  });

  // A campaign without a goal neither erases the page's goal nor counts as a mismatch.
  it('keeps the goal on the page when the campaign has none set', () => {
    expect(meterFigures({ raised: 5000, goal: null }, '$25,000')).toMatchObject({
      raised: '$5,000',
      goal: '$25,000',
      percent: 20,
      goalMismatch: false,
    });
  });

  // "$NaN" on a donation page is worse than yesterday's figure, so a bad amount writes nothing.
  it('writes nothing for an unusable raised amount', () => {
    expect(meterFigures({ raised: null, goal: 100 }, '$25,000')).toBeUndefined();
    expect(meterFigures({ raised: 'lots', goal: 100 }, '$25,000')).toBeUndefined();
  });
});

describe('rewriting the entry', () => {
  // A CMS edit to the heading, kicker or body must survive every sync byte for byte.
  it('changes only the three figure lines', () => {
    const out = withMeterFigures(METER_MD, { raised: '$1,987', goal: '$25,000', percent: 7.9 });
    expect(out).toBe(METER_MD.replace("raised: '$1,636'", "raised: '$1,987'").replace('percent: 6.5', 'percent: 7.9'));
  });

  // The goal is read back without its YAML quotes so it can be parsed as dollars.
  it('reads the goal back unquoted', () => {
    expect(readFrontmatterValue(METER_MD, 'goal')).toBe('$25,000');
  });
});

describe('the sync command', () => {
  let dir: string;
  let meterFile: string;
  let donatePage: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-sync-'));
    meterFile = path.join(dir, 'goal-meter.md');
    donatePage = path.join(dir, 'donatePage.json');
    fs.writeFileSync(meterFile, METER_MD);
    fs.writeFileSync(donatePage, JSON.stringify({ donateUrl: DONATE_URL }));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const ok = (body: unknown) => async () => ({ ok: true, status: 200, json: async () => body });
  // `donateCopy` points into the temp dir and is absent unless a test writes it,
  // so these runs never read the real repo's CMS entry.
  const run = (fetchImpl: any, env: Record<string, string> = { GIVEBUTTER_API_KEY: 'k' }) =>
    syncGivebutter({ argv: [], env, meterFile, donatePage, donateCopy: path.join(dir, 'donate.md'), fetchImpl });

  // The site reads the Donate link from the CMS entry first, so the sync must too:
  // a link changed in the CMS moves the meter to that campaign.
  it('tracks the campaign named by the CMS Donate link over the JSON fallback', async () => {
    fs.writeFileSync(donatePage, JSON.stringify({ donateUrl: 'https://givebutter.com/some-old-campaign' }));
    fs.writeFileSync(path.join(dir, 'donate.md'), `---\ntitle: Donate\ndonateUrl: '${DONATE_URL}'\n---\n`);
    const result = await run(ok({ data: [OTHER, CAMPAIGN], links: { next: null } }));
    expect(result).toMatchObject({ ok: true, changed: true });
    expect(fs.readFileSync(meterFile, 'utf8')).toContain("raised: '$1,987'");
  });

  // A blank CMS field falls through to the JSON fallback rather than to nothing.
  it('falls back to the JSON Donate link when the CMS field is blank', async () => {
    fs.writeFileSync(path.join(dir, 'donate.md'), `---\ntitle: Donate\ndonateUrl: ''\n---\n`);
    const result = await run(ok({ data: [OTHER, CAMPAIGN], links: { next: null } }));
    expect(result).toMatchObject({ ok: true, changed: true });
  });

  // The happy path: the API key goes out as a bearer token and the new total lands in the file.
  it('writes the live figures and sends the key as a bearer token', async () => {
    const fetchImpl = vi.fn(ok({ data: [OTHER, CAMPAIGN], links: { next: null } }));
    const result = await run(fetchImpl);
    expect(result).toMatchObject({ ok: true, changed: true });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, { headers: Record<string, string> }];
    expect(init.headers.Authorization).toBe('Bearer k');
    expect(fs.readFileSync(meterFile, 'utf8')).toContain("raised: '$1,987'");
  });

  // The campaign may sit on a later page of Givebutter's list.
  it('follows pagination to find the campaign', async () => {
    const pages: Record<string, unknown> = {
      'https://api.givebutter.com/v1/campaigns': { data: [OTHER], links: { next: 'p2' } },
      p2: { data: [CAMPAIGN], links: { next: null } },
    };
    const fetchImpl = async (url: string) => ({ ok: true, status: 200, json: async () => pages[url] });
    expect(await run(fetchImpl)).toMatchObject({ ok: true, changed: true });
  });

  // A quiet hour changes no bytes, so the workflow makes no commit and no deploy.
  it('is a no-op when the total has not moved', async () => {
    const result = await run(ok({ data: [{ ...CAMPAIGN, raised: 1636 }], links: {} }));
    expect(result).toMatchObject({ ok: true, changed: false });
    expect(fs.readFileSync(meterFile, 'utf8')).toBe(METER_MD);
  });

  // Forks and local runs have no key; the run stays green and never calls the API.
  it('does nothing, successfully, without an API key', async () => {
    const fetchImpl = vi.fn();
    expect(await run(fetchImpl, {})).toMatchObject({ ok: true, reason: 'no-key' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  // A network blip leaves the last good figures and a green run; the next hour catches up.
  it('keeps the last figures when Givebutter is unreachable', async () => {
    const result = await run(async () => {
      throw new Error('ECONNRESET');
    });
    expect(result).toMatchObject({ ok: true, changed: false, reason: 'unreachable' });
    expect(fs.readFileSync(meterFile, 'utf8')).toBe(METER_MD);
  });

  // A revoked key or renamed campaign must show as a failed run, not a meter that silently stops.
  it('fails loudly on a refused key or a missing campaign, writing nothing', async () => {
    expect(await run(async () => ({ ok: false, status: 401, json: async () => ({}) }))).toMatchObject({
      ok: false,
      reason: 'refused',
    });
    expect(await run(ok({ data: [OTHER], links: {} }))).toMatchObject({ ok: false, reason: 'not-found' });
    expect(fs.readFileSync(meterFile, 'utf8')).toBe(METER_MD);
  });

  // The repository variable override wins over whatever the Donate link names.
  it('honours an explicit GIVEBUTTER_CAMPAIGN over the Donate link', async () => {
    const result = await run(ok({ data: [OTHER, CAMPAIGN], links: {} }), {
      GIVEBUTTER_API_KEY: 'k',
      GIVEBUTTER_CAMPAIGN: 'abc123',
    });
    expect(result).toMatchObject({ ok: true, figures: { raised: '$50', goal: '$25,000', percent: 0.2 } });
  });
});
