// Pure, framework-free rules for the Givebutter fundraising widgets.
//
// No `fs`, no Astro imports, so this unit-tests directly — the same shape as
// `./giving.ts`, which decides where a Give button points. This module decides
// only one thing: whether the site ships Givebutter's loader script at all, and
// at what URL.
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

export interface GiveClickContext {
  /** Has Givebutter's script defined `<givebutter-widget>`? Until it has, the
   *  hero form is only a loading card and the link must go to Givebutter. */
  widgetDefined: boolean;
  /** Is the hero form on this page at all? */
  formPresent: boolean;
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
 * Should a Donate button click on /donate scroll to the hero form instead of
 * leaving for Givebutter?
 *
 * Only a plain primary click, only when the form is present AND Givebutter's
 * script has drawn it. Every other case — script blocked or still loading, a
 * cmd/ctrl/shift-click asking for a new tab or window — follows the link's real
 * `href`, the Givebutter page, so no Donate button can ever lead to an empty
 * card.
 */
export function shouldScrollToDonateForm(ctx: GiveClickContext): boolean {
  if (ctx.defaultPrevented || !ctx.formPresent || !ctx.widgetDefined) return false;
  if (ctx.button !== 0) return false;
  return !(ctx.metaKey || ctx.ctrlKey || ctx.shiftKey || ctx.altKey);
}
