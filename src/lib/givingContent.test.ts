import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { REDIRECT_TARGETS } from './redirects';

// A content guard, in the shape of `selectOptions.test.ts`: it reads the
// committed markdown and JSON off disk rather than importing anything, because
// what it protects is the CONTENT, and content changes are invisible to test
// attribution — a run that says "inherited base debt" has not looked at these
// files at all.
//
// What it protects: Harvard Alumni in Tech has no donation platform and is not
// yet a non-profit, so until the Givebutter campaign opens the site must not
// ask for money, quote a campaign total nobody has raised, or make a claim
// about tax treatment. Every assertion here is one of those three, pinned so
// that restoring the old copy fails a test instead of shipping.

const CONTENT_ROOT = 'src/content';

// The collections that speak FOR the organization about giving and
// sponsorship. The legal-claim guard below is scoped to these rather than to
// all of `src/content`, because the site also carries a decade of event
// write-ups, and a 2018 talk that discusses "charitable organizations" is
// describing its speaker's work — not asserting anything about Harvard Alumni
// in Tech's own tax status. Sweeping those in would force a choice between
// rewriting history and deleting the guard.
const GIVING_COLLECTIONS = [
  'momentumSections',
  'pillars',
  'pageCopy',
  'sponsorPage',
  'sponsorLevels',
  'sponsors',
];

/** Every committed markdown entry, as `{ file, text }`. */
function contentFiles(): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.md')) out.push({ file: full, text: fs.readFileSync(full, 'utf8') });
    }
  };
  walk(CONTENT_ROOT);
  return out;
}

/** The giving and sponsorship entries — see `GIVING_COLLECTIONS`. */
function givingContentFiles(): { file: string; text: string }[] {
  return contentFiles().filter(({ file }) =>
    GIVING_COLLECTIONS.some((c) => file.startsWith(path.join(CONTENT_ROOT, c) + path.sep)),
  );
}

/** A CMS preview entry: built so its token link resolves, never advertised. */
function isPreview(text: string): boolean {
  return /^previewOf:\s*\S/m.test(frontmatter(text));
}

/** The frontmatter block, or '' when a file has none. */
function frontmatter(text: string): string {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  return match ? match[1] : '';
}

/** Drafted entries are dropped from the public build by `publishedEntries`. */
function isDraft(text: string): boolean {
  return /^draft:\s*true\s*$/m.test(frontmatter(text));
}

describe('no public giving copy makes a legal or tax claim', () => {
  // The audit's L1-L4 and L12: tax-deductibility, 501(c)(6) status, and
  // charitable framing. Drafted and preview entries are exempt because the
  // public build never renders them, so a claim can be held back in a draft
  // until it is true (the old 501(c)(6) priority was deleted on 2026-11-16; a
  // real filing comes back as a new entry).
  //
  // ONE claim is now true (owner, 2026-11-30): gifts are tax-deductible
  // THROUGH the fiscal sponsor, the Do Good Foundation, per the board's
  // fundraising page doc. So copy may make a tax claim only where it names the
  // fiscal sponsorship the claim rests on. A tax claim with no sponsor beside it
  // reads as Harvard Alumni in Tech's own status, which it still is not.
  const LEGAL_CLAIM = /501\(c\)|tax[- ]deductib|tax adviser|charitable/i;
  const NAMES_FISCAL_SPONSOR = /fiscal(?:ly)? sponsor/i;
  // The organization's OWN exempt status — never true yet, sponsor or not.
  const OWN_STATUS_CLAIM = /501\(c\)\s*\(?6\)?/i;

  const unsupportedClaim = (text: string) =>
    LEGAL_CLAIM.test(text) && (!NAMES_FISCAL_SPONSOR.test(text) || OWN_STATUS_CLAIM.test(text));

  // The assertion that actually protects a reader: nothing the public build
  // renders on a giving or sponsorship surface may claim a tax treatment or a
  // charitable status the organization does not have. /give carried both and is
  // gone; this keeps them gone.
  it('is absent from every PUBLISHED giving entry', () => {
    const offenders = givingContentFiles()
      .filter(({ text }) => !isDraft(text) && !isPreview(text) && unsupportedClaim(text))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  // The fiscal-sponsor exemption must not swallow the guard: a tax claim on its
  // own still fails, and the organization's own 501(c)(6) status fails even
  // beside the sponsor.
  it('exempts a tax claim only when it names the fiscal sponsor', () => {
    expect(unsupportedClaim('All donations are tax-deductible.')).toBe(true);
    expect(
      unsupportedClaim('Gifts are tax-deductible through our fiscal sponsor, the Do Good Foundation.'),
    ).toBe(false);
    expect(unsupportedClaim('Fiscally sponsored; we are a 501(c)(6).')).toBe(true);
  });

  // Where the old wording does survive, it must be held back by one of the two
  // mechanisms that keep it off the public build — never merely by nobody
  // having linked to it. Publishing such an entry unedited fails the assertion
  // above, which is the point of keeping both.
  it('survives only in drafted or preview entries', () => {
    const carriers = givingContentFiles().filter(({ text }) => unsupportedClaim(text));
    for (const { file, text } of carriers) {
      expect(
        isDraft(text) || isPreview(text),
        `${file} carries a legal claim and must stay drafted or preview-only`,
      ).toBe(true);
    }
  });

  // The committed JSON fallbacks, checked separately from the CMS content above:
  // each one supplies the copy when its markdown field is blank, so a claim left
  // here would return the moment an editor cleared the field — a route back in
  // that fixing only the markdown would miss.
  it.each(['src/data/donatePage.json', 'src/data/sponsorPage.json', 'src/data/settings.json'])(
    'is absent from %s',
    (file) => {
      expect(unsupportedClaim(fs.readFileSync(file, 'utf8'))).toBe(false);
    },
  );
});

describe('the goal meter states real, consistent figures', () => {
  const meter = fs.readFileSync('src/content/momentumSections/goal-meter.md', 'utf8');
  const raised = /^raised:\s*'(\$[\d,]+)'\s*$/m.exec(meter)?.[1];
  const goal = /^goal:\s*'(\$[\d,]+)'\s*$/m.exec(meter)?.[1];
  const percent = Number(/^percent:\s*([\d.]+)\s*$/m.exec(meter)?.[1]);
  const dollars = (s?: string) => Number(s?.replace(/[$,]/g, ''));

  // `raised` and `percent` are no longer pinned: the hourly Givebutter sync
  // (scripts/sync-givebutter.mjs) rewrites them as donations come in, and a
  // pinned figure would fail the deploy's test gate on the first new gift. What
  // must hold instead is a real dollar amount, never below the board-confirmed
  // $1,636 of 2026-11-29 (the page once claimed an invented $20 of $100,000).
  it('shows a raised figure at or above the confirmed 1,636 dollars', () => {
    expect(raised).toBeDefined();
    expect(dollars(raised)).toBeGreaterThanOrEqual(1636);
  });

  // The goal stays editorial — the sync never rewrites it — because it is also
  // typed into the band's heading. It moved from $10,000 to $25,000 in the
  // board's fundraising page doc.
  it('shows the 2026 goal of 25,000 dollars, matching the heading', () => {
    expect(goal).toBe('$25,000');
    expect(meter).toMatch(/^title:.*\$25,000/m);
  });

  // The bar is drawn to `percent` directly, so it must agree with the figures
  // beside it: raised / goal to one decimal (the sync rounds down; the board's
  // hand-entered 6.5% for $1,636 is within the same tolerance).
  it('draws the bar at the share the two figures give', () => {
    const expected = Math.min(100, (dollars(raised) / dollars(goal)) * 100);
    expect(Math.abs(percent - expected)).toBeLessThan(0.1);
  });
});

describe('the donate page shows the board doc milestones', () => {
  // The board's fundraising page doc (owner, 2026-11-30) replaced the single
  // "raise $10,000" priority with three milestones: $25,000, then $75,000, then
  // $150,000+. Any other published priority is one the board has not committed
  // to, which is why the list is pinned exactly.
  it('publishes exactly the three milestone pillars', () => {
    const published = contentFiles().filter(
      ({ file, text }) =>
        file.startsWith(path.join(CONTENT_ROOT, 'pillars') + path.sep) &&
        /^group:\s*priorities\s*$/m.test(frontmatter(text)) &&
        !isDraft(text) &&
        !isPreview(text),
    );
    expect(published.map(({ file }) => file).sort()).toEqual(
      [
        'launching-leadership-for-good.md',
        'laying-the-foundation.md',
        'sustaining-organizational-momentum.md',
      ].map((name) => path.join(CONTENT_ROOT, 'pillars', name)),
    );
  });
});

describe('the sponsor page shows no partnership it cannot honour', () => {
  // The Presenting level was never fleshed out, and the owner decided on
  // 2026-11-16 not to offer it, so the level was deleted rather than left as a
  // draft. Offering it again is a deliberate act: write a new level entry.
  it('does not offer a Presenting Partner level', () => {
    expect(fs.existsSync('src/content/sponsorLevels/presenting.md')).toBe(false);
  });

  // Shipping sample logos asserts partnerships that do not exist. The three
  // "Example" stand-ins were deleted on 2026-11-16; the wall's own empty state
  // is honest and is itself an invitation. The folder is kept by a .gitkeep so
  // the collection still loads with no entries.
  it('carries no example sponsors', () => {
    const examples = fs
      .readdirSync('src/content/sponsors')
      .filter((name) => name.startsWith('example-') && name.endsWith('.md'));
    expect(examples).toEqual([]);
  });
});

describe('the retired giving page', () => {
  // /give held a checkout that could not take a payment. The route is gone.
  it('no longer has a route', () => {
    expect(fs.existsSync('src/pages/give.astro')).toBe(false);
  });

  // ...and its address still resolves, so a bookmark or an old link lands on
  // /donate rather than a 404. The redirect lives in the map (not inline in
  // astro.config.mjs) because `redirectsForBase` is what applies the deploy's
  // base path to the target — an unprefixed target 404s on the subpath build.
  it('redirects to the donate page', () => {
    expect(REDIRECT_TARGETS['/give']).toBe('/donate/');
  });

  // Its copy is kept on disk because the donor FAQ in it may come back to
  // /donate. It carried a $50,000 goal while every live surface said $10,000,
  // so resurrecting the FAQ would have brought the contradiction back with it.
  it('keeps its goal equal to the goal meter', () => {
    const give = JSON.parse(fs.readFileSync('src/data/givePage.json', 'utf8'));
    const meter = fs.readFileSync('src/content/momentumSections/goal-meter.md', 'utf8');
    const meterGoal = /^goal:\s*'([^']+)'\s*$/m.exec(meter)?.[1];

    expect(give.goal).toBe(meterGoal);
  });

  // Nothing has been raised, so its bar must not draw progress either.
  it('draws its bar at zero', () => {
    const give = JSON.parse(fs.readFileSync('src/data/givePage.json', 'utf8'));

    expect(give.goalPercent).toBe(0);
  });
});
