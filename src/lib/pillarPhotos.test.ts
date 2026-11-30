import { describe, it, expect } from 'vitest';
import { shownPillarPhotos, MAX_PILLAR_PHOTOS } from './pillarPhotos';

describe('shownPillarPhotos', () => {
  // A card with no photos field shows none.
  it('returns an empty list when photos are absent', () => {
    expect(shownPillarPhotos(undefined)).toEqual([]);
    expect(shownPillarPhotos([])).toEqual([]);
  });

  // Up to three photos pass through in their authored order.
  it('keeps up to three photos in order', () => {
    expect(shownPillarPhotos(['/a.jpg', '/b.jpg', '/c.jpg'])).toEqual(['/a.jpg', '/b.jpg', '/c.jpg']);
  });

  // A fourth photo would break the one-over-two arrangement, so it is dropped.
  it('drops photos past the cap', () => {
    const shown = shownPillarPhotos(['/a.jpg', '/b.jpg', '/c.jpg', '/d.jpg']);
    expect(shown).toHaveLength(MAX_PILLAR_PHOTOS);
    expect(shown).not.toContain('/d.jpg');
  });

  // Blank entries left by the CMS are skipped before the cap is applied.
  it('skips blank entries before capping', () => {
    expect(shownPillarPhotos(['', '/a.jpg', '  ', null, '/b.jpg', undefined, '/c.jpg', '/d.jpg'])).toEqual([
      '/a.jpg',
      '/b.jpg',
      '/c.jpg',
    ]);
  });
});
