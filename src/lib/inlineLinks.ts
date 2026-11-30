// Inline links inside a line of editable copy, written as markdown —
// `[label](href)` — so an editor can link one phrase in a sentence without the
// CMS field having to accept raw HTML.
//
// Pure and framework-free: it splits the text into plain and link segments and
// leaves rendering to the component, which writes each one as text (never
// innerHTML). A malformed bracket pair stays as literal text rather than
// failing, so a typo costs a visible "[" on the page, not the build.

export type InlineSegment =
  | { kind: 'text'; text: string }
  | { kind: 'link'; text: string; href: string };

const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;

export function inlineLinks(text?: string): InlineSegment[] {
  if (!text) return [];
  const segments: InlineSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const start = match.index ?? 0;
    if (start > last) segments.push({ kind: 'text', text: text.slice(last, start) });
    segments.push({ kind: 'link', text: match[1], href: match[2] });
    last = start + match[0].length;
  }
  if (last < text.length) segments.push({ kind: 'text', text: text.slice(last) });
  return segments;
}
