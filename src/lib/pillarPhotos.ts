// Which photos a gift card shows.
//
// A card lays its photos out one wide frame over two smaller ones (or, in the
// `rows` layout, one large frame beside two stacked). More than three would
// break that arrangement, so extras are ignored rather than squeezed in, and a
// blank entry the CMS left behind is skipped rather than rendered as a broken
// image.

/** The most photos a gift card arranges. */
export const MAX_PILLAR_PHOTOS = 3;

export function shownPillarPhotos(photos?: ReadonlyArray<string | null | undefined>): string[] {
  return (photos ?? [])
    .filter((src): src is string => typeof src === 'string' && src.trim().length > 0)
    .slice(0, MAX_PILLAR_PHOTOS);
}
