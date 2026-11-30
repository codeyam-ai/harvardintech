// Pure, framework-free rules for the Givebutter fundraising widgets.
//
// No `fs`, no Astro imports, so this unit-tests directly — the same shape as
// `./giving.ts`, which decides where a Give button points. This module decides
// whether the site ships Givebutter's loader script at all (and at what URL),
// what the site-wide donation pop-up shows, and when a Donate click opens that
// pop-up instead of leaving for Givebutter.
//
// The split matters. Givebutter's own instructions are "paste this <script> tag
// into your <head>", and the site has a box that would take it verbatim — the
// `customHeadHtml` escape hatch. That box is the power-user, inject-anything
// door, where a typo is a broken <head> on every page. So the template owns the
// script markup and an editor types only the account id, exactly the split
// `Analytics.astro` already makes for the GA4 measurement id.

/** Givebutter's widget loader, the origin their embed snippet points at. */
const LOADER_ORIGIN = 'https://widgets.givebutter.com/latest.umd.cjs';

/**
 * Where to load Givebutter's widget script from, or `undefined` when no account
 * is configured.
 *
 * `undefined` is the "ship no third-party script at all" state, and it is the
 * DEFAULT: a site with no Givebutter account loads no Givebutter code rather
 * than a disabled or empty tag. Blank and whitespace-only are treated as absent,
 * so a cleared CMS box cannot produce `acct=`.
 *
 * A `goal-meter` band still emits its `<givebutter-widget>` element in that
 * state, but with no script to define it the element never upgrades and the band
 * stays collapsed — inert markup, nothing rendered, no third-party request.
 *
 * The id is URL-encoded because it arrives by copy-paste from Givebutter's
 * dashboard: a stray `&` or `#` in what an editor pasted must not be able to
 * alter the query string it lands in.
 */
export function givebutterScriptSrc(accountId?: string): string | undefined {
  const trimmed = accountId?.trim();
  if (!trimmed) return undefined;
  return `${LOADER_ORIGIN}?acct=${encodeURIComponent(trimmed)}&p=other`;
}

/**
 * The donation-form widget id the /donate hero should embed, or `undefined`
 * when it should show none.
 *
 * Both halves are required. A form id with no account id would emit a
 * `<givebutter-widget>` that no script ever defines — a blank box beside the
 * headline — so the hero keeps its no-form layout until the account is set.
 */
export function heroDonateFormId(widgetId?: string, accountId?: string): string | undefined {
  const id = widgetId?.trim();
  if (!id || !givebutterScriptSrc(accountId)) return undefined;
  return id;
}

/** The giving frequencies Givebutter's `frequency` widget attribute accepts. */
export const GIVEBUTTER_FREQUENCIES = ['once', 'monthly', 'quarterly', 'yearly'] as const;
export type GivebutterFrequency = (typeof GIVEBUTTER_FREQUENCIES)[number];

export interface GivebutterFormDefaults {
  /** Preselected amount in dollars, e.g. `"100"`. */
  amount?: string;
  frequency?: GivebutterFrequency;
}

/**
 * The amount and frequency the embedded form should open on, read from the
 * Donate link's own query string (`?amount=100&frequency=once`).
 *
 * The owner's rule is that the embedded form opens on exactly what the link
 * does. Reading both from the ONE `donateUrl` field — rather than adding two
 * more CMS boxes — is what keeps them from drifting apart. The values become
 * the widget's `amount` / `frequency` HTML attributes, which Givebutter lets
 * override the campaign's own default (which is monthly for this campaign).
 *
 * Each half is independent and `undefined` when missing or invalid, so a bad
 * value falls back to Givebutter's default rather than emitting junk: amount
 * must be a positive dollar figure (up to two decimals), frequency one of
 * Givebutter's four values. A blank or unparseable URL yields `{}`.
 */
export function givebutterFormDefaults(donateUrl?: string): GivebutterFormDefaults {
  const raw = donateUrl?.trim();
  if (!raw) return {};
  let params: URLSearchParams;
  try {
    params = new URL(raw, 'https://example.invalid').searchParams;
  } catch {
    return {};
  }
  const out: GivebutterFormDefaults = {};

  const amount = params.get('amount')?.trim();
  if (amount && /^\d+(\.\d{1,2})?$/.test(amount) && Number(amount) > 0) {
    out.amount = String(Number(amount));
  }

  const frequency = params.get('frequency')?.trim().toLowerCase();
  if (frequency && (GIVEBUTTER_FREQUENCIES as readonly string[]).includes(frequency)) {
    out.frequency = frequency as GivebutterFrequency;
  }
  return out;
}

export interface DonateFormConfig {
  /** The Givebutter donation-form widget id (`id=` from its embed code). */
  widgetId: string;
  /** Preselected amount and frequency, read from the Donate link. */
  amount?: string;
  frequency?: GivebutterFrequency;
  /** The Givebutter page every Donate link points at, trimmed. */
  donateUrl: string;
  /** Small print drawn directly under the form (the fiscal sponsor's required
   *  wording), trimmed; absent when blank. Not a requirement for a form. */
  note?: string;
}

/**
 * What an embedded donation form should show — the site-wide pop-up and the
 * inline form a /donate section can opt into (`donateForm`) — or `undefined`
 * when the page should render neither.
 *
 * All three are required. No account id means no script, so the form would be
 * an empty box. No form id means there is nothing to show. No donation link
 * means giving is closed: no Donate link points at Givebutter, so nothing could
 * open the pop-up, and an inline form would contradict the "opens soon" note.
 * Blank and whitespace-only count as absent, as everywhere else in this module.
 */
export function donateFormConfig(opts: {
  accountId?: string;
  widgetId?: string;
  donateUrl?: string;
  note?: string;
}): DonateFormConfig | undefined {
  const widgetId = opts.widgetId?.trim();
  const donateUrl = opts.donateUrl?.trim();
  if (!widgetId || !donateUrl || !givebutterScriptSrc(opts.accountId)) return undefined;
  const note = opts.note?.trim();
  return { widgetId, donateUrl, ...givebutterFormDefaults(donateUrl), ...(note ? { note } : {}) };
}

/** The one-line eyebrow over the donation form, inline and in the pop-up. */
export const DONATE_FORM_KICKER = 'Donate to Harvard Alumni in Tech';

/**
 * The eyebrow to draw above an inline donation form: what the editor typed in
 * the section's `donateFormKicker`, or `DONATE_FORM_KICKER` when it is blank —
 * the line matters most on a phone, where the form stacks under the copy and
 * needs its own label, so a cleared box falls back rather than drawing none.
 */
export function donateFormKicker(value?: string): string {
  return value?.trim() || DONATE_FORM_KICKER;
}

export interface WarmupLink {
  rel: 'preconnect' | 'preload';
  href: string;
  /** `preload` only: what is being fetched. */
  as?: 'script';
  /** Set for connections a CORS request will use (see below). */
  crossorigin?: boolean;
}

/**
 * `<link>` hints that start Givebutter's critical path early on a page that
 * shows a donation form in its layout, or `[]` when no account is configured.
 *
 * The path, observed on /donate: the loader script (widgets.givebutter.com),
 * then a CORS fetch of the form's settings (givebutter.com/elements/api), then
 * the form's iframe (givebutter.com/embed), whose own assets come from
 * givebuttercdn.com, js.givebutter.com and js.stripe.com.
 *
 * - The loader is PRELOADED, not just preconnected: the site injects it from a
 *   deferred module script (so the CMS preview pane can skip it), which means
 *   it is otherwise discovered only after the whole page has parsed. The
 *   preload's URL is the exact one `givebutterScriptSrc` builds, so the later
 *   injected tag reuses the response rather than fetching it twice.
 * - givebutter.com is preconnected twice because a CORS fetch (the settings
 *   call) and a plain request (the iframe) cannot share one connection.
 * - The iframe's own asset hosts are preconnected too. Browsers that partition
 *   connections by frame (current Chrome) will not hand these to the iframe,
 *   so there they are a few idle sockets; elsewhere they save a handshake each.
 */
export function givebutterWarmupLinks(accountId?: string): WarmupLink[] {
  const src = givebutterScriptSrc(accountId);
  if (!src) return [];
  return [
    { rel: 'preload', as: 'script', href: src },
    { rel: 'preconnect', href: 'https://givebutter.com', crossorigin: true },
    { rel: 'preconnect', href: 'https://givebutter.com' },
    { rel: 'preconnect', href: 'https://givebuttercdn.com' },
    { rel: 'preconnect', href: 'https://js.givebutter.com' },
    { rel: 'preconnect', href: 'https://js.stripe.com' },
  ];
}

/**
 * Does this link point at the Givebutter donation page, so a click on it may
 * open the pop-up instead?
 *
 * Compared on origin + path, ignoring a trailing slash, the query and the hash:
 * the Donate buttons all carry the one `donateUrl`, but an editor pasting the
 * same page into body copy may drop `?amount=100&frequency=once` or add a
 * tracking parameter, and it is still the same checkout. A different path on
 * givebutter.com (another campaign) is NOT a match. Relative or unparseable
 * hrefs never match, so a site link can never be swallowed by the pop-up.
 */
export function isDonateHref(href?: string | null, donateUrl?: string): boolean {
  const a = href?.trim();
  const b = donateUrl?.trim();
  if (!a || !b) return false;
  let left: URL;
  let right: URL;
  try {
    left = new URL(a);
    right = new URL(b);
  } catch {
    return false;
  }
  const path = (u: URL) => u.pathname.replace(/\/+$/, '');
  return left.origin === right.origin && path(left) === path(right);
}

export interface GiveClickContext {
  /** Has Givebutter's script defined `<givebutter-widget>`? Until it has, the
   *  pop-up would hold only a loading card, so the link must go to Givebutter. */
  widgetDefined: boolean;
  /** Is the donation pop-up on this page at all? */
  modalPresent: boolean;
  /** `MouseEvent.button` — only the primary button is a plain "go" click. */
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  /** Another handler already took the click. */
  defaultPrevented: boolean;
}

/**
 * Should a click on a Donate link open the donation pop-up instead of leaving
 * for Givebutter?
 *
 * Only a plain primary click, only when the pop-up is on the page AND
 * Givebutter's script has defined the widget. Every other case — script blocked
 * or still loading, no JavaScript at all, a cmd/ctrl/shift/middle-click asking
 * for a new tab or window — follows the link's real `href`, the Givebutter
 * page, so no Donate button can ever lead to an empty box.
 */
export function shouldOpenDonateModal(ctx: GiveClickContext): boolean {
  if (ctx.defaultPrevented || !ctx.modalPresent || !ctx.widgetDefined) return false;
  if (ctx.button !== 0) return false;
  return !(ctx.metaKey || ctx.ctrlKey || ctx.shiftKey || ctx.altKey);
}
