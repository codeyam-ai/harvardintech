import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  chapterNavItems,
  withChapterGroup,
  LEAD_CTA_ITEM,
  communityNavItems,
  withCommunityItems,
  nestUnderColumn,
  hasColumns,
  internalNavUrls,
  unresolvedNavUrls,
  withoutHiddenSections,
} from './nav';
import { publishedEntries } from './drafts';
import { ONLINE_NOTE } from './localPresence';
import type { NavItem } from './site';

// The menu an editor sees before any chapter is derived into it: the leading
// items of `nav.json` — Events, a plain link, then the Global community group:
// a titled Newsletter section above a titled WhatsApp column.
const WHATSAPP_COLUMN: NavItem = {
  label: 'WhatsApp community',
  children: [{ label: 'Join the community', url: '/#community' }],
};
const NEWSLETTER: NavItem = { label: 'Newsletter', url: 'https://example.com/newsletter' };
const NEWSLETTER_SECTION: NavItem = {
  label: 'Newsletter',
  children: [{ label: 'Subscribe', url: 'https://example.com/newsletter' }],
};
const HAND_AUTHORED: NavItem[] = [
  { label: 'Events', url: '/events/' },
  { label: 'Global community', children: [NEWSLETTER_SECTION, WHATSAPP_COLUMN] },
];

/** A chapter as the layout passes it in: `{ slug, ...data }`, the same shape
 *  `index.astro` builds for the "Our chapters" section. */
function chapter(slug: string, city: string, order?: number) {
  return { slug, city, order };
}

/** A raw collection entry, for exercising the draft rule end to end. */
function entry(slug: string, city: string, order?: number, draft?: boolean) {
  return { id: slug, data: { city, order, draft } };
}

describe('chapterNavItems', () => {
  // THE REPRODUCTION TEST. A chapter that exists in the collection must appear
  // in the menu even though nav.json has never heard of it — the drift that
  // leaves a published chapter unreachable from the header.
  it('includes a chapter that nav.json does not list', () => {
    const chapters = [chapter('miami', 'Miami', 6)];

    const items = withChapterGroup(HAND_AUTHORED, chapterNavItems(chapters));
    const group = items.find((i) => i.label === 'Chapters');

    // The lead call to action always closes the dropdown — asserted here as
    // part of the whole `children` array rather than only in its own test, so
    // this reproduction keeps pinning the FULL menu.
    expect(group?.children).toEqual([{ label: 'Miami', url: '/chapters/miami/' }, LEAD_CTA_ITEM]);
  });

  // Menu order must match the "Our chapters" cards exactly, or the two surfaces
  // list the same chapters in different sequences on the same page.
  it('orders by the order field, falling back to city for ties and absent values', () => {
    const chapters = [
      chapter('seattle', 'Seattle', 5),
      chapter('boston-cambridge', 'Boston & Cambridge', 1),
      chapter('zurich', 'Zurich'), // no order — sorts last
      chapter('austin', 'Austin'), // no order — ties with Zurich, city breaks it
      chapter('nyc', 'New York City', 2),
    ];

    expect(chapterNavItems(chapters).map((i) => i.label)).toEqual([
      'Boston & Cambridge',
      'New York City',
      'Seattle',
      'Austin',
      'Zurich',
    ]);
  });

  // The label and the url come from different fields. Building the url from the
  // city would 404 for every chapter whose display name is not its slug.
  it('builds the url from the slug, not the city', () => {
    expect(chapterNavItems([chapter('dc-dmv', 'DC & DMV Area', 4)])).toEqual([
      { label: 'DC & DMV Area', url: '/chapters/dc-dmv/' },
    ]);
  });

  // Production started with an empty chapters collection, so the no-chapters
  // path is a real state, not a hypothetical.
  it('returns no items for no chapters', () => {
    expect(chapterNavItems([])).toEqual([]);
  });
});

describe('draft visibility', () => {
  const entries = [
    entry('london', 'London', 3),
    entry('miami', 'Miami', 6, true),
  ];

  // The rule every other route already applies: drafts are visible under
  // `astro dev` (and therefore the codeyam preview) and absent from the build.
  const derive = (includeDrafts: boolean) =>
    chapterNavItems(
      publishedEntries(entries, includeDrafts).map((c) => ({ slug: c.id, ...c.data })),
    ).map((i) => i.label);

  // A drafted chapter has no published page, so linking to it from the built
  // site would be a menu entry pointing at a 404.
  it('omits a drafted chapter from the production menu', () => {
    expect(derive(false)).toEqual(['London']);
  });

  // The other half of the same rule: an editor previewing a draft needs to see
  // it in the menu, or they cannot check their work before publishing.
  it('shows a drafted chapter while authoring', () => {
    expect(derive(true)).toEqual(['London', 'Miami']);
  });
});

describe('withChapterGroup', () => {
  const chapterItems = [{ label: 'London', url: '/chapters/london' }];

  // Pins today's menu order. Deriving the group is only invisible to visitors if
  // it lands in the same slot the hand-listed group occupied.
  it('inserts the group directly after Events', () => {
    const items = withChapterGroup(HAND_AUTHORED, chapterItems);

    expect(items.map((i) => i.label)).toEqual(['Events', 'Chapters', 'Global community']);
  });

  // The anchor is a plain link, not a dropdown — the slot is found by label
  // alone, so the old Programs dropdown no longer pulls Chapters toward it.
  it('ignores a leftover Programs item when placing the group', () => {
    const items = withChapterGroup(
      [{ label: 'Programs', children: [{ label: 'All events', url: '/events/' }] }, ...HAND_AUTHORED],
      chapterItems,
    );

    expect(items.map((i) => i.label)).toEqual(['Programs', 'Events', 'Chapters', 'Global community']);
  });

  // Events is editable in the CMS, so it can be renamed or deleted. That must
  // degrade to a sensible position rather than throwing or dropping Chapters.
  it('appends the group when there is no Events item', () => {
    const items = withChapterGroup([HAND_AUTHORED[1]], chapterItems);

    expect(items.map((i) => i.label)).toEqual(['Global community', 'Chapters']);
  });

  // An empty dropdown renders as a caret that opens onto nothing, and the CMS
  // serializer collapses it back to a plain link — so omit the group entirely.
  it('omits the group entirely when there are no chapters', () => {
    const items = withChapterGroup(HAND_AUTHORED, []);

    expect(items.map((i) => i.label)).toEqual(['Events', 'Global community']);
    expect(items.find((i) => i.label === 'Chapters')).toBeUndefined();
  });

  // The layout passes the shared `nav.items` singleton straight in; mutating it
  // would corrupt the menu for every later reader in the same process.
  it('does not mutate the caller list', () => {
    const original = [...HAND_AUTHORED];
    withChapterGroup(HAND_AUTHORED, chapterItems);

    expect(HAND_AUTHORED).toEqual(original);
  });

  // Chapters lists places only (feedback, 2026-11-06). The old "Global
  // community" link under the cities moved to its own top-level menu, so the
  // dropdown is the cities followed directly by the lead call to action.
  it('lists only the cities before the lead call to action', () => {
    const items = withChapterGroup(HAND_AUTHORED, chapterItems);
    const group = items.find((i) => i.label === 'Chapters');

    expect(group?.children).toEqual([...chapterItems, LEAD_CTA_ITEM]);
    expect(JSON.stringify(group)).not.toContain('global-community');
  });

  // The one place the menu asks for chapter leads and co-leads. It is LAST,
  // after every city, and marked `cta` so it renders as a call to action rather
  // than as one more city.
  it('closes the dropdown with the lead call to action', () => {
    const items = withChapterGroup(HAND_AUTHORED, chapterItems);
    const group = items.find((i) => i.label === 'Chapters');

    expect(group?.children?.at(-1)).toEqual({
      label: 'Lead or co-lead a chapter →',
      url: '/volunteer/',
      cta: true,
    });
  });

  // The lead call to action must NOT keep an otherwise-empty group alive: a
  // "Chapters" caret with no cities in it is a menu lying about what it
  // contains. The no-chapters rule wins over the always-append rule.
  it('does not resurrect the group for the global entry alone', () => {
    const items = withChapterGroup(HAND_AUTHORED, []);

    expect(items.find((i) => i.label === 'Chapters')).toBeUndefined();
    expect(JSON.stringify(items)).not.toContain('global-community');
    expect(JSON.stringify(items)).not.toContain('/volunteer/');
  });
});

describe('chapterNavItems online note', () => {
  // DC and Seattle are online groups for now. The menu says so under the city,
  // with the globe glyph, so they do not pass for chapters that hold events.
  it('notes a forming city as an online group', () => {
    expect(chapterNavItems([{ slug: 'seattle', city: 'Seattle', status: 'forming' }])).toEqual([
      { label: 'Seattle', url: '/chapters/seattle/', note: ONLINE_NOTE, noteIcon: 'online' },
    ]);
  });

  // An active chapter carries no note at all — the key is absent, not
  // undefined, so the rendered row is exactly the plain link it always was.
  it('leaves an active chapter as a plain link', () => {
    const [item] = chapterNavItems([{ slug: 'nyc', city: 'New York City', status: 'active' }]);

    expect(item).toEqual({ label: 'New York City', url: '/chapters/nyc/' });
    expect('note' in item).toBe(false);
  });

  // No status means active, so an older chapter file with no status field
  // gets no note either.
  it('treats a chapter with no status as active', () => {
    const [item] = chapterNavItems([{ slug: 'london', city: 'London' }]);

    expect(item.note).toBeUndefined();
  });

  // The note survives the group injection — the dropdown is built from these
  // items, so dropping a key there would silently remove the label.
  it('keeps the note inside the injected group', () => {
    const items = withChapterGroup(
      HAND_AUTHORED,
      chapterNavItems([{ slug: 'dc-dmv', city: 'DC and DMV Area', status: 'forming' }]),
    );
    const group = items.find((i) => i.label === 'Chapters');

    expect(group?.children?.[0].note).toBe(ONLINE_NOTE);
  });

  // The label promise the content admin makes: switching a city to active is
  // all it takes to remove the note everywhere.
  it('drops the note once the city is promoted to active', () => {
    const before = chapterNavItems([{ slug: 'seattle', city: 'Seattle', status: 'forming' }]);
    const after = chapterNavItems([{ slug: 'seattle', city: 'Seattle', status: 'active' }]);

    expect(before[0].note).toBe(ONLINE_NOTE);
    expect(after[0].note).toBeUndefined();
  });
});

describe('chapterNavItems status ordering', () => {
  // The menu leads with the cities that actually hold events. A visitor opening
  // Chapters is usually looking for something to attend, and a forming chapter
  // has nothing to attend yet — so it is listed, but listed after.
  it('orders active chapters before forming ones', () => {
    const chapters = [
      { slug: 'dc-dmv', city: 'DC and DMV Area', status: 'forming' },
      { slug: 'nyc', city: 'New York City', status: 'active' },
      { slug: 'seattle', city: 'Seattle / Pacific Northwest', status: 'forming' },
      { slug: 'boston-cambridge', city: 'Boston & Cambridge' },
    ];

    expect(chapterNavItems(chapters).map((i) => i.label)).toEqual([
      'Boston & Cambridge',
      'New York City',
      'DC and DMV Area',
      'Seattle / Pacific Northwest',
    ]);
  });

  // A forming chapter is a real chapter with a real page — it is reordered,
  // never hidden. Dropping it from the menu would strand the alumni who are
  // already in that city's WhatsApp group.
  it('still lists every forming chapter', () => {
    const chapters = [
      { slug: 'dc-dmv', city: 'DC and DMV Area', status: 'forming' },
      { slug: 'seattle', city: 'Seattle / Pacific Northwest', status: 'forming' },
    ];

    expect(chapterNavItems(chapters).map((i) => i.url)).toEqual([
      '/chapters/dc-dmv/',
      '/chapters/seattle/',
    ]);
  });
});

/** A community as the layout passes it in: `{ slug, ...data }`. */
function community(slug: string, name: string, order?: number) {
  return { slug, name, order };
}

describe('communityNavItems', () => {
  // Communities have no `order` in practice, so alphabetical-by-name is the
  // ordering the menu actually uses — the same rule the chapters roster relies
  // on now that its numeric pins are gone.
  it('orders alphabetically by name when nothing is pinned', () => {
    const items = communityNavItems([community('founders', 'Founders'), community('ai', 'AI')]);

    expect(items.map((i) => i.label)).toEqual(['AI', 'Founders']);
  });

  // The pin still wins when an editor sets one, matching chapterNavItems, so the
  // two derivations cannot disagree about what `order` means.
  it('honours an order pin ahead of the unpinned entries', () => {
    const items = communityNavItems([
      community('ai', 'AI'),
      community('founders', 'Founders', 1),
    ]);

    expect(items.map((i) => i.label)).toEqual(['Founders', 'AI']);
  });

  // Label and url come from different fields: building the url from the name
  // would 404 for any community whose display name is not its slug.
  it('builds the url from the slug, not the name', () => {
    expect(communityNavItems([community('ai', 'AI')])).toEqual([
      { label: 'AI', url: '/communities/ai/' },
    ]);
  });

  // Production starts with an empty communities collection, so this is the
  // day-one state, not a hypothetical.
  it('returns no items for no communities', () => {
    expect(communityNavItems([])).toEqual([]);
  });
});

describe('withCommunityItems', () => {
  const communityItems = [{ label: 'Founders', url: '/communities/founders' }];

  // AI, Founders and Investors are groups INSIDE the WhatsApp community, so
  // they nest under its column, after the hand-authored join link — not beside
  // it as peers. The Newsletter section above the column is left alone, and
  // the column is found by its label even though it is not the first child.
  it('nests derived items under the WhatsApp community column', () => {
    const items = withCommunityItems(HAND_AUTHORED, communityItems);
    const group = items.find((i) => i.label === 'Global community');

    expect(group?.children).toEqual([
      NEWSLETTER_SECTION,
      {
        label: 'WhatsApp community',
        children: [
          { label: 'Join the community', url: '/#community' },
          { label: 'Founders', url: '/communities/founders' },
        ],
      },
    ]);
  });

  // An editor can flatten the group in the CMS (no WhatsApp column). The
  // derived items must still reach the header, appended after the authored
  // links the way the group worked before it had columns.
  it('appends derived items after the hand-authored ones when there is no column', () => {
    const flat: NavItem[] = [{ label: 'Global community', children: [NEWSLETTER] }];
    const items = withCommunityItems(flat, communityItems);

    expect(items[0].children).toEqual([NEWSLETTER, ...communityItems]);
  });

  // Merging must not disturb the rest of the menu — the group stays in its slot.
  it('leaves the surrounding menu order untouched', () => {
    const items = withCommunityItems(HAND_AUTHORED, communityItems);

    expect(items.map((i) => i.label)).toEqual(['Events', 'Global community']);
  });

  // Global community is editable in the CMS, so it can be renamed or deleted. A
  // published community must still reach the header rather than vanish.
  it('creates the group when nav.json no longer has one', () => {
    const items = withCommunityItems(
      [{ label: 'Events', url: '/events/' }],
      communityItems,
    );

    expect(items.map((i) => i.label)).toEqual(['Events', 'Global community']);
    expect(items[1].children).toEqual(communityItems);
  });

  // With no communities the authored group is left exactly as the editor wrote
  // it — including the case where there is no group to create.
  it('returns the menu unchanged when there are no communities', () => {
    expect(withCommunityItems(HAND_AUTHORED, [])).toEqual(HAND_AUTHORED);
    expect(withCommunityItems([], [])).toEqual([]);
  });

  // The layout passes the shared `nav.items` singleton straight in. Pushing onto
  // the group's own `children` array would corrupt the menu for every later
  // reader in the same process — the group must be copied, not mutated.
  it('does not mutate the caller list or its groups', () => {
    const original = JSON.parse(JSON.stringify(HAND_AUTHORED));
    withCommunityItems(HAND_AUTHORED, communityItems);

    expect(HAND_AUTHORED).toEqual(original);
  });
});

describe('nestUnderColumn', () => {
  const added: NavItem[] = [{ label: 'AI', url: '/communities/ai/' }];

  // The column exists: the new items go inside it, after its own links, and
  // the siblings either side keep their place.
  it('appends inside the named column after its existing links', () => {
    const result = nestUnderColumn([WHATSAPP_COLUMN, NEWSLETTER], 'WhatsApp community', added);

    expect(result).toEqual([
      { ...WHATSAPP_COLUMN, children: [...WHATSAPP_COLUMN.children!, ...added] },
      NEWSLETTER,
    ]);
  });

  // No column by that name: fall back to a flat append so nothing is dropped.
  it('appends flat when no column has the label', () => {
    expect(nestUnderColumn([NEWSLETTER], 'WhatsApp community', added)).toEqual([NEWSLETTER, ...added]);
  });

  // A plain LINK with the column's label is not a column. Nesting under it
  // would turn a working link into a heading with no url.
  it('does not nest under a same-labelled link that has no children', () => {
    const link: NavItem = { label: 'WhatsApp community', url: '/#community' };

    expect(nestUnderColumn([link], 'WhatsApp community', added)).toEqual([link, ...added]);
  });

  // Only the FIRST matching column takes the items, so a duplicated label in
  // the CMS cannot list the same community twice.
  it('nests under the first matching column only', () => {
    const result = nestUnderColumn([WHATSAPP_COLUMN, WHATSAPP_COLUMN], 'WhatsApp community', added);

    expect(result[0].children).toHaveLength(2);
    expect(result[1]).toEqual(WHATSAPP_COLUMN);
  });

  // An empty group with nothing to add stays empty.
  it('returns an empty list for empty inputs', () => {
    expect(nestUnderColumn([], 'WhatsApp community', [])).toEqual([]);
  });

  // The children come from the shared nav.json singleton; copying, not
  // pushing, keeps every later reader's menu intact.
  it('does not mutate the column it nests into', () => {
    const before = JSON.parse(JSON.stringify(WHATSAPP_COLUMN));
    nestUnderColumn([WHATSAPP_COLUMN], 'WhatsApp community', added);

    expect(WHATSAPP_COLUMN).toEqual(before);
  });
});

describe('hasColumns', () => {
  // Global community is the authored group of titled sections: a Newsletter
  // section above the WhatsApp community column.
  it('is true when any child carries children', () => {
    expect(hasColumns(HAND_AUTHORED[1])).toBe(true);
  });

  // Content hub, About and Get involved are flat lists and render as one column.
  it('is false for a flat dropdown', () => {
    expect(hasColumns({ label: 'Content hub', children: [NEWSLETTER] })).toBe(false);
  });

  // A plain top-level link is not a dropdown at all.
  it('is false for an item with no children', () => {
    expect(hasColumns({ label: 'Events', url: '/events/' })).toBe(false);
  });

  // A child whose `children` is an empty array is still a leaf; an editor
  // emptying a column in the CMS must not leave an untitled column behind.
  it('ignores a child whose children list is empty', () => {
    expect(hasColumns({ label: 'Group', children: [{ label: 'Empty', children: [] }] })).toBe(false);
  });
});

describe('internalNavUrls', () => {
  // The guard is only as good as its reach: menu links live up to three levels
  // deep, and an external link has no local page to resolve against.
  it('collects site-internal urls at every level and skips external ones', () => {
    const items: NavItem[] = [
      { label: 'Programs', children: [{ label: 'All Events', url: '/events' }] },
      {
        label: 'Content Hub',
        children: [
          { label: 'Blog', url: '/blog/welcome' },
          { label: 'Medium', url: 'https://medium.com/harvard-in-tech' },
        ],
      },
      {
        label: 'Membership',
        children: [
          { label: 'About', children: [{ label: 'Mission', url: '/#about' }] },
        ],
      },
    ];

    expect(internalNavUrls(items)).toEqual(['/events', '/blog/welcome', '/#about']);
  });
});

describe('withoutHiddenSections', () => {
  const menu = (): NavItem[] => [
    { label: 'Programs', children: [{ label: 'All Events', url: '/events' }] },
    {
      label: 'Membership',
      children: [
        {
          label: 'About',
          children: [
            { label: 'Mission', url: '/#about' },
            { label: 'Board', url: '/#board' },
          ],
        },
      ],
    },
  ];

  // The headline guarantee: hiding a band takes its menu link with it, so a
  // visitor can never follow a link to a section that is not on the page.
  it('drops a link to a hidden band', () => {
    const [, membership] = withoutHiddenSections(menu(), ['/#board']);
    expect(membership.children![0].children).toEqual([{ label: 'Mission', url: '/#about' }]);
  });

  // Section visibility governs homepage anchors only — a link to /events is a
  // different page and must survive untouched.
  it('leaves links to real pages alone', () => {
    const [programs] = withoutHiddenSections(menu(), ['/#board']);
    expect(programs.children).toEqual([{ label: 'All Events', url: '/events' }]);
  });

  // A group emptied by the removal would render as a caret opening onto nothing
  // — the same thing `withChapterGroup` avoids for an empty chapter list.
  it('drops a dropdown left empty by the removal', () => {
    const pruned = withoutHiddenSections(menu(), ['/#about', '/#board']);
    expect(pruned.map((i) => i.label)).toEqual(['Programs']);
  });

  // The overwhelmingly common case: no hidden bands, so the menu passes through.
  it('returns the menu unchanged when nothing is hidden', () => {
    expect(withoutHiddenSections(menu(), [])).toEqual(menu());
  });

  // The menu is built from nav.json data other call sites read; pruning must copy.
  it('does not mutate the input tree', () => {
    const items = menu();
    withoutHiddenSections(items, ['/#board']);
    expect(items).toEqual(menu());
  });

  // A group that never had children is a plain link the CMS serializer already
  // collapsed; emptiness pruning must not swallow it.
  it('keeps an item that has no children to begin with', () => {
    const items: NavItem[] = [{ label: 'Donate', url: '/donate' }];
    expect(withoutHiddenSections(items, ['/#board'])).toEqual(items);
  });
});

describe('unresolvedNavUrls', () => {
  const known = ['/', '/events', '/blog/welcome'];

  // A fragment is a position on a page, not a separate route — treating it as
  // one would report every anchor link in nav.json as dead.
  it('resolves a fragment against its page', () => {
    expect(unresolvedNavUrls(['/events#webinars'], known)).toEqual([]);
  });

  // Four of the real menu links are bare `/#anchor` jumps into the home page,
  // so this is the most common shape the guard sees.
  it('resolves a bare fragment against the home page', () => {
    expect(unresolvedNavUrls(['/#about'], known)).toEqual([]);
  });

  // The whole point of the guard: a link whose page was drafted, renamed, or
  // deleted must be reported rather than silently shipped.
  it('reports a url with no page behind it', () => {
    expect(unresolvedNavUrls(['/blog/deleted-post'], known)).toEqual([
      '/blog/deleted-post',
    ]);
  });

  // An editor typing `/events/` in the CMS means the same page as `/events`;
  // failing on the slash would be a false alarm they cannot act on.
  it('ignores a trailing slash difference', () => {
    expect(unresolvedNavUrls(['/events/'], known)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Integrity guard over the COMMITTED nav.json and the real content on disk.
// Follows the pattern in `src/data/collections.test.ts`: read the shipped files
// rather than a fixture, so the guard fails when someone drafts, renames, or
// deletes the page a hand-authored menu link points at. `/blog/welcome` — one
// specific post, hard-linked from Content Hub — is the live example this pins.
// ---------------------------------------------------------------------------

const REPO_ROOT = path.resolve(__dirname, '../..');

function isDraft(file: string): boolean {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(file, 'utf-8'));
  return /^draft:\s*true\s*$/m.test(frontmatter?.[1] ?? '');
}

/** Routes from `src/pages`: the static `.astro` files, skipping dynamic
 *  `[slug]` routes and the isolated-component harness. */
function staticRoutes(): string[] {
  const dir = path.join(REPO_ROOT, 'src/pages');
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.astro') && !e.name.includes('['))
    .map((e) => (e.name === 'index.astro' ? '/' : `/${e.name.replace(/\.astro$/, '')}`));
}

/** The published slugs of a collection — the filenames a `[slug]` route turns
 *  into pages, minus the drafts that get no page in the built site. */
function collectionEntries(collection: string): string[] {
  const dir = path.join(REPO_ROOT, 'src/content', collection);
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.md') && !isDraft(path.join(dir, name)))
    .map((name) => name.replace(/\.md$/, ''));
}

/** Routes a `[slug]` page generates from a published collection. */
function collectionRoutes(collection: string, prefix: string): string[] {
  return collectionEntries(collection).map((slug) => `${prefix}/${slug}`);
}

describe('committed nav.json', () => {
  const nav = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, 'src/data/nav.json'), 'utf-8'),
  ) as { items: NavItem[] };

  // Runs against the shipped nav.json and the real content on disk, so it
  // catches the live case: Content Hub points at the single post /blog/welcome.
  it('points every internal link at a page that exists', () => {
    const known = [
      ...staticRoutes(),
      ...collectionRoutes('blog', '/blog'),
      ...collectionRoutes('chapters', '/chapters'),
    ];

    expect(unresolvedNavUrls(internalNavUrls(nav.items), known)).toEqual([]);
  });

  // The duplication this feature removes: chapters are derived from the
  // collection now, so a hand-listed copy in nav.json can only go stale.
  it('no longer hand-lists the chapters', () => {
    expect(nav.items.find((i) => i.label === 'Chapters')).toBeUndefined();
  });

  // Communities are derived too, so the same rule applies: the group keeps its
  // hand-authored WhatsApp and Newsletter links and nothing, at any depth,
  // pointing at a community page.
  it('does not hand-list the communities', () => {
    const group = nav.items.find((i) => i.label === 'Global community');

    expect(group).toBeDefined();
    expect(internalNavUrls([group!]).some((url) => url.startsWith('/communities/'))).toBe(false);
  });

  // The 2026-11-06 feedback: the derived communities belong inside the
  // WhatsApp community, so the committed group must carry that column for them
  // to nest into. The 2026-11-09 feedback put a titled Newsletter section above
  // it, so the menu reads top to bottom in one column.
  it('gives Global community a Newsletter section above the WhatsApp column', () => {
    const group = nav.items.find((i) => i.label === 'Global community');

    expect(group?.children?.map((c) => c.label)).toEqual(['Newsletter', 'WhatsApp community']);
    expect(group?.children?.[1].children?.map((c) => c.url)).toEqual(['/#community']);
  });

  // Every derived link must land on a page too — the derivation is exactly where
  // a slug typo would produce a menu entry with no route behind it.
  it('derives community links that all resolve to a page', () => {
    const communities = collectionEntries('communities').map((slug) => ({
      slug,
      name: slug,
    }));
    const urls = internalNavUrls(communityNavItems(communities));

    expect(urls.length).toBeGreaterThan(0);
    expect(unresolvedNavUrls(urls, collectionRoutes('communities', '/communities'))).toEqual([]);
  });

  // The simplified menu from the 2026-10-02 audit: Events is a plain link and
  // Membership is dissolved into About and Get involved. Chapters is not listed
  // here because the layout injects it after Events at render time.
  it('lists the simplified top-level menu in order', () => {
    expect(nav.items.map((i) => i.label)).toEqual([
      'Events',
      'Global community',
      'Content hub',
      'About',
      'Get involved',
    ]);
  });

  // Events used to be a dropdown holding only All events — a click spent to
  // reveal one choice. As a top-level item it must link straight to the page.
  it('makes Events a plain link to the events page', () => {
    const events = nav.items.find((i) => i.label === 'Events');

    expect(events?.url).toBe('/events/');
    expect(events?.children ?? []).toEqual([]);
  });

  // A dropdown that opens onto one item teaches visitors menus are not worth
  // opening.
  it('has no dropdown holding a single item', () => {
    const singles = nav.items.filter((i) => i.children?.length === 1).map((i) => i.label);

    expect(singles).toEqual([]);
  });

  // Mission once sat three levels deep under Membership, buried in a list.
  // A third level is allowed again only as a TITLED SECTION, which the header
  // stacks in one column: Global community's Newsletter and WhatsApp community
  // sections are the only place that uses it, and nothing may go deeper.
  it('nests a third level only as the Global community sections', () => {
    const columns = nav.items.flatMap((i) => (i.children ?? []).filter((c) => c.children?.length));
    const fourthLevel = columns.flatMap((c) => c.children ?? []).filter((l) => l.children?.length);

    expect(columns.map((c) => c.label)).toEqual(['Newsletter', 'WhatsApp community']);
    expect(fourthLevel).toEqual([]);
  });

  // /donate relaunched on its own (owner, 2026-11-30) while /sponsor stays
  // unlisted (see src/lib/unlistedPages.ts): Get involved is a dropdown of
  // Volunteer and Donate, and no menu item reaches /sponsor.
  it('lists Volunteer and Donate under Get involved, with no sponsorship link', () => {
    const group = nav.items.find((i) => i.label === 'Get involved');
    expect(group?.url).toBeUndefined();
    expect(group?.children?.map((c) => [c.label, c.url])).toEqual([
      ['Volunteer', '/volunteer/'],
      ['Donate', '/donate/'],
    ]);

    expect(JSON.stringify(nav)).not.toContain('/sponsor');
  });

  // The newsletter link must reach the sign-up form everyone else on the site
  // uses, not the LinkedIn newsletter page it pointed at before. It lives under
  // Global community now (feedback, 2026-11-06), and only there.
  it('points Newsletter at the site mailing-list sign-up', () => {
    const settings = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'src/data/settings.json'), 'utf-8'),
    ) as { links: { mailingList: string } };
    const newsletter = nav.items
      .find((i) => i.label === 'Global community')
      ?.children?.find((c) => c.label === 'Newsletter');
    const contentHub = nav.items.find((i) => i.label === 'Content hub');

    expect(newsletter?.children?.map((c) => c.url)).toEqual([settings.links.mailingList]);
    expect(contentHub?.children?.some((c) => c.label === 'Newsletter')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// The committed chapter roster. The menu order is DERIVED from the content, so
// these assert the content, not a fixture: nothing else notices if someone
// re-pins `order` on one chapter and quietly breaks the alphabetical roster.
// ---------------------------------------------------------------------------
describe('committed chapters', () => {
  function frontmatter(collection: string, slug: string): string {
    const file = path.join(REPO_ROOT, 'src/content', collection, `${slug}.md`);
    return /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(file, 'utf-8'))?.[1] ?? '';
  }

  const slugs = collectionEntries('chapters');

  // An `order:` on any chapter sorts it ahead of every unpinned one, so a single
  // re-added pin silently un-alphabetizes the whole menu.
  it('pins no chapter with an order, so the roster sorts alphabetically', () => {
    const pinned = slugs.filter((slug) => /^order:/m.test(frontmatter('chapters', slug)));

    expect(pinned).toEqual([]);
  });

  // The roster the team asked for, in the order a visitor sees it.
  it('lists the six chapters alphabetically by city', () => {
    const chapters = slugs.map((slug) => ({
      slug,
      city: /^city:\s*(.+)$/m.exec(frontmatter('chapters', slug))?.[1].trim() ?? '',
    }));

    expect(chapterNavItems(chapters).map((i) => i.label)).toEqual([
      'Boston & Cambridge',
      'DC and DMV Area',
      'London',
      'New York City',
      'Seattle / Pacific Northwest',
      'SF & Bay Area',
    ]);
  });
});
