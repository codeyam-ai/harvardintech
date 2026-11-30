import { describe, it, expect } from 'vitest';
import { inlineLinks } from './inlineLinks';

describe('inlineLinks', () => {
  // Absent or empty copy yields no segments, so the caller renders nothing.
  it('returns no segments for empty text', () => {
    expect(inlineLinks(undefined)).toEqual([]);
    expect(inlineLinks('')).toEqual([]);
  });

  // Copy with no markdown link is one plain text segment.
  it('returns plain text as a single text segment', () => {
    expect(inlineLinks('All donations are tax-deductible.')).toEqual([
      { kind: 'text', text: 'All donations are tax-deductible.' },
    ]);
  });

  // A link mid-sentence splits the text around it, keeping the punctuation.
  it('splits text around a link in the middle', () => {
    expect(inlineLinks('Tax-deductible ([details](#fiscal-sponsorship)).')).toEqual([
      { kind: 'text', text: 'Tax-deductible (' },
      { kind: 'link', text: 'details', href: '#fiscal-sponsorship' },
      { kind: 'text', text: ').' },
    ]);
  });

  // Several links each become their own segment, with no empty text between.
  it('handles several links including adjacent ones', () => {
    expect(inlineLinks('[a](/x)[b](https://y.org) end')).toEqual([
      { kind: 'link', text: 'a', href: '/x' },
      { kind: 'link', text: 'b', href: 'https://y.org' },
      { kind: 'text', text: ' end' },
    ]);
  });

  // A malformed bracket pair stays literal text instead of failing the build.
  it('leaves malformed markdown as literal text', () => {
    expect(inlineLinks('see [details](no closing')).toEqual([
      { kind: 'text', text: 'see [details](no closing' },
    ]);
  });

  // An href with a space is not a link, so it is not half-parsed.
  it('does not treat an href containing a space as a link', () => {
    expect(inlineLinks('[x](a b)')).toEqual([{ kind: 'text', text: '[x](a b)' }]);
  });
});
