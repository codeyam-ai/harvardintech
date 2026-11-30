import { describe, expect, it } from 'vitest';
import {
  givebutterFormDefaults,
  givebutterScriptSrc,
  givebutterWarmupLinks,
  heroDonateFormId,
  DONATE_FORM_KICKER,
  donateFormConfig,
  donateFormKicker,
  isDonateHref,
  shouldOpenDonateModal,
  type GiveClickContext,
} from './givebutter';

// The one decision this module makes is whether the site loads Givebutter's code
// at all. That matters more than it looks: the "no account configured" answer is
// the DEFAULT and the shipping state for any site that has not chosen a giving
// platform, and it has to mean no third-party request rather than an empty tag
// pointing at a CDN. So the absent cases get as much attention as the happy one.
describe('givebutterScriptSrc', () => {
  // The configured case: a real account id produces Givebutter's loader with the
  // acct and p parameters their embed snippet carries.
  it('builds the loader URL from an account id', () => {
    expect(givebutterScriptSrc('khqJtxj5uVUZ1eO8')).toBe(
      'https://widgets.givebutter.com/latest.umd.cjs?acct=khqJtxj5uVUZ1eO8&p=other',
    );
  });

  // No account configured at all — the default state of the site. undefined is
  // the caller's signal to render nothing, not to render an empty script tag.
  it('returns undefined when the account id is absent', () => {
    expect(givebutterScriptSrc(undefined)).toBeUndefined();
  });

  // A cleared CMS box arrives as an empty string, and must not produce acct=.
  it('returns undefined for an empty account id', () => {
    expect(givebutterScriptSrc('')).toBeUndefined();
  });

  // Whitespace is what a box someone spacebarred into holds. Same as cleared.
  it('treats a whitespace-only account id as absent', () => {
    expect(givebutterScriptSrc('   ')).toBeUndefined();
  });

  // The id arrives by copy-paste, so surrounding whitespace is routine and must
  // not survive into the URL.
  it('trims surrounding whitespace before building the URL', () => {
    expect(givebutterScriptSrc('  abc123  ')).toBe(
      'https://widgets.givebutter.com/latest.umd.cjs?acct=abc123&p=other',
    );
  });

  // The reason the id is encoded rather than interpolated raw: a pasted value
  // carrying a query-significant character must not be able to add parameters or
  // truncate the ones already there.
  it('encodes characters that would otherwise alter the query string', () => {
    expect(givebutterScriptSrc('a&p=evil')).toBe(
      'https://widgets.givebutter.com/latest.umd.cjs?acct=a%26p%3Devil&p=other',
    );
  });

  // A fragment character would otherwise cut the URL short, dropping p=other.
  it('encodes a hash so it cannot truncate the URL', () => {
    expect(givebutterScriptSrc('a#b')).toBe(
      'https://widgets.givebutter.com/latest.umd.cjs?acct=a%23b&p=other',
    );
  });
});

describe('heroDonateFormId', () => {
  // With both ids set, the hero embeds the form, trimmed of pasted whitespace.
  it('returns the trimmed form id when the account is configured', () => {
    expect(heroDonateFormId(' g8Lk2 ', 'acct1')).toBe('g8Lk2');
  });

  // No form id, or a blank one, means no form.
  it('returns undefined when no form id is set', () => {
    expect(heroDonateFormId(undefined, 'acct1')).toBeUndefined();
    expect(heroDonateFormId('   ', 'acct1')).toBeUndefined();
  });

  // Without an account id the script never loads, so the form would be an empty box.
  it('returns undefined when the Givebutter account is not configured', () => {
    expect(heroDonateFormId('g8Lk2', undefined)).toBeUndefined();
    expect(heroDonateFormId('g8Lk2', '  ')).toBeUndefined();
  });
});

// The owner's rule: the embedded form opens on exactly what the Donate link
// does. The link is the single source, so these read it.
describe('givebutterFormDefaults', () => {
  const LIVE =
    'https://givebutter.com/the-network-that-gives-back-to-the-network-dxidie/donate?amount=100&frequency=once';

  // The live link: $100, one-time — the values that override the campaign's
  // monthly default.
  it('reads 100 dollars one-time from the live Donate link', () => {
    expect(givebutterFormDefaults(LIVE)).toEqual({ amount: '100', frequency: 'once' });
  });

  // All four of Givebutter's frequencies pass, whatever case an editor typed.
  it('accepts each Givebutter frequency, case-insensitively', () => {
    for (const f of ['once', 'monthly', 'quarterly', 'yearly']) {
      expect(givebutterFormDefaults(`https://x.test/d?frequency=${f.toUpperCase()}`)).toEqual({
        frequency: f,
      });
    }
  });

  // An unknown frequency is dropped so the widget never gets junk, but the
  // valid amount beside it is kept.
  it('rejects a frequency Givebutter does not offer', () => {
    expect(givebutterFormDefaults('https://x.test/d?amount=50&frequency=weekly')).toEqual({
      amount: '50',
    });
  });

  // Only a positive dollar figure (up to cents) can preselect an amount.
  it('rejects zero, negative, non-numeric and over-precise amounts', () => {
    for (const a of ['0', '-5', 'abc', '1e3', '10.999', '']) {
      expect(givebutterFormDefaults(`https://x.test/d?amount=${a}`).amount).toBeUndefined();
    }
  });

  // Cents are allowed; trailing zeros are dropped for a clean attribute.
  it('keeps a cents amount and normalizes it', () => {
    expect(givebutterFormDefaults('https://x.test/d?amount=25.50').amount).toBe('25.5');
  });

  // No preset values means the form falls back to the campaign's own default.
  it('returns nothing for a link with no query, a blank link, or none', () => {
    expect(givebutterFormDefaults('https://givebutter.com/x')).toEqual({});
    expect(givebutterFormDefaults('   ')).toEqual({});
    expect(givebutterFormDefaults(undefined)).toEqual({});
  });

  // A mistyped link in the CMS must not break the /donate build.
  it('does not throw on an unparseable link', () => {
    expect(givebutterFormDefaults('http://[bad')).toEqual({});
  });
});

// The pop-up renders only when every piece it needs is configured; any blank
// one means no pop-up, so Donate links keep going to Givebutter.
describe('donateFormConfig', () => {
  const LIVE =
    'https://givebutter.com/the-network-that-gives-back-to-the-network-dxidie/donate?amount=100&frequency=once';

  // The live configuration: the form id, the trimmed link, and the link's own
  // 100 dollar one-time preset.
  it('returns the form id and the link presets when all three are set', () => {
    expect(
      donateFormConfig({ accountId: 'acct1', widgetId: ' j2Ox12 ', donateUrl: ` ${LIVE} ` }),
    ).toEqual({ widgetId: 'j2Ox12', donateUrl: LIVE, amount: '100', frequency: 'once' });
  });

  // The small print rides along trimmed, and a blank one is left out.
  it('carries the small print under the form when one is set', () => {
    const base = { accountId: 'acct1', widgetId: 'j2Ox12', donateUrl: LIVE };
    expect(donateFormConfig({ ...base, note: ' Donations are made to X. ' })?.note).toBe(
      'Donations are made to X.',
    );
    expect(donateFormConfig({ ...base, note: '  ' })).not.toHaveProperty('note');
  });

  // No account id means no script, so the form would be an empty box.
  it('returns nothing without a Givebutter account', () => {
    expect(donateFormConfig({ widgetId: 'j2Ox12', donateUrl: LIVE })).toBeUndefined();
    expect(donateFormConfig({ accountId: ' ', widgetId: 'j2Ox12', donateUrl: LIVE })).toBeUndefined();
  });

  // No form id means there is nothing to put in the pop-up.
  it('returns nothing without a form id', () => {
    expect(donateFormConfig({ accountId: 'acct1', donateUrl: LIVE })).toBeUndefined();
    expect(donateFormConfig({ accountId: 'acct1', widgetId: '  ', donateUrl: LIVE })).toBeUndefined();
  });

  // Giving closed: no Donate link points at Givebutter, so nothing could open it.
  it('returns nothing while the donation link is blank', () => {
    expect(donateFormConfig({ accountId: 'acct1', widgetId: 'j2Ox12' })).toBeUndefined();
    expect(donateFormConfig({ accountId: 'acct1', widgetId: 'j2Ox12', donateUrl: ' ' })).toBeUndefined();
  });
});

// The eyebrow over the inline form: the editor's words, or the default.
describe('donateFormKicker', () => {
  // A typed line is used as written, trimmed of pasted whitespace.
  it('uses the line the editor typed', () => {
    expect(donateFormKicker('  Give to the fund ')).toBe('Give to the fund');
  });

  // Blank or missing falls back, so the form never loses its label on a phone.
  it('falls back to the default line when blank', () => {
    expect(donateFormKicker(undefined)).toBe(DONATE_FORM_KICKER);
    expect(donateFormKicker('   ')).toBe(DONATE_FORM_KICKER);
    expect(DONATE_FORM_KICKER).toBe('Donate to Harvard Alumni in Tech');
  });
});

// The head hints for pages that show the form in their layout.
describe('givebutterWarmupLinks', () => {
  // No account means no Givebutter code, so no hints either.
  it('returns no hints when no account is configured', () => {
    expect(givebutterWarmupLinks(undefined)).toEqual([]);
    expect(givebutterWarmupLinks('  ')).toEqual([]);
  });

  // The preload must be byte-identical to the URL the loader is injected with,
  // or the browser fetches the script twice.
  it('preloads exactly the loader URL the site injects', () => {
    const [first] = givebutterWarmupLinks('khqJtxj5uVUZ1eO8');
    expect(first).toEqual({
      rel: 'preload',
      as: 'script',
      href: givebutterScriptSrc('khqJtxj5uVUZ1eO8'),
    });
  });

  // The settings fetch is CORS and the iframe is not, so givebutter.com needs a
  // connection of each kind; the iframe's asset hosts are warmed too.
  it('preconnects givebutter.com both ways and the form asset hosts', () => {
    const hints = givebutterWarmupLinks('acct1').filter((l) => l.rel === 'preconnect');
    expect(hints).toContainEqual({ rel: 'preconnect', href: 'https://givebutter.com', crossorigin: true });
    expect(hints).toContainEqual({ rel: 'preconnect', href: 'https://givebutter.com' });
    expect(hints.map((l) => l.href)).toEqual(
      expect.arrayContaining(['https://givebuttercdn.com', 'https://js.stripe.com']),
    );
  });
});

// Which links count as "Donate on Givebutter", so body-copy links to the same
// checkout open the pop-up too, and nothing else does.
describe('isDonateHref', () => {
  const DONATE = 'https://givebutter.com/campaign-x/donate?amount=100&frequency=once';

  // The Donate buttons carry the exact link.
  it('matches the donation link itself', () => {
    expect(isDonateHref(DONATE, DONATE)).toBe(true);
  });

  // Same checkout with a different query, a hash, or a trailing slash.
  it('ignores the query, the hash and a trailing slash', () => {
    expect(isDonateHref('https://givebutter.com/campaign-x/donate', DONATE)).toBe(true);
    expect(isDonateHref('https://givebutter.com/campaign-x/donate/?utm=a#top', DONATE)).toBe(true);
  });

  // Another campaign, or another site, is a different destination.
  it('does not match a different page or host', () => {
    expect(isDonateHref('https://givebutter.com/campaign-y/donate', DONATE)).toBe(false);
    expect(isDonateHref('https://example.com/campaign-x/donate', DONATE)).toBe(false);
  });

  // Site-relative links and junk never open the pop-up.
  it('does not match relative, blank or unparseable hrefs', () => {
    expect(isDonateHref('/donate#give', DONATE)).toBe(false);
    expect(isDonateHref('', DONATE)).toBe(false);
    expect(isDonateHref(null, DONATE)).toBe(false);
    expect(isDonateHref('http://[bad', DONATE)).toBe(false);
    expect(isDonateHref(DONATE, undefined)).toBe(false);
  });
});

// A Donate click opens the pop-up only when the pop-up is really there and the
// form can draw; otherwise its href — the Givebutter page — must win.
describe('shouldOpenDonateModal', () => {
  const plain: GiveClickContext = {
    widgetDefined: true,
    modalPresent: true,
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
  };

  // The happy path: script loaded, ordinary click, so the visitor stays on the page.
  it('opens the pop-up on a plain click once the widget is defined', () => {
    expect(shouldOpenDonateModal(plain)).toBe(true);
  });

  // Script blocked or still loading: the form cannot draw, so go to Givebutter.
  it('follows the link while Givebutter has not defined the widget', () => {
    expect(shouldOpenDonateModal({ ...plain, widgetDefined: false })).toBe(false);
  });

  // No pop-up on the page means there is nothing to open.
  it('follows the link on a page with no pop-up', () => {
    expect(shouldOpenDonateModal({ ...plain, modalPresent: false })).toBe(false);
  });

  // New-tab / new-window intents keep their browser meaning.
  it('follows the link for modified or non-primary clicks', () => {
    for (const k of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey'] as const) {
      expect(shouldOpenDonateModal({ ...plain, [k]: true })).toBe(false);
    }
    expect(shouldOpenDonateModal({ ...plain, button: 1 })).toBe(false);
  });

  // Never fight another script that already handled the click.
  it('leaves a click another handler already took', () => {
    expect(shouldOpenDonateModal({ ...plain, defaultPrevented: true })).toBe(false);
  });
});
