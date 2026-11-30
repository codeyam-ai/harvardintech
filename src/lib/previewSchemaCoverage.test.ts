import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

// A preview entry is hidden from listings by its `previewOf` marker — but only
// if the collection's schema KEEPS that marker. Zod strips undeclared keys, so a
// collection whose schema does not spread `sitePreviewFields` silently loses
// `previewOf` at build time, and `publishedEntries` then lists the preview as an
// ordinary live entry. That is how a CMS preview of a draft Momentum Fund
// section ended up as a visible band on the public /donate page.
//
// This reads the real content tree and the real `config.ts`, so it fails the
// moment a preview lands in a collection whose schema would leak it.

const ROOT = path.resolve(__dirname, '../..');
const CONTENT = path.join(ROOT, 'src/content');
const CONFIG = fs.readFileSync(path.join(CONTENT, 'config.ts'), 'utf8');

/** Collection ids whose folder holds at least one entry carrying `previewOf`. */
function collectionsWithPreviews(): string[] {
  return fs
    .readdirSync(CONTENT, { withFileTypes: true })
    .filter((dir) => dir.isDirectory())
    .map((dir) => dir.name)
    .filter((name) =>
      fs
        .readdirSync(path.join(CONTENT, name))
        .filter((file) => file.endsWith('.md'))
        .some((file) =>
          /^previewOf:/m.test(fs.readFileSync(path.join(CONTENT, name, file), 'utf8')),
        ),
    );
}

/** The source of the `defineCollection` block whose loader globs `id`. */
function schemaBlock(id: string): string | undefined {
  const blocks = CONFIG.split(/^const \w+ = defineCollection\(/m).slice(1);
  return blocks.find((block) => block.includes(`collectionGlob('${id}')`));
}

describe('collections holding preview entries keep the preview marker', () => {
  // Guard against the test passing vacuously because the scan found nothing.
  it('finds at least one collection with a preview entry to check', () => {
    expect(collectionsWithPreviews().length).toBeGreaterThan(0);
  });

  // Every collection that has a preview must declare the preview fields, or
  // the preview shows on the live site as if it were published.
  it('declares sitePreviewFields on every such collection’s schema', () => {
    const leaking = collectionsWithPreviews().filter(
      (id) => !schemaBlock(id)?.includes('...sitePreviewFields'),
    );
    expect(leaking).toEqual([]);
  });
});
