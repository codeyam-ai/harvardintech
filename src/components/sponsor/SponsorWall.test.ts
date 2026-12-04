import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// The partnership levels are not rendered on /sponsor, so any link to #levels
// from the partner wall goes nowhere. These tests read the components' source,
// the same approach as PrimaryNav.test.ts, because .astro files do not render
// under vitest here.
const read = (file: string) => readFileSync(path.join(__dirname, file), 'utf8');
const WALL = read('SponsorWall.astro');
const INVITE = read('SponsorWallInvite.astro');

/** Every href value written literally in a component's markup. */
function hrefs(source: string): string[] {
  return [...source.matchAll(/href="([^"]*)"/g)].map((match) => match[1]);
}

describe('SponsorWall', () => {
  // The bug this guards: the empty wall used to point at #levels, which has no
  // target on the page.
  it('has no link to the partnership levels', () => {
    expect(hrefs(WALL)).not.toContain('#levels');
    expect(WALL).not.toMatch(/href=\{?['"`]#levels/);
  });

  // The empty state is the invitation component, not an inline panel or the
  // generic EmptyState that carried the dead link.
  it('renders the founding-partner invitation when the wall is empty', () => {
    expect(WALL).toMatch(/<SponsorWallInvite\b/);
    expect(WALL).not.toMatch(/\bEmptyState\b/);
  });
});

describe('SponsorWallInvite', () => {
  // The one action leads to the inquiry section, which IS on the page.
  it('links its action to the inquiry section', () => {
    expect(hrefs(INVITE)).toEqual(['#inquire']);
  });

  // Same guard as the wall: nothing in the invitation points at #levels.
  it('has no link to the partnership levels', () => {
    expect(INVITE).not.toMatch(/href=\{?['"`]#levels/);
  });
});
