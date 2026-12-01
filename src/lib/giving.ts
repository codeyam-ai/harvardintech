// Where a "give" button points — and whether there is a button at all.
//
// Harvard Alumni in Tech has no donation platform yet. Until the Givebutter
// campaign opens, the site must not ask anyone for money, so a blank `donateUrl`
// means GIVING IS CLOSED: every campaign CTA is replaced by a plain message
// saying the campaign is coming. A blank URL used to mean "open an inquiry
// email" instead, which asked for a gift the organization could not yet accept.
//
// Setting `donateUrl` in the CMS switches every button back on and points it
// straight at the platform, with no code change — which is the whole reason this
// is one function rather than an inline ternary repeated in each giving
// component.
import { buildMailto } from './mailto';

export interface GiveHrefOptions {
  /** Real donation platform URL. Empty/absent → the mailto fallback. */
  donateUrl?: string;
  /** Address the giving inquiry goes to. */
  email: string;
  /** Names the campaign in the email subject, e.g. "The Momentum Fund". */
  campaignName?: string;
}

/**
 * Resolve the href for a giving CTA: the donation platform when one is
 * configured, otherwise a `mailto:` with a campaign-specific subject.
 */
export function resolveGiveHref({ donateUrl, email, campaignName }: GiveHrefOptions): string {
  const url = donateUrl?.trim();
  if (url) return url;
  const subject = campaignName
    ? `Supporting ${campaignName}`
    : 'Supporting Harvard Alumni in Tech';
  return buildMailto({ to: email, subject });
}

/**
 * Is the site currently able to accept a gift?
 *
 * True only when a real donation platform URL is configured. This single
 * predicate is what every giving surface asks before rendering a button, so
 * "the campaign has not opened yet" stays one CMS field rather than a state each
 * component decides for itself.
 */
export function isGivingOpen(donateUrl?: string): boolean {
  return Boolean(donateUrl?.trim());
}

/**
 * Does a band render its giving button?
 *
 * Only when the editor gave it a label. A band marked `onlyWhenOpen` (the
 * /donate bands below the hero) also hides it while giving is closed, because
 * the hero and the closing ask already say the campaign is coming and the
 * page should not repeat that note under every band.
 */
export function showGiveCta(
  ctaLabel: string | undefined,
  donateUrl: string | undefined,
  onlyWhenOpen = false,
): boolean {
  if (!ctaLabel?.trim()) return false;
  return !onlyWhenOpen || isGivingOpen(donateUrl);
}

/**
 * The pill a section's `ctaStyle` asks for: `secondary` is the outline pill,
 * anything else (blank, `primary`, a typo) the solid crimson one — so a bad value
 * degrades to the default ask rather than to no button.
 */
export function giveVariant(ctaStyle?: string): 'crimson' | 'outline' {
  return ctaStyle?.trim().toLowerCase() === 'secondary' ? 'outline' : 'crimson';
}

/**
 * What the site says in place of a giving button while giving is closed.
 *
 * It lives here, beside `isGivingOpen`, so the message and the condition that
 * shows it cannot drift apart.
 */
export const GIVING_SOON_MESSAGE =
  'Our first fundraising campaign opens soon — our 2026 goal is $25,000.';

/**
 * Where a giving CTA on a CAMPAIGN page points, or `undefined` when giving is
 * closed and the caller should render `GIVING_SOON_MESSAGE` instead of a link.
 *
 * This used to fall back to the site's own `/give` page. It no longer does.
 * `/give` held a checkout that could not take a payment, so pointing at it
 * before the campaign opens walked a reader toward an ask nobody could
 * complete. A configured `donateUrl` goes straight to the platform, which is a
 * better destination than our own page ever was.
 */
export function resolveGiveCtaHref({
  donateUrl,
}: Pick<GiveHrefOptions, 'donateUrl'>): string | undefined {
  return donateUrl?.trim() || undefined;
}

/**
 * The homepage Momentum Fund band's default body copy.
 *
 * Once giving is open it speaks to a gift that can be made today (owner-dictated
 * copy, 2026-12-01). Before then it must not describe a gift as possible, so it
 * says what the campaign will fund instead.
 */
export function givingBandBlurb(open: boolean): string {
  return open
    ? 'The Momentum Fund is Harvard Alumni in Tech’s first fundraising campaign. Your gift helps support our mission of building a global alumni community to inspire and steward the future of technology.'
    : 'Our first fundraising campaign will fund in-person events, new chapters, and our global community, keeping Harvard Alumni in Tech free and open to every alum in technology.';
}
