// Site-wide data loaded from editable JSON singletons under the data root.
//
// `settings.json` and `nav.json` are content, not code: the CMS edits them
// through its settings and nav editors, and every layout reads them through
// this module.
// Changing the contact email, a social link, or a menu item is therefore a
// data edit (a commit the CMS makes), never a source change. codeyam's
// `content-collection` seed adapter rewrites these same files per scenario, so
// a scenario can render "site with 3 socials and a chapters dropdown" vs a
// minimal nav without touching markup.
//
// These are read at build/render time via `fs` from `dataRoot()` (rather than a
// static `import` locked to `src/data`) so a codeyam session can redirect them
// to a sandbox copy and seeding never overwrites the committed production JSON.
// Server-only module — imported from `.astro` frontmatter, never a client
// island, so `fs`/`process.env` are always available here.
import { readSingleton } from './contentRoot';
import { NEWSLETTER_URL, WHATSAPP_FORM_URL } from './contact';
import { LUMA_CALENDAR_URL } from './luma';

export interface SocialLink {
  label: string;
  url: string;
  icon?: string;
}

export interface SiteSettings {
  siteTitle: string;
  description: string;
  /** The shared inbox. Shown only on the surfaces in `EMAIL_SURFACES`
   *  (src/lib/contact.ts); blank → socials only, everywhere. */
  contactEmail?: string;
  footerText: string;
  socials: SocialLink[];
  // The homepage stat strip is NOT here any more. `homeStats` lived on this
  // singleton and held the real figures, but the CMS renders inputs for five
  // scalar settings keys and round-trips the rest untouched — so the numbers
  // were editable data with nowhere to edit them. They are now the `stats`
  // content collection, which the editor renders like any other.
  // Integrations & discoverability. All optional so existing/seeded settings
  // without them still parse and default to "off".
  // GA4 Measurement ID (e.g. `G-XXXXXXXXXX`); empty/absent = analytics off.
  googleAnalyticsId?: string;
  // Givebutter account key — the `acct=` value from their embed snippet.
  // Empty/absent = the widgets loader script is not shipped at all, so a site
  // with no Givebutter account emits zero third-party markup. Required before
  // any goal-meter section can render a meter.
  givebutterAccountId?: string;
  // Givebutter donation-form widget id — the `id=` value from its embed code.
  // The form shown in the pop-up every Donate link opens. Empty/absent = no
  // pop-up, and Donate links go to the Givebutter page.
  givebutterDonateWidgetId?: string;
  // Small print under that form, inline and in the pop-up — the wording the
  // fiscal sponsor (Do Good Foundation) requires wherever gifts are collected.
  givebutterDonateNote?: string;
  // Raw HTML injected verbatim into every page's <head> / before </body>
  // (verification tags, pixels, chat widgets). Power-user escape hatch — the
  // snippet runs on every page, so only trusted markup belongs here.
  customHeadHtml?: string;
  customBodyHtml?: string;
  /** The three destinations the site links out to from more than one place.
   *
   *  Before this, the Mailchimp signup was typed into FIVE components and the
   *  Luma URLs into a module of their own, so changing where "Subscribe" goes
   *  meant finding every copy — and one of them was always missed. There is no
   *  Eventbrite key: Luma is the one events system (owner, 2026-09-14).
   *
   *  Every field is optional, and `links()` in this module supplies the current
   *  values as defaults, so a settings file written before this existed still
   *  parses and still links where it always did. */
  links?: SiteLinks;
}

export interface SiteLinks {
  /** Mailchimp signup — every "Subscribe" and "join the mailing list" button. */
  mailingList?: string;
  /** The Google Form that verifies Harvard affiliation before an admin adds
   *  someone to WhatsApp. Never a group invite — see `joinCtas`. */
  whatsappJoinForm?: string;
  /** Public Luma calendar page visitors land on to browse and subscribe. */
  luma?: string;
}

export interface NavItem {
  label: string;
  url?: string;
  children?: NavItem[];
  // The three keys below are display-only, and only ever set on items the
  // layout derives at render time: the CMS nav serializer rebuilds every saved
  // item from `label`/`url`/`children` and drops any other key, so one typed
  // into `nav.json` would not survive a save.
  /** A quiet second line under the label ("Online · WhatsApp group"). */
  note?: string;
  /** A small glyph before the note. `online` is a globe, for a city that is a
   *  WhatsApp group rather than a chapter holding events. */
  noteIcon?: 'online';
  /** Rendered as the dropdown's closing call to action rather than a peer of
   *  the items above it. */
  cta?: boolean;
}

export interface SiteNav {
  items: NavItem[];
}

/** Editable copy for /volunteer. The prose, the four "Why Volunteer" blocks,
 *  and the projects-section framing are data so the team can rewrite the pitch
 *  in the CMS without a code change. */
export interface VolunteerPageCopy {
  kicker?: string;
  /** Full-bleed hero background photo. */
  heroImage?: string;
  headline: string;
  intro: string;
  benefitsTitle?: string;
  benefits: { title: string; body: string }[];
  projectsTitle?: string;
  projectsIntro?: string;
  /** Shown in place of the grid when no projects are open — the production
   *  default, so it is the state most visitors will actually see. */
  projectsEmptyMessage?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

/** Editable copy for the /donate Momentum Fund campaign page. */
/** Editable copy for /sponsor. Same model as VolunteerPageCopy: the pitch, the
 *  partnership levels, and the legal line are all CMS edits, never code changes. */
export interface SponsorPageCopy {
  kicker?: string;
  headline: string;
  intro?: string;
  /** Full-bleed hero background photo. */
  heroImage?: string;
  levelsTitle?: string;
  levelsIntro?: string;
  /** The partnership levels a sponsor chooses between. `id` is what a sponsor's
   *  `tier` matches on, so renaming a level's `name` is safe but changing its
   *  `id` re-homes every sponsor tagged to it. */
  levels?: { id: string; name: string; summary?: string; benefits?: string[] }[];
  wallTitle?: string;
  /** Shown in place of the wall when no sponsors are published — the production
   *  default, so it is the state most visitors will actually see. */
  wallEmptyMessage?: string;
  /** The rest of that "no partners yet" invitation: it retitles the section
   *  (kicker + heading), lists a few reasons to partner, and labels the one
   *  button, which leads to the inquiry section. */
  wallEmptyKicker?: string;
  wallEmptyTitle?: string;
  wallEmptyReasons?: { title: string; text?: string }[];
  wallEmptyActionLabel?: string;
  inquiryTitle?: string;
  inquiryBody?: string;
  /** Third-party form URL (Google Forms, Typeform). Empty renders EmbedForm's
   *  unconfigured fallback, which reads as an obvious placeholder rather than a
   *  broken form. */
  inquiryFormUrl?: string;
  /** The Harvard Alumni Association requires a Shared Interest Group to state
   *  that contributions go to the group and not to Harvard University. Copy, not
   *  markup, so the team can revise the wording without a deploy. */
  disclaimer?: string;
}

export interface DonatePageCopy {
  campaignName: string;
  /** The hero headline itself carries the personalization — "{name}, let's go
   *  further together" — filled from `?name=` in the browser (see
   *  lib/personalize.ts). With no usable name, `heroHeadlineGeneric` is used. */
  heroHeadlineNamed: string;
  heroHeadlineGeneric: string;
  /** The uppercase eyebrow above the hero headline, naming the campaign. The
   *  frame's counterpart to a section's `kicker` — the hero is deliberately not
   *  a section, so it carries its own field rather than borrowing one. */
  heroKicker?: string;
  /** May link one phrase with markdown: `([details](#fiscal-sponsorship))`. */
  heroSubhead?: string;
  /** Full-bleed background photo behind the hero. */
  heroImage?: string;
  /** The hero's giving button. Falls back to `ctaLabel`. */
  heroCtaLabel?: string;
  /** The smaller text link beside the hero button, jumping to the mission. */
  heroLearnMoreLabel?: string;
  /** The note after the closing ask; the hero's "(details)" link lands on it. */
  fiscalSponsorshipTitle?: string;
  fiscalSponsorshipBody?: string;
  /** The fiscal sponsor's badge image under that note, and its link. */
  fiscalSponsorshipBadge?: string;
  fiscalSponsorshipBadgeHref?: string;
  /** Optional moving backdrop for the hero — a path to a video committed under
   *  `public/videos/`. Blank leaves the hero as `heroImage` renders it. When set,
   *  `heroImage` does not step aside: it becomes the video's poster and remains
   *  the section background, so a 404, a blocked autoplay, or reduced-motion all
   *  fall back to the photo. Deliberately absent from `donatePage.json` — see
   *  `mergeDonateFrame`, which is what lets an editor clear it. */
  heroVideo?: string;
  /** Givebutter donation-form widget id shown beside the hero copy. Blank shows
   *  no form. Like `heroVideo`, absent from `donatePage.json` so it can be
   *  cleared from /admin. */
  heroDonateWidgetId?: string;
  /** Figures for the stats strip under Our mission (the `stats` section entry
   *  positions it; these are the figures it shows — "Headline figures" in
   *  /admin's Page settings). */
  stats?: { value: string; label: string }[];
  /** The campaign's track record — what the community has already done. The
   *  campaign asks a reader to fund momentum that is already visible, so the
   *  evidence comes before the ask. */
  accomplishmentsTitle?: string;
  accomplishments?: { value: string; label: string; body?: string; group?: string }[];
  // The narrative sections ("And Every Number Represents a Story", "Why Support
  // Harvard Alumni in Tech?") are NOT here — their heading, photo, layout, and prose
  // live in the `momentumSections` collection so an editor can rewrite and
  // reorder them from the CMS. What remains below is the card data for the
  // bespoke bands, which those sections merely position.
  pillarsTitle?: string;
  pillars?: {
    title: string;
    body: string;
    linkLabel?: string;
    linkUrl?: string;
    /** What this line costs, shown beside it in the `list` layout only. */
    amount?: string;
    /** Up to three photo paths under the card's copy (grid layout only). */
    photos?: string[];
    photoCaption?: string;
    /** Which band shows this card. Carried down to the page component, which
     *  selects per section — see `src/lib/sectionGroups.ts`. */
    group?: string;
  }[];
  testimonialsTitle?: string;
  /** Donor recognition wall. `donorTiers` are the giving levels the wall groups
   *  by; each carries the `id` a donor's `tier` matches on, mirroring `levels`
   *  in `sponsorPage.json` — so renaming a level is a copy edit while the `id`
   *  stays the stable key donors are filed under. `donorsEmptyMessage` is what
   *  production shows today: the wall starts with no names, so its empty state
   *  is the default view rather than an edge case. */
  donorsTitle?: string;
  /** The wall's intro paragraph. Rendered by NOTHING as of the design-system
   *  pass: the Momentum Network replaced the wall on `/donate` (as
   *  `ns--the-momentum-network-supporter-data-model` said it would), and the
   *  `DonorWall` components and their isolated scenarios — its last live
   *  rendering — have now been deleted with the rest of the unused set.
   *  The FIELD stays, deliberately. `/donate` is paused pending the owner's
   *  decision on the campaign look, and this is the worked example
   *  `collectionRegistryDrift` uses for a stored field with no renderer, so
   *  removing it would take a test's subject with it. It is still not given a
   *  CMS field — a box that edits nothing a visitor can see would be worse
   *  than no box. Retire it with the donate decision. */
  donorsIntro?: string;
  donorsEmptyMessage?: string;
  donorTiers?: { id: string; name: string; description?: string }[];
  /** The Momentum Network band. `networkTitle` is the label in the
   *  visualization's top-left corner and `networkTagline` the line beneath the
   *  heading — both are copy the design direction specifies word for word, so
   *  they live here rather than in the component that draws them.
   *  `shareMessage` is the template a supporter's badge pre-populates its
   *  LinkedIn and Facebook share with; it carries a supporter-message slot and a
   *  donation-link slot, and the supporter-message LINE is dropped outright when
   *  the supporter wrote nothing — see `shareMessage` in `./supporterBadge.ts`,
   *  which owns that rule. */
  networkTitle?: string;
  networkTagline?: string;
  networkSearchTitle?: string;
  /** The word beside the live supporter count in the network's rail. The number
   *  itself is counted from the supporters and is deliberately not copy. */
  networkCountLabel?: string;
  /** The rail's giving CTA. Falls back to `ctaLabel`. */
  networkCtaLabel?: string;
  shareMessage?: string;
  ctaKicker?: string;
  ctaTitle?: string;
  /** Splits on blank lines into paragraphs, so the closing ask's two sentences
   *  need one field rather than two. */
  ctaBody?: string;
  /** The photo beside the closing copy. Blank collapses the band to copy alone
   *  rather than leaving a hole, so the picture is genuinely optional. */
  ctaImage?: string;
  /** The uppercase sign-off line beneath the closing button. Distinct from
   *  `ctaBody`: this is a phrase, not prose, and is styled as one. */
  ctaTagline?: string;
  ctaLabel?: string;
  /** The closing ask's second button, beside the giving one, linking to
   *  /volunteer. */
  ctaOtherWaysLabel?: string;
  /** Empty until a donation platform is chosen; the CTA then falls back to a
   *  giving-inquiry mailto (same model as Sponsorship). */
  donateUrl?: string;
}

export const settings = readSingleton<SiteSettings>('settings.json');

/**
 * The three shared destinations, with the code constants as defaults.
 *
 * Read through this rather than off `settings.links` directly: every field is
 * optional, so a settings file written before the group existed — or one an
 * editor blanked a field in — still resolves to where the site has always
 * linked, instead of rendering a button with an empty href.
 */
export function siteLinks(): Required<SiteLinks> {
  const configured = settings.links ?? {};
  return {
    mailingList: configured.mailingList?.trim() || NEWSLETTER_URL,
    whatsappJoinForm: configured.whatsappJoinForm?.trim() || WHATSAPP_FORM_URL,
    luma: configured.luma?.trim() || LUMA_CALENDAR_URL,
  };
}
export const nav = readSingleton<SiteNav>('nav.json');
export const volunteerPage = readSingleton<VolunteerPageCopy>('volunteerPage.json');
export const donatePage = readSingleton<DonatePageCopy>('donatePage.json');
export const sponsorPage = readSingleton<SponsorPageCopy>('sponsorPage.json');
