import * as fs from 'node:fs';
import { defineCollection, z } from 'astro:content';
import { sitePreviewFields } from '../lib/previewFieldsSchema';
import { glob } from 'astro/loaders';
import type { Loader } from 'astro/loaders';
import { contentRoot } from '../lib/contentRoot';
import { isWhatsAppGroupLink } from '../lib/localPresence';
import { leadSchema } from '../lib/leadSchema';

// A typed content collection is the data layer for a static Astro site:
// markdown files under `<contentRoot>/<collection>/` validated against this
// schema at build time. codeyam's `content-collection` seed adapter writes and
// clears these files per scenario, so the schemas below are also the contract
// the seed data must satisfy. Optional fields exist on purpose — the "missing
// optional frontmatter" scenarios prove an entry without them still renders.
//
// The collections load via the Astro Content Layer `glob` loader so their base
// directory is *redirectable*: normally `src/content`, but during a codeyam
// session `contentRoot()` resolves to a sandbox copy under `.codeyam/tmp/` so
// seeding never touches the committed production markdown. (Legacy
// `type: 'content'` collections were locked to `src/content` and could not be
// pointed elsewhere — that is the bug this migration fixes.)
const root = contentRoot();

/**
 * The loader every collection below uses: Astro's `glob`, wrapped to clear the
 * collection's stored entries when its directory has no markdown left.
 *
 * The wrapper exists because Astro's glob loader returns EARLY on an empty
 * directory — before the line that deletes the entries it did not just re-read:
 *
 *     if (exists && files.length === 0) { logger.warn('No files found…'); return }
 *     …
 *     untouchedEntries.forEach((id) => store.delete(id))
 *       — node_modules/astro/dist/content/loaders/glob.js
 *
 * Harmless for a collection that is always populated. Not harmless here: every
 * scenario re-initialises the sandbox from production before writing its own
 * seed, so a collection one scenario filled (`donors`) is EMPTY for the next
 * one — and the stale entries would survive into it, leaking one scenario's
 * data into another's page. Clearing first makes "no files" mean "no entries",
 * which is what an empty directory has always meant everywhere else.
 *
 * `store.clear()` is scoped to the one collection being loaded, so this can
 * never touch another's data.
 */
function collectionGlob(collection: string): Loader {
  const dir = `${root}/${collection}`;
  const inner = glob({ pattern: '**/*.md', base: dir });

  return {
    ...inner,
    load: async (context) => {
      // A one-off build (no watcher) has nothing to load from a folder that does
      // not exist — e.g. `siteClock`, which only a codeyam sandbox ever seeds —
      // and Astro would warn about it. In dev keep loading so the watcher still
      // notices the folder if a scenario creates it later.
      if (!context.watcher && !fs.existsSync(dir)) {
        context.store.clear();
        return;
      }
      const hasMarkdown =
        fs.existsSync(dir) && fs.readdirSync(dir).some((file) => /\.mdx?$/.test(file));
      if (!hasMarkdown) context.store.clear();
      return inner.load(context);
    },
  };
}

// Every collection carries an optional `draft` flag, because the CMS renders a
// Draft toggle on all of them. Absent means published, so no existing entry
// needs migrating and the toggle's "off" state is simply the missing key (the
// CMS only ever writes `draft: true`). Declaring it here is what makes the flag
// survive validation at all — a zod object silently strips keys it does not
// know about, which is why ticking Draft used to do nothing. Routes, not this
// schema, decide visibility: see `publishedEntries` in `src/lib/drafts.ts`.
//
// The five collections with a PER-ENTRY ROUTE additionally spread
// `...sitePreviewFields` (`previewOf`, `previewCreatedAt`, `previewLock`), which
// is what lets the CMS mint a preview link for them. That is the package's
// `previewFields` with the timestamp widened to accept what the CMS actually
// writes — see `src/lib/previewFieldsSchema.ts` for the upstream bug it works
// around and when to delete it. The same zod-strips-unknown-
// keys rule applies: without the spread the marker never reaches `entry.data`,
// every preview filter sees an ordinary page, and the feature fails silently in
// the worst possible direction — an unlisted draft rendered as a live page.
//
// Only those five, and that is a real boundary rather than an oversight. A
// preview link works by building the cloned entry at its own URL, so a
// collection with no per-entry route (`stats`, `pillars`, `heroSlides` — they
// render as sections of a page someone else owns) has nowhere for the link to
// point. Adding a route is what would make one eligible, not adding the fields.

// Blog posts. `coverImage`/`summary` are optional so a minimal post renders.
// `metaTitle`/`metaDescription`/`ogImage` are per-page SEO overrides (fall back
// to the post's own fields, then site defaults); `embedUrl`/`embedHtml` drop a
// third-party embed after the post body. All optional — a post without them
// renders unchanged.
const blog = defineCollection({
  loader: collectionGlob('blog'),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string().optional(),
    coverImage: z.string().optional(),
    // Groups a post into a named series. The only value today is `webinars`,
    // which is what puts a post on /webinars — the 2020 recordings came back as
    // ordinary blog posts rather than a collection of their own, so they reuse
    // this schema, the per-post route and the embed field, and gain one page
    // that lists them.
    series: z.string().optional(),
    metaTitle: z.string().optional(),
    metaDescription: z.string().optional(),
    ogImage: z.string().optional(),
    embedUrl: z.string().optional(),
    embedHtml: z.string().optional(),
    draft: z.boolean().optional(),
    ...sitePreviewFields,
  }),
});

// Free-form site pages (About, chapter pages, etc.). `order` sorts them in a
// nav or index; the markdown body is the page content.
const pages = defineCollection({
  loader: collectionGlob('pages'),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    order: z.number().optional(),
    // Per-page SEO overrides + optional embed, matching the blog collection so
    // the same CMS fields apply once a `pages` route renders these entries.
    metaTitle: z.string().optional(),
    metaDescription: z.string().optional(),
    ogImage: z.string().optional(),
    embedUrl: z.string().optional(),
    embedHtml: z.string().optional(),
    draft: z.boolean().optional(),
    ...sitePreviewFields,
  }),
});

// Team / board members. `photo` and `bio` are optional so a name-and-role-only
// entry still renders; `order` controls display order. `retired` takes a former
// member off the public Board of Directors — absent means shown, so every
// current member (and anyone whose box the CMS left out) stays visible.
const team = defineCollection({
  loader: collectionGlob('team'),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    photo: z.string().optional(),
    bio: z.string().optional(),
    order: z.number().optional(),
    // `retired: true` hides a former board member without deleting the entry.
    // Ticked is the exception on purpose: the CMS omits an unticked checkbox on
    // save, so the safe reading of "absent" has to be "still on the board".
    retired: z.boolean().optional(),
    draft: z.boolean().optional(),
  }),
});

// Upcoming / past events. `link` points at an external registration page;
// `location` and `description` are optional for a bare save-the-date. `chapter`
// is the slug/id of the regional chapter this event belongs to — optional so a
// non-chapter event (e.g. the Cambridge panel) still validates and simply
// appears on no chapter page.
//
// `communities` exists because one tag could not express the real case. A
// Founders co-working day in London belongs to BOTH the London chapter and the
// Founders community, and with a single `chapter` box the editor had to pick a
// winner — the event disappeared from whichever page lost. The place tag stays
// where it is and the group tags are a list beside it, so nothing an editor
// already typed has to change.
const events = defineCollection({
  loader: collectionGlob('events'),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    location: z.string().optional(),
    description: z.string().optional(),
    link: z.string().optional(),
    // The event's cover — for an imported event, Luma's own cover URL. Shown
    // as the square image at the top of every event card; an event without
    // one gets the branded stand-in so a grid of cards keeps one shape.
    coverImage: z.string().optional(),
    chapter: z.string().optional(),
    communities: z.array(z.string()).optional(),
    draft: z.boolean().optional(),
  }),
});

// Regional chapters (SF & Bay Area, New York City, London, Boston & Cambridge,
// and the forming DC and Seattle). One markdown file per city under
// `<contentRoot>/chapters/`, rendered at `/chapters/<slug>` and linked from the
// nav Chapters dropdown. `leads` (lead profiles, see `leadSchema`) and `links` (city-specific
// signup / social URLs) are optional so a chapter with no leads still renders;
// the markdown body is the longer "about this chapter" copy.
//
// `status` is what lets a city with alumni but no organizer stay on the site
// honestly: a `forming` chapter keeps its URL, its nav entry and its event tags
// and simply asks for a lead instead of naming one. Promoting it is flipping
// this one select — see `src/lib/localPresence.ts` for the full rule.
const chapters = defineCollection({
  loader: collectionGlob('chapters'),
  schema: z.object({
    city: z.string(),
    status: z.enum(['active', 'forming']).optional(),
    // The Google Form that gates the local WhatsApp group. The refine is the
    // point of the field: pasting the group's own invite here would publish an
    // un-revocable link that skips alumni verification, so the schema refuses
    // it at edit time and `joinCtas` refuses it again at render.
    whatsappFormUrl: z
      .string()
      .optional()
      .refine((u) => !isWhatsAppGroupLink(u), {
        message: 'Link the Google Form, not the WhatsApp group itself.',
      }),
    callouts: z
      .array(z.object({ title: z.string(), text: z.string().optional() }))
      .optional(),
    region: z.string().optional(),
    blurb: z.string().optional(),
    // Full-bleed city header (mirrors the live harvardintech.com chapter pages):
    // `heroImage` is the background photo, `tagline` the subtitle beneath the
    // "HARVARD IN TECH <CITY>" title. All optional → a chapter without them
    // falls back to the centered header.
    heroImage: z.string().optional(),
    // A banner photo under a licence that requires credit (CC BY) names its
    // author here, shown small in the banner's corner and linked to the
    // photo's source page. Unsplash and own-event photos leave it blank.
    heroCredit: z.string().optional(),
    heroCreditUrl: z.string().optional(),
    tagline: z.string().optional(),
    // This chapter's OWN event photos, curated in /admin. The "Photos from
    // <city>" gallery shows exactly when this list is non-empty; absent or
    // empty → no gallery. There is deliberately no on/off checkbox: the CMS
    // drops an unticked box on save, so a `showGallery` flag could not hold a
    // `false`, and a flag that disagreed with the photos failed the deploy.
    //
    // `caption` is editorial ("Spring mixer at Cornell Tech") and is what makes
    // the lightbox worth opening. Alt text deliberately does NOT live here:
    // `altFor` resolves it from `media.json`, which is the site's single source
    // for alt, and a second field would be a competing one that drifts.
    photos: z
      .array(z.object({ image: z.string(), caption: z.string().optional() }))
      .optional(),
    // One photo shown whole, with its caption, under the chapter's about text —
    // for a picture worth seeing uncovered. A busy group shot fought the page
    // name as the banner (owner, 2026-11-13: Boston's Alumni Day photo), so
    // this is its place instead. Two flat fields rather than an object so the
    // CMS edits them like any other. Blank image → nothing renders.
    featuredImage: z.string().optional(),
    featuredCaption: z.string().optional(),
    // Per-chapter "Connect With Us" email; absent → fall back to the global
    // settings contact email.
    contactEmail: z.string().optional(),
    leads: z.array(leadSchema).optional(),
    // A line under the leads block, for what a list of names cannot say —
    // "We're looking for a co-lead". Absent → nothing extra renders.
    leadsNote: z.string().optional(),
    links: z
      .array(z.object({ label: z.string(), url: z.string() }))
      .optional(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
    ...sitePreviewFields,
  }),
});

// Interest-based communities (Founders, AI) — the non-geographic counterpart to
// a chapter. One markdown file per community under `<contentRoot>/communities/`,
// rendered at `/communities/<slug>` and derived into the nav Communities group
// beside the hand-authored WhatsApp link.
//
// Deliberately the chapter schema with `name` in place of `city`: a community
// has no location, but the FIELDS are the same — hero, tagline, leads, links,
// gallery toggle, per-community contact email — so an editor who has filled in
// one form already knows the other.
//
// What is NOT the same any more is the page. A community renders through
// `CommunityPage.astro`, not the chapter page, because the two lead with
// different things: a chapter leads with a place and its calendar, a community
// leads with what it actually does. `callouts` is how it says that before it
// has any events, and `whatsappFormUrl` is its primary call to action rather
// than an afterthought below the fold.
//
// Events reach a community two ways: the `chapter` tag (which always worked,
// since ids are unique across both collections) or the newer `communities`
// list, which is what lets one London Founders co-working day sit on the London
// chapter page AND here without either tag having to win.
const communities = defineCollection({
  loader: collectionGlob('communities'),
  schema: z.object({
    name: z.string(),
    // The spelled-out name for the page's big headings — "Artificial
    // Intelligence (AI)" — where a bare acronym reads as jargon. The nav, the
    // tab title and running text keep the short `name`. Absent → `name`.
    fullName: z.string().optional(),
    // Same rule, same reason as the chapters field above: the form, never the
    // group. See `isWhatsAppGroupLink`.
    whatsappFormUrl: z
      .string()
      .optional()
      .refine((u) => !isWhatsAppGroupLink(u), {
        message: 'Link the Google Form, not the WhatsApp group itself.',
      }),
    // The line under the join band's heading, for a community whose joining
    // takes more than the form. Absent → JoinWhatsAppCta's default.
    joinBlurb: z.string().optional(),
    callouts: z
      .array(z.object({ title: z.string(), text: z.string().optional() }))
      .optional(),
    blurb: z.string().optional(),
    heroImage: z.string().optional(),
    // Same as the chapters field: credit for a banner photo whose licence
    // requires it (CC BY / BY-SA), shown small in the banner's corner.
    heroCredit: z.string().optional(),
    heroCreditUrl: z.string().optional(),
    // Which part of a wide banner photo stays in frame when a narrow screen
    // crops it (CSS object-position, e.g. "82% center"). Absent → centred.
    heroImagePosition: z.string().optional(),
    tagline: z.string().optional(),
    contactEmail: z.string().optional(),
    leads: z.array(leadSchema).optional(),
    links: z
      .array(z.object({ label: z.string(), url: z.string() }))
      .optional(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
    ...sitePreviewFields,
  }),
});

// Open volunteer projects, rendered as the grid on /volunteer. Everything but
// the title is optional so an organizer can post a project the moment it opens
// and fill in the thumbnail/commitment later. `closed: true` retires a project
// without deleting its record (absent → shown, matching the `team` convention).
// Ticked is the exception because the CMS omits an unticked checkbox on save:
// an opt-out `active: false` could never survive an edit.
const projects = defineCollection({
  loader: collectionGlob('projects'),
  schema: z.object({
    title: z.string(),
    blurb: z.string().optional(),
    image: z.string().optional(),
    // Slug of the chapter a city role belongs to (`london`, `nyc`, …). It only
    // picks the backdrop photo: a role with no `image` borrows that chapter's
    // `heroImage`. Free text like events' `chapter`; an unknown slug falls back
    // to the shared site photo rather than failing the build.
    chapter: z.string().optional(),
    applyUrl: z.string().optional(),
    commitment: z.string().optional(),
    // DISPLAY ONLY. These format into a range on the card and the detail page
    // header; they never decide whether a project appears. Do not add date
    // filtering here on the assumption it was forgotten: this is a static
    // build, so a date-expired project would linger until the next deploy and
    // then vanish without anyone touching the CMS. `closed` is the one toggle
    // that retires a project, and it takes effect on publish.
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    order: z.number().optional(),
    closed: z.boolean().optional(),
    draft: z.boolean().optional(),
    ...sitePreviewFields,
  }),
});

// Organizations supporting Harvard Alumni in Tech, shown on the /sponsor wall.
//
// `tier` groups the wall by partnership level and holds the `id` of a level in
// `sponsorPage.json` — free text here rather than an enum, because the levels
// are editable copy and a schema enum would make renaming a level a code change.
//
// `placeholder: true` marks an ILLUSTRATIVE entry. The wall then renders an
// explicit "example, not actual sponsors" notice, so a page carrying sample
// entries can never be mistaken for a live sponsor list — which is the whole
// reason sample entries are allowed to ship at all. A real sponsor omits it.
const sponsors = defineCollection({
  loader: collectionGlob('sponsors'),
  schema: z.object({
    name: z.string(),
    tier: z.string().optional(),
    logo: z.string().optional(),
    url: z.string().optional(),
    placeholder: z.boolean().optional(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
  }),
});

// Member quotes for the Momentum Fund campaign page (/donate). Production
// starts with none — the testimonials band renders nothing at all when the
// collection is empty, so the page reads as finished before any quotes exist.
const testimonials = defineCollection({
  loader: collectionGlob('testimonials'),
  schema: z.object({
    quote: z.string(),
    name: z.string(),
    role: z.string().optional(),
    // The line above the role in the cite block — the member's connection to
    // Harvard ("Harvard Extension School Alumni · Class of 2023"), which is a
    // different fact from what they DO for the community and is why it is a
    // second field rather than more text crammed into `role`.
    affiliation: z.string().optional(),
    // A photo of the event this quote came out of, shown beside the quote with
    // `eventCaption` in a bar beneath it. Distinct from `photo`, which is the
    // member's own portrait: absent `eventPhoto` drops the photo column and
    // leaves the quote full-width, so a quote with no picture is a normal state.
    eventPhoto: z.string().optional(),
    eventCaption: z.string().optional(),
    photo: z.string().optional(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
  }),
});

// People who gave to the Momentum Fund, listed on the /donate recognition wall.
// Production starts with none — the wall renders its invitation state until the
// first gift is recorded, the same way the sponsor wall and the volunteer grid do.
//
// `tier` holds the `id` of a giving level in `donatePage.json` — free text here
// rather than an enum for the same reason the sponsor `tier` is: the levels are
// editable copy, and an enum would make renaming one a code change. An unmatched
// or blank tier collects under a trailing group rather than dropping the donor.
//
// `founding` is a BADGE, not a tier. Founding donors are recognized separately
// from how much they gave, so the flag renders the mark on whichever giving level
// the donor sits in instead of forcing them into a level that misstates the gift.
//
// `anonymous` is the one field here that cannot be got wrong twice: it renders
// "Anonymous donor" on the site while the entry keeps the real name for the
// team's records, and it suppresses `url` so the donor is not identifiable
// through their own link. Publishing a name someone asked to withhold is not
// fixable by a later edit, so it is schema, not convention.
const donors = defineCollection({
  loader: collectionGlob('donors'),
  schema: z.object({
    name: z.string(),
    tier: z.string().optional(),
    founding: z.boolean().optional(),
    anonymous: z.boolean().optional(),
    note: z.string().optional(),
    // The affiliation fields The Momentum Network draws a supporter node from:
    // the school and class year its selected-node panel prints, and the location
    // its "find your place in the network" search filters on.
    //
    // `school` is free text HERE and a select in the CMS — the same "permissive
    // on purpose" treatment `kind` and `layout` get on `momentumSections` above,
    // and for the same reason: a value that predates an option, or arrives from a
    // hand-edited file or a scenario seed, must not turn a typo into a build
    // failure. `resolveSchool` in `src/lib/donors.ts` validates instead, matching
    // case-insensitively and returning nothing for an unrecognized value.
    // `location` stays free text everywhere — supporters are global and the set
    // is open-ended, so there is no list a dropdown could offer.
    school: z.string().optional(),
    gradYear: z.number().optional(),
    location: z.string().optional(),
    // The supporter's OWN words on why they gave. Deliberately NOT `note`, which
    // is above and reads almost the same: `note` is "their words, or ours about
    // them" and is written by whoever maintains the wall, whereas the share badge
    // must drop this line entirely when the SUPPORTER did not submit one. A field
    // with two possible authors cannot answer "did they submit one?", so
    // conflating the two would make that rule unimplementable.
    why: z.string().optional(),
    url: z.string().optional(),
    photo: z.string().optional(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
  }),
});

// The reorderable middle of the Momentum Fund campaign page (/donate). Each
// entry is one section; `order` is how an editor moves a section up or down and
// `draft` is how they hide one without deleting it. The hero and the closing CTA
// are deliberately NOT sections — a page whose hero could be dragged to the
// bottom is a page an editor can break, and the campaign's ask-at-the-end shape
// is a design decision rather than an editorial one.
//
// `kind` selects the renderer. `narrative` sections carry their own title, body,
// and photo; `accomplishments`, `pillars`, `testimonials`, and `stats` are SLOTS
// whose card data still lives in `donatePage.json` — modelling those as markdown
// would trade a tailored design for editability nobody asked for.
//
// `kind` and `layout` are free text here rather than schema enums. The CMS now
// DOES render them as select controls (`src/data/collections.json`, kept in step
// with the code lists by `src/lib/selectOptions.test.ts`), so an editor picks
// from a dropdown — but the schema stays permissive on purpose: a value that
// predates an option, or arrives from a hand-edited file or a scenario seed,
// must not turn a typo into a build failure. `src/lib/momentumSections.ts`
// validates instead: an unknown `kind` is dropped with a warning, an unknown
// `layout` falls back to text-only.
const momentumSections = defineCollection({
  loader: collectionGlob('momentumSections'),
  schema: z.object({
    kind: z.string(),
    title: z.string().optional(),
    // The uppercase eyebrow above the heading. Unlike `layout`, `image` and
    // `widgetId` below — each of which belongs to exactly one kind — this
    // applies to EVERY kind, because the campaign design puts a kicker over
    // every band on the page. Blank draws nothing, which is how every band
    // rendered before the field existed.
    kicker: z.string().optional(),
    layout: z.string().optional(),
    image: z.string().optional(),
    // The Givebutter widget id, for `goal-meter` sections only — the same
    // kind-specific treatment `layout` and `image` get for narratives. It lives
    // on the section rather than on `donatePage.json` because it belongs to the
    // band that renders it: a page with no meter has no use for the field, and a
    // second meter needs no new singleton key.
    widgetId: z.string().optional(),
    // The goal-meter band's optional link out to the campaign page itself, drawn
    // on the same row as the heading. Both blank is the band as it renders
    // today; a label with no url draws nothing at all, since a link that goes
    // nowhere is worse than no link.
    linkLabel: z.string().optional(),
    linkUrl: z.string().optional(),
    // The goal-meter's hand-entered figures, used ONLY when no `widgetId` is
    // set — a configured Givebutter widget reports the real total and wins. See
    // the `raised` doc comment in `GoalMeter.astro` for why these are free text,
    // and for the cost they carry: a figure typed here is a figure somebody has
    // to keep current, which is exactly what the widget exists to avoid.
    raised: z.string().optional(),
    goal: z.string().optional(),
    percent: z.number().optional(),
    // Renders a giving button under a `pillars` band. Blank renders none, which
    // is every band that does not explicitly ask for one — a page with a CTA
    // after every section reads as nagging rather than inviting.
    ctaLabel: z.string().optional(),
    // How that button is drawn: `primary` (solid crimson pill, the default) or
    // `secondary` (outline pill), so adjacent bands never stack two solid asks.
    ctaStyle: z.string().optional(),
    // `narrative` sections only: show the full Givebutter donation form beside
    // the prose (the apexforyouth.org/donate pattern), in place of the band's
    // giving button and photo. The form id is the site-wide
    // `givebutterDonateWidgetId`, so one form is configured once; while it, the
    // account id, or the donation link is blank the band keeps its button.
    donateForm: z.boolean().optional(),
    // The one-line eyebrow above that form. Blank falls back to "Donate to
    // Harvard Alumni in Tech" (`donateFormKicker`), so the form never stacks
    // under the copy on a phone without a label of its own.
    donateFormKicker: z.string().optional(),
    // Which set of cards a SLOT band shows. Free text for the same reason `kind`
    // and `layout` are: groups are invented by an editor as they split a band, so
    // there is no fixed list a select could offer. Blank matches the cards that
    // are themselves ungrouped, which is the page exactly as it renders today —
    // so this ships with no content migration. `src/lib/sectionGroups.ts`
    // validates: a group matching no card renders an empty band and logs an
    // advisory rather than failing the build or falling back to every card.
    group: z.string().optional(),
    order: z.number().optional(),
    comingSoon: z.boolean().optional(),
    draft: z.boolean().optional(),
    // Without these, zod strips `previewOf` and a CMS preview of a section is
    // listed on the live page as an ordinary band. See
    // `src/lib/previewSchemaCoverage.test.ts`.
    ...sitePreviewFields,
  }),
});

// The homepage's reorderable bands — `momentumSections` applied to the landing
// page. One entry per band, `kind` selecting the component, `order` moving it up
// or down. See `src/lib/homeSections.ts` for the kinds and the visibility rule.
//
// `comingSoon` is the third state between shown and hidden, and it is a second
// BOOLEAN rather than a three-valued field on purpose: the CMS's field types stop
// at text/number/textarea/date/image/boolean/list, so a tri-state would have to be
// free text an editor types exactly right. Two toggles give the same three
// outcomes through controls the editor actually renders, and `draft` keeps meaning
// what it means on every other collection. Absent means shown, so a band nobody
// has touched needs no migration.
const homeSections = defineCollection({
  loader: collectionGlob('homeSections'),
  schema: z.object({
    kind: z.string(),
    // The band's heading, AND the heading the coming-soon placeholder
    // announces. Blank falls back to a label derived from `kind`, so a band
    // held back before anyone named it still reads as deliberate rather than
    // blank — and a band whose copy nobody has edited keeps the heading its
    // component was shipped with.
    title: z.string().optional(),
    // The eyebrow above the heading and the sentence under it. Same pattern as
    // `momentumSections.kicker`, and optional for the same reason: every band
    // ships with copy of its own, so an absent field means "keep what the
    // component says" rather than "render nothing".
    kicker: z.string().optional(),
    intro: z.string().optional(),
    order: z.number().optional(),
    comingSoon: z.boolean().optional(),
    draft: z.boolean().optional(),
  }),
});

// Slides of the homepage hero carousel. Migrated out of `HeroCarousel.astro`'s
// prop defaults, which were the live content because `index.astro` rendered the
// carousel with no props — so the most prominent copy on the site was the one
// thing no editor could reach. An empty collection falls back to those same
// defaults, so the hero is never blank.
const heroSlides = defineCollection({
  loader: collectionGlob('heroSlides'),
  schema: z.object({
    title: z.string(),
    kicker: z.string().optional(),
    lede: z.string().optional(),
    image: z.string().optional(),
    // Up to two buttons. `variant: 'out'` is the outlined style; anything else
    // renders solid, so a blank or mistyped variant degrades to a button that
    // still works.
    ctas: z
      .array(z.object({ label: z.string(), url: z.string(), variant: z.string().optional() }))
      .optional(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
  }),
});

// Figures in the homepage stat strip under the hero. Migrated off `homeStats` in
// `settings.json`, which held the real numbers but had no input in the CMS: the
// package renders five scalar settings fields and round-trips every other key
// untouched, so the figures were editable data nobody could edit.
const stats = defineCollection({
  loader: collectionGlob('stats'),
  schema: z.object({
    value: z.string(),
    label: z.string(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
  }),
});

// Cards in the Momentum Fund's "What we've accomplished so far" band. Migrated
// out of `donatePage.json`, which the CMS does not model at all. The
// `momentumSections` entry of kind `accomplishments` still positions the band;
// these entries are now its content.
// The card copy is `description` rather than `body` because `body` is a RESERVED
// field id in the CMS registry (`RESERVED_FIELD_IDS` in the package's
// `collectionRegistry`) — it belongs to the markdown-body machinery, and a custom
// field claiming it is dropped from the editor without comment. The same applies
// to `pillars` below.
const accomplishments = defineCollection({
  loader: collectionGlob('accomplishments'),
  schema: z.object({
    value: z.string(),
    label: z.string(),
    description: z.string().optional(),
    // Which band this card belongs to — the card side of the section's `group`.
    // Blank belongs to the ungrouped band, so every card that predates this field
    // keeps rendering where it always did.
    group: z.string().optional(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
  }),
});

// Cards in the Momentum Fund's "What Your Gift Powers" band, also migrated out of
// `donatePage.json`. The cards carry NO icon field: the campaign design numbers
// them 01 / 02 / 03 from their position in the band, which `GiftPillars` derives
// at render time. Keeping the field while nothing drew it would have left an
// editor a control that silently does nothing. A card with no
// `linkLabel`/`linkUrl` renders as plain copy.
const pillars = defineCollection({
  loader: collectionGlob('pillars'),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    linkLabel: z.string().optional(),
    linkUrl: z.string().optional(),
    // What this line costs, printed beside it in the `list` layout — "$4,000",
    // "$12k/yr", "Funded". FREE TEXT and a string, not a number, for two
    // reasons: the figures are ranges and annualised as often as they are exact
    // ("$8–12k a year"), and a number field would force a currency and a
    // formatter onto values that are really editorial copy. The grid layout
    // ignores it, so adding one to an ungrouped card changes nothing.
    amount: z.string().optional(),
    // Up to three photos under the card's copy, in the arrangement the board's
    // fundraising doc used as its reference (one wide frame over two smaller
    // ones), with `photoCaption` centred beneath. Objects with an `image` key,
    // matching the chapters `photos` list, so the CMS renders it as an image
    // list. The `list` layout ignores both fields; no photos renders the card
    // exactly as it was.
    photos: z.array(z.object({ image: z.string() })).optional(),
    photoCaption: z.string().optional(),
    // Which band this card belongs to. See `accomplishments` above and
    // `src/lib/sectionGroups.ts` for the matching rule.
    group: z.string().optional(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
  }),
});

// Per-page settings that are neither prose nor a repeating card: the handful of
// scalars an editor has to be able to change on a specific page. One entry per
// page, `id` naming the page (`donate`).
//
// This exists because the CMS models exactly two JSON singletons — `settings.json`
// and `nav.json` — and renders five scalar settings fields. `donatePage.json` is
// invisible to it, which left `donateUrl` reachable only by editing JSON in the
// repo. That is the one field that must be changeable the DAY a giving platform
// is chosen, and `resolveGiveHref` was already written to switch every giving
// button on it, so the only thing missing was somewhere an editor could type it.
const pageCopy = defineCollection({
  loader: collectionGlob('pageCopy'),
  schema: z.object({
    title: z.string(),
    // Real donation-platform URL for the /donate page. Blank keeps every giving
    // button on the mailto fallback — see `resolveGiveHref` in `src/lib/giving.ts`.
    donateUrl: z.string().optional(),
    // The campaign page's FIXED FRAME: the hero above the reorderable sections
    // and the closing ask below them. Editable copy, still not a section — a
    // page whose hero could be dragged to the bottom is a page an editor can
    // break, so these stay out of `momentumSections` by design.
    //
    // `heroHeadlineNamed` carries a `{name}` placeholder the browser fills from
    // `?name=` on the campaign link; `heroHeadlineGeneric` is what everyone else
    // (and every no-JS visitor) sees. Both are here so an editor rewriting the
    // campaign's headline changes BOTH forms in one place — editing only the
    // named one would leave the public audience on the old wording.
    heroHeadlineNamed: z.string().optional(),
    heroHeadlineGeneric: z.string().optional(),
    // The uppercase eyebrow above the hero headline, naming the campaign. The
    // frame's counterpart to a section's `kicker` — the hero is deliberately not
    // a section, so it needs its own field rather than borrowing one.
    heroKicker: z.string().optional(),
    // May link one phrase with markdown — `([details](#fiscal-sponsorship))` —
    // rendered as text segments, never as HTML.
    heroSubhead: z.string().optional(),
    heroImage: z.string().optional(),
    // The hero's big giving button (falls back to `ctaLabel`) and the smaller
    // "Learn More" text link beside it, which jumps to the mission band.
    heroCtaLabel: z.string().optional(),
    heroLearnMoreLabel: z.string().optional(),
    // The note after the closing ask, and the target of the hero's "(details)"
    // link. The body may link a phrase with markdown, like `heroSubhead`.
    fiscalSponsorshipTitle: z.string().optional(),
    fiscalSponsorshipBody: z.string().optional(),
    // The fiscal sponsor's "Powered by Do Good" badge under that note, and where
    // it links (their Partner Toolkit requires the link to dogoodnaas.com).
    // Blank image shows no badge.
    fiscalSponsorshipBadge: z.string().optional(),
    fiscalSponsorshipBadgeHref: z.string().optional(),
    // The hero's optional MOVING backdrop: a path like `/videos/momentum.mp4`
    // for a file committed under `public/videos/`. Blank leaves the hero exactly
    // as `heroImage` renders it today.
    //
    // `heroImage` does not step aside when this is set — it becomes the video's
    // poster frame AND stays as the section's CSS background. That is what makes
    // every way the video can fail to play (a 404, a browser refusing autoplay,
    // a visitor on `prefers-reduced-motion`) degrade to the current page instead
    // of a black rectangle, with no JavaScript on any of those paths.
    heroVideo: z.string().optional(),
    // Givebutter donation-form widget id for the hero (the board doc asked for
    // a donate widget at the top, like apexforyouth.org/donate). Blank, or no
    // Givebutter account id in Site settings, leaves the hero as it is.
    heroDonateWidgetId: z.string().optional(),
    // The closing ask at the bottom of the page.
    ctaKicker: z.string().optional(),
    ctaTitle: z.string().optional(),
    // Splits on blank lines into paragraphs, so the closing ask's two sentences
    // need one field rather than two — an editor writing a third paragraph does
    // not need a schema change to get it.
    ctaBody: z.string().optional(),
    // The photo beside the closing copy. Blank collapses the band to copy alone
    // rather than leaving a hole, so the picture is genuinely optional.
    ctaImage: z.string().optional(),
    // The uppercase line beneath the closing button. Distinct from `ctaBody`:
    // this is the campaign's sign-off phrase, not prose, and it is styled as
    // such wherever it appears.
    ctaTagline: z.string().optional(),
    // The closing ask's second button, beside the giving one, linking to
    // /volunteer. Blank keeps the committed "Other ways to help".
    ctaOtherWaysLabel: z.string().optional(),
    // The giving button's label — ONE field, not one per band. The same text is
    // rendered on the hero button, the donor wall's button, and the closing
    // one, because they are the same ask in three places; splitting it per band
    // would let an editor change "Make a Gift" in one spot and leave the page
    // contradicting itself further down.
    ctaLabel: z.string().optional(),
    // The campaign's own name, rendered as the browser tab title, in the share
    // badge, and in the closing band. It reached production as a `donatePage.json`
    // key with no editor, so renaming the campaign was a developer's job on a
    // page whose entire purpose is the campaign.
    campaignName: z.string().optional(),
    // The three figures above the narrative. A repeating pair rather than six
    // flat fields, so a fourth figure is an editor's decision instead of a
    // schema change.
    //
    // Deliberately NOT the `stats` collection beside it: that collection is the
    // HOMEPAGE's figures, and pointing both pages at one list would make editing
    // the campaign's numbers silently rewrite the homepage. The card bands on
    // this page (`accomplishments`, `pillars`) earned their own collections
    // because sections select them by `group`; these are fixed to the one band
    // and belong with the page they frame.
    stats: z
      .array(z.object({ value: z.string(), label: z.string() }))
      .optional(),
    // What the donor wall says before the first gift clears. It is the state a
    // prospective first donor is looking at, which is exactly why it should not
    // have needed a developer to reword.
    donorsEmptyMessage: z.string().optional(),
    // The recognition tiers the donor wall groups names under.
    //
    // `id` is STRUCTURAL, not copy: each donor's `tier` field holds one of these
    // ids, so renaming an id silently drops every donor who pointed at the old
    // one out of the wall. `name` and `description` are the copy, and rewriting
    // either is safe. The editor hint says so, because nothing about the form
    // otherwise distinguishes the one field that can break the page from the two
    // beside it that cannot.
    donorTiers: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          description: z.string().optional(),
        }),
      )
      .optional(),
    // The Momentum Network band — the visualization's heading, its tagline, and
    // the label over the "find your place" search. All three shipped with the
    // network itself and none had an editor, so the newest band on the page was
    // also the only one whose words were locked in code.
    networkTitle: z.string().optional(),
    networkTagline: z.string().optional(),
    networkSearchTitle: z.string().optional(),
    // The rail beneath the visualization: the word beside the live supporter
    // count, and the giving CTA that sits with it. The count's NUMBER is not
    // editable and must not be — it is the real supporter total, and the field
    // behind it is padded with unlit points so the picture reads at the design's
    // density. Only the word is copy.
    networkCountLabel: z.string().optional(),
    networkCtaLabel: z.string().optional(),
    // The message a supporter shares from their badge. Carries two placeholders
    // the badge fills in — `[SUPPORTER MESSAGE]` and `[DONATION LINK]` — which is
    // why it needs the hint beside it in the editor: the tokens look like prose
    // and an editor rewriting the message has no other way to learn they are load-
    // bearing.
    shareMessage: z.string().optional(),
    // /events: the "highlights from past events" gallery between the intro band
    // and the full calendar. Same `{ image, caption? }` rows as a chapter's
    // `photos`, so an editor who has curated one already knows the other, and
    // alt still resolves from `media.json`. Absent or empty → no gallery.
    galleryKicker: z.string().optional(),
    galleryHeading: z.string().optional(),
    galleryIntro: z.string().optional(),
    galleryPhotos: z
      .array(z.object({ image: z.string(), caption: z.string().optional() }))
      .optional(),
    // /events: the photo behind the page's "Events" banner. Blank keeps the
    // plain paper banner.
    bannerImage: z.string().optional(),
  }),
});

// Editable copy for /volunteer, as a single entry. Was `volunteerPage.json`,
// which the CMS models no editor for, so rewriting the volunteer pitch was a
// developer's job. `benefits` is the one repeating field — a list of
// `{title, body}` rows, which is a top-level list of scalars and therefore
// expressible in the editor.
//
// Every field is optional except the entry's own `title`, and the route falls
// back to the committed JSON field by field. That is deliberate: the CMS has no
// notion of a required singleton, so an editor can delete this entry, and the
// page has to survive that as ordinary copy rather than a blank hero.
const volunteerPage = defineCollection({
  loader: collectionGlob('volunteerPage'),
  schema: z.object({
    title: z.string(),
    kicker: z.string().optional(),
    heroImage: z.string().optional(),
    headline: z.string().optional(),
    intro: z.string().optional(),
    benefitsTitle: z.string().optional(),
    benefits: z.array(z.object({ title: z.string(), body: z.string() })).optional(),
    projectsTitle: z.string().optional(),
    projectsIntro: z.string().optional(),
    // What the grid shows when no projects are open — the production default,
    // so it is the state most visitors actually see rather than an edge case.
    projectsEmptyMessage: z.string().optional(),
    ctaLabel: z.string().optional(),
    ctaUrl: z.string().optional(),
    draft: z.boolean().optional(),
  }),
});

// Editable copy for /sponsor, as a single entry. Same migration and the same
// field-by-field fallback as `volunteerPage`.
//
// The partnership LEVELS are deliberately not here: they live in
// `sponsorLevels` below, because a level carries its own `benefits` list and the
// CMS supports a repeatable list of scalars at top level only. A list inside a
// list is not expressible, so the levels had to become entries of their own.
const sponsorPage = defineCollection({
  loader: collectionGlob('sponsorPage'),
  schema: z.object({
    title: z.string(),
    kicker: z.string().optional(),
    headline: z.string().optional(),
    intro: z.string().optional(),
    heroImage: z.string().optional(),
    levelsTitle: z.string().optional(),
    levelsIntro: z.string().optional(),
    wallTitle: z.string().optional(),
    // The "no partners yet" invitation that replaces the wall while no sponsor
    // is published. It retitles the whole section, so an empty wall reads as an
    // offer to be first rather than "Our partners" over nothing.
    wallEmptyKicker: z.string().optional(),
    wallEmptyTitle: z.string().optional(),
    wallEmptyMessage: z.string().optional(),
    wallEmptyReasons: z.array(z.object({ title: z.string(), text: z.string().optional() })).optional(),
    wallEmptyActionLabel: z.string().optional(),
    inquiryTitle: z.string().optional(),
    inquiryBody: z.string().optional(),
    // Third-party form URL (Google Forms, Typeform). Empty renders EmbedForm's
    // unconfigured fallback, which reads as an obvious placeholder.
    inquiryFormUrl: z.string().optional(),
    // The Harvard Alumni Association requires a Shared Interest Group to state
    // that contributions go to the group and not to the University. Copy rather
    // than markup, so the team can revise the wording without a deploy.
    disclaimer: z.string().optional(),
    draft: z.boolean().optional(),
  }),
});

// One partnership level on /sponsor. Migrated out of the `levels` array inside
// `sponsorPage.json` for the reason above — `benefits` needs to be a top-level
// list to be editable at all.
//
// The entry's FILENAME is the level's stable key — the thing a sponsor's `tier`
// matches on — so renaming the `name` below is always a safe copy edit. There is
// deliberately no `id` field: an editable id text box silently re-homes every
// sponsor filed under the level when retyped, and the codeyam seed adapter
// strips `id` (like `slug`) as a filename key, which would make this collection
// unseedable. `chapters` and `communities` key off the filename the same way.
//
// `groupSponsorsByLevel` collects a sponsor whose tier matches no level into a
// trailing group rather than dropping it, which is what makes a mistyped tag
// visible instead of silent.
const sponsorLevels = defineCollection({
  loader: collectionGlob('sponsorLevels'),
  schema: z.object({
    name: z.string(),
    summary: z.string().optional(),
    benefits: z.array(z.object({ text: z.string() })).optional(),
    order: z.number().optional(),
    draft: z.boolean().optional(),
  }),
});

// The site-wide integration keys, as a single entry.
//
// These have always been real editable data on `settings.json`, but the CMS
// settings screen renders inputs for five scalar keys plus the socials list and
// round-trips everything else untouched — so they were data with nowhere to edit
// them. Their own collection rather than extra fields on `pageCopy`, because the
// editor renders every declared field for every entry: sharing would put a
// Google Analytics box on the Momentum Fund page's editing screen.
//
// `settings.json` stays the fallback. Deleting this entry must not be able to
// unhook analytics from every page on the site.
const siteIntegrations = defineCollection({
  loader: collectionGlob('siteIntegrations'),
  schema: z.object({
    title: z.string(),
    // GA4 Measurement ID (`G-XXXXXXXXXX`); blank turns analytics off entirely.
    googleAnalyticsId: z.string().optional(),
    // The Givebutter account key — the `acct=` value out of the embed snippet
    // Givebutter hands you. Blank ships no widgets script at all, so a site with
    // no Givebutter account carries zero third-party markup. The same narrow,
    // template-owned split as the analytics id above: an editor types a key, not
    // a <script> tag.
    givebutterAccountId: z.string().optional(),
    // The Givebutter donation-form widget id — the `id=` value out of the form's
    // embed code. Every Donate link that points at Givebutter opens this form in
    // a pop-up instead of leaving the site. Needs the account id above; blank
    // means no pop-up, and Donate links go to the Givebutter page as before.
    givebutterDonateWidgetId: z.string().optional(),
    // Small print drawn directly under that form, on /donate and in the
    // pop-up: the fiscal sponsor's required "donations are made to…" wording.
    givebutterDonateNote: z.string().optional(),
    // Raw HTML injected verbatim into every page. The snippet runs site-wide, so
    // only trusted markup belongs here — this is the power-user escape hatch the
    // narrow, template-owned analytics field deliberately is not.
    customHeadHtml: z.string().optional(),
    customBodyHtml: z.string().optional(),
    draft: z.boolean().optional(),
  }),
});

// A scenario's pinned "now" (`src/lib/siteClock.ts`): one `now.md` whose
// frontmatter `now` is the date pages split upcoming from past events against.
// Only ever seeded into a codeyam sandbox, never committed — so production has no
// such folder and renders against the real clock. Declared here because the seed
// adapter refuses a seeded table the dev server does not load as a collection.
// Not in the CMS: nobody should be able to move the site's clock from /admin.
const siteClock = defineCollection({
  loader: collectionGlob('siteClock'),
  schema: z.object({ now: z.string() }),
});

export const collections = {
  siteClock,
  blog,
  pages,
  team,
  events,
  chapters,
  communities,
  projects,
  sponsors,
  testimonials,
  donors,
  momentumSections,
  homeSections,
  heroSlides,
  stats,
  accomplishments,
  pillars,
  pageCopy,
  volunteerPage,
  sponsorPage,
  sponsorLevels,
  siteIntegrations,
};
