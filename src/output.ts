import type { HighlightOptions, TermMatch, TextPart } from "./types.js";

/** Cuts a text at its matches, which are in the order of their starts. Overlapping matches share one part. */
export function toParts(text: string, matches: readonly TermMatch[]): TextPart[] {
  const parts: TextPart[] = [];
  const add = (start: number, end: number, inside: TermMatch[]) => {
    if (end > start) parts.push({ text: text.slice(start, end), start, end, matches: inside });
  };
  let done = 0;
  for (let i = 0; i < matches.length; ) {
    const { start } = matches[i] as TermMatch;
    let { end } = matches[i] as TermMatch;
    let j = i + 1;
    for (; j < matches.length && (matches[j] as TermMatch).start < end; j++) {
      end = Math.max(end, (matches[j] as TermMatch).end);
    }
    add(done, start, []);
    add(start, end, matches.slice(i, j));
    done = end;
    i = j;
  }
  add(done, text.length, []);
  return parts;
}

/** Replaces each match that does not overlap an earlier one. */
export function replaceMatches(
  text: string,
  matches: readonly TermMatch[],
  by: string | ((match: TermMatch, matched: string) => string),
): string {
  let out = "";
  let done = 0;
  for (const match of matches) {
    if (match.start < done) continue;
    out += text.slice(done, match.start);
    out += typeof by === "string" ? by : by(match, text.slice(match.start, match.end));
    done = match.end;
  }
  return out + text.slice(done);
}

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c] as string);
const NAME = /^[A-Za-z][A-Za-z0-9-]*$/;

function name(value: string): string {
  if (!NAME.test(value))
    throw new TypeError(`korasiku: ${JSON.stringify(value)} is not a name of an element or attribute`);
  return value;
}

/** Escaped HTML with an element around each matched part. */
export function toHtml(parts: readonly TextPart[], options: HighlightOptions = {}): string {
  const tag = name(options.tag ?? "mark");
  return parts
    .map(({ text, matches }) => {
      const first = matches[0];
      if (!first) return escapeHtml(text);
      const attributes = { ...(options.className ? { class: options.className } : {}), ...options.attributes?.(first) };
      const written = Object.entries(attributes)
        .map(([key, value]) => ` ${name(key)}="${escapeHtml(value)}"`)
        .join("");
      return `<${tag}${written}>${escapeHtml(text)}</${tag}>`;
    })
    .join("");
}
