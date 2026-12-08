// Plain-text formats the admin uses, so a client can edit without touching JSON.
import type { Section } from './data';

/**
 * Project body text:
 *   paragraphs separated by a blank line;
 *   a line starting with "## " starts a new section with that heading.
 */
export function sectionsToText(sections: Section[]): string {
  return sections
    .map(s => [s.heading ? `## ${s.heading}` : '', ...s.paras].filter(Boolean).join('\n\n'))
    .join('\n\n');
}

export function textToSections(text: string): Section[] {
  const out: Section[] = [];
  let cur: Section | null = null;
  for (const block of text.replace(/\r\n?/g, '\n').split(/\n\s*\n/)) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines[0].startsWith('## ')) {
      cur = { heading: lines[0].slice(3).trim(), paras: [] };
      out.push(cur);
      const rest = lines.slice(1).join('');
      if (rest) cur.paras.push(rest);
    } else {
      if (!cur) { cur = { paras: [] }; out.push(cur); }
      cur.paras.push(lines.join(''));
    }
  }
  return out;
}

/** "GitHub | https://github.com/x" per line. */
export const socialToText = (list: { label: string; url: string }[]) => list.map(s => `${s.label} | ${s.url}`).join('\n');
export function textToSocial(text: string) {
  return text.split('\n').map(l => l.split('|').map(x => x.trim())).filter(([l, u]) => l && u).map(([label, url]) => ({ label, url }));
}

export const splitList = (s: string) => s.split(/[,，、]/).map(x => x.trim()).filter(Boolean);

export function fmtBytes(n: number) {
  return n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(2)} MB`;
}

/** Size in bytes of the data a data: URL holds. */
export const dataUrlBytes = (u: string) => Math.round((u.length - u.indexOf(',') - 1) * 3 / 4);
