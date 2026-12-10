// Plain-text helpers for the documents: ASCII only, fixed width, upper case, like something that
// came out of a legacy printer. Everything here is pure so the layout can be tested line by line.

export const WIDTH = 80;

const REPLACEMENTS: Array<[RegExp, string]> = [
  [/×/g, 'X'], [/[–—−]/g, '-'], [/→/g, '->'], [/←/g, '<-'],
  [/°\s?C/g, 'C'], [/°/g, ''], [/[‘’]/g, "'"], [/[“”]/g, '"'],
  [/•/g, '-'], [/ß/g, 'SS'], [/æ/g, 'AE'], [/Æ/g, 'AE'], [/ø/g, 'O'], [/Ø/g, 'O'],
  [/ł/g, 'L'], [/Ł/g, 'L'], [/đ/g, 'D'], [/Đ/g, 'D'], [/…/g, '...'], [/ /g, ' ']
];

/** Upper-case ASCII: accents are dropped (KRUEGER -> KRUGER), symbols are spelled out, anything else becomes "?". */
export const ascii = (value: unknown): string => {
  let text = String(value ?? '');
  for (const [pattern, replacement] of REPLACEMENTS) text = text.replace(pattern, replacement);
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^\x20-\x7e]/g, '?');
};

/** Cut to a width (no ellipsis: a legacy printer just stops). */
export const fit = (value: unknown, width: number): string => ascii(value).slice(0, width);
export const left = (value: unknown, width: number): string => fit(value, width).padEnd(width);
export const right = (value: unknown, width: number): string => fit(value, width).padStart(width);

/** A rule with a title in it: "---- MAIN DECK -----------...". */
export const rule = (title = '', fill = '-', width = WIDTH): string => {
  if (!title) return fill.repeat(width);
  const head = `${fill.repeat(4)} ${ascii(title)} `;
  return head + fill.repeat(Math.max(0, width - head.length));
};

/** Text on the left and text on the right of one line. */
export const split = (a: unknown, b: unknown, width = WIDTH): string => {
  const l = ascii(a);
  const r = ascii(b);
  const gap = Math.max(1, width - l.length - r.length);
  return (l + ' '.repeat(gap) + r).slice(0, width);
};

/** Word-wrap with a first-line prefix and a hanging indent. */
export const wrap = (value: unknown, first = '', indent = ' '.repeat(first.length), width = WIDTH): string[] => {
  const words = ascii(value).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = first;
  let empty = true;
  for (const word of words) {
    const candidate = empty ? line + word : `${line} ${word}`;
    if (candidate.length > width && !empty) {
      lines.push(line);
      line = indent + word;
    } else {
      line = candidate;
    }
    empty = false;
    while (line.length > width) { lines.push(line.slice(0, width)); line = indent + line.slice(width); }
  }
  lines.push(line);
  return lines;
};

/** Items separated by spaces, wrapped under a label: "EMPTY: PL PR R". */
export const list = (label: string, items: string[], indent = '', width = WIDTH): string[] =>
  wrap(items.join(' '), `${indent}${ascii(label)} `, indent + ' '.repeat(ascii(label).length + 1), width);

export const whole = (n: number): string => String(Math.round(n));

/** "06DEC2026" from a Date, in UTC. */
export const dayCode = (date: Date): string => {
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${String(date.getUTCDate()).padStart(2, '0')}${months[date.getUTCMonth()]}${date.getUTCFullYear()}`;
};

/** "0145Z" from a Date, in UTC. */
export const zuluTime = (date: Date): string =>
  `${String(date.getUTCHours()).padStart(2, '0')}${String(date.getUTCMinutes()).padStart(2, '0')}Z`;
