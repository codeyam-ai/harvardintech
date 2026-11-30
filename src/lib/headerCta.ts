// The pill at the top right of the site header: which ask it makes, and where
// it points.
//
// Everywhere it is the newsletter ("Subscribe"). On the giving pages (/donate,
// /sponsor) it asks for a gift instead ("Donate"), and it reads the SAME
// donation link as every Donate Now on /donate (Page settings → Donation
// platform URL), so it switches to Givebutter the day that link is filled in.
// Until then it points at the closing ask on /donate (`donateFallbackHref`)
// rather than at a platform that does not exist yet.
//
// Pure: the layout loads the donation link and base-prefixes the fallback, so
// both branches are unit-testable without a content collection.
import { isGivingOpen } from './giving';

export type HeaderCtaKind = 'subscribe' | 'donate';

export interface HeaderCtaOptions {
  kind?: HeaderCtaKind;
  /** The newsletter signup link (site settings → mailing list). */
  subscribeUrl: string;
  /** The donation platform URL; blank means giving is closed. */
  donateUrl?: string;
  /** Where "Donate" points while giving is closed — already base-prefixed. */
  donateFallbackHref: string;
}

export interface HeaderCtaLink {
  label: string;
  href: string;
}

export function headerCtaLink({
  kind = 'subscribe',
  subscribeUrl,
  donateUrl,
  donateFallbackHref,
}: HeaderCtaOptions): HeaderCtaLink {
  if (kind !== 'donate') return { label: 'Subscribe', href: subscribeUrl };
  const href = isGivingOpen(donateUrl) ? (donateUrl as string).trim() : donateFallbackHref;
  return { label: 'Donate', href };
}
