import { describe, it, expect } from 'vitest';
import { headerCtaLink } from './headerCta';

const SUBSCRIBE = 'https://example.com/subscribe';
const FALLBACK = '/donate/#give';

describe('headerCtaLink', () => {
  // With no kind given, the header keeps its site-wide newsletter pill.
  it('defaults to the Subscribe pill', () => {
    expect(headerCtaLink({ subscribeUrl: SUBSCRIBE, donateFallbackHref: FALLBACK })).toEqual({
      label: 'Subscribe',
      href: SUBSCRIBE,
    });
  });

  // A subscribe header ignores any donation link it is handed.
  it('ignores the donation link on a subscribe header', () => {
    expect(
      headerCtaLink({
        kind: 'subscribe',
        subscribeUrl: SUBSCRIBE,
        donateUrl: 'https://givebutter.com/hit',
        donateFallbackHref: FALLBACK,
      }),
    ).toEqual({ label: 'Subscribe', href: SUBSCRIBE });
  });

  // On a giving page with no donation link yet, Donate points at the closing ask.
  it('points Donate at the fallback while giving is closed', () => {
    expect(
      headerCtaLink({ kind: 'donate', subscribeUrl: SUBSCRIBE, donateFallbackHref: FALLBACK }),
    ).toEqual({ label: 'Donate', href: FALLBACK });
  });

  // A whitespace-only donation link counts as closed, not as a link.
  it('treats a blank donation link as closed', () => {
    expect(
      headerCtaLink({
        kind: 'donate',
        subscribeUrl: SUBSCRIBE,
        donateUrl: '   ',
        donateFallbackHref: FALLBACK,
      }).href,
    ).toBe(FALLBACK);
  });

  // Once the platform link is set, Donate goes straight to it, trimmed.
  it('points Donate at the platform once giving opens', () => {
    expect(
      headerCtaLink({
        kind: 'donate',
        subscribeUrl: SUBSCRIBE,
        donateUrl: ' https://givebutter.com/hit ',
        donateFallbackHref: FALLBACK,
      }),
    ).toEqual({ label: 'Donate', href: 'https://givebutter.com/hit' });
  });
});
