// The unlisted-page rule shared by robots.txt and the sitemap filter.
import { describe, it, expect } from 'vitest';
import { isUnlistedPath, isUnlistedUrl } from './unlistedPages';

describe('isUnlistedPath', () => {
  // The sponsorship page and the CMS, with or without a trailing slash or a sub-path.
  it('matches /sponsor and /admin in every shape', () => {
    for (const p of ['/sponsor', '/sponsor/', '/sponsor/x/', '/admin', '/admin/', '/admin/blog/x/']) {
      expect(isUnlistedPath(p)).toBe(true);
    }
  });

  // /donate relaunched publicly (owner, 2026-11-30), so it is listed again.
  it('lists /donate in every shape', () => {
    for (const p of ['/donate', '/donate/', '/donate/thanks/']) {
      expect(isUnlistedPath(p)).toBe(false);
    }
  });

  // A prefix that only LOOKS similar is a different page.
  it('leaves every other page listed', () => {
    for (const p of ['/', '/volunteer/', '/donations-faq/', '/sponsors-history/', '/events/']) {
      expect(isUnlistedPath(p)).toBe(false);
    }
  });
});

describe('isUnlistedUrl', () => {
  // The sitemap passes full URLs; on a subpath deploy the base is stripped first.
  it('reads full URLs on both the custom domain and a subpath deploy', () => {
    expect(isUnlistedUrl('https://harvardintech.com/sponsor/')).toBe(true);
    expect(isUnlistedUrl('https://harvardintech.com/donate/')).toBe(false);
    expect(isUnlistedUrl('https://codeyam-ai.github.io/harvardintech/sponsor/', '/harvardintech')).toBe(true);
    expect(isUnlistedUrl('https://harvardintech.com/events/')).toBe(false);
  });
});
