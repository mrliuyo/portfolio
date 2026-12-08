import { describe, it, expect } from 'vitest';
import { defaults, safeUrl, validate, categories } from '../src/store';
import { sectionsToText, textToSections, textToSocial, splitList, dataUrlBytes } from '../src/format';
import { parseRoute, href } from '../src/router';
import { clip } from '../src/seo';

describe('safeUrl', () => {
  it('keeps safe URLs', () => {
    expect(safeUrl('https://a.com/x')).toBe('https://a.com/x');
    expect(safeUrl('./works/a.webp')).toBe('./works/a.webp');
    expect(safeUrl('data:image/webp;base64,AAAA')).toBe('data:image/webp;base64,AAAA');
  });
  it('drops anything that could run script or break out of an attribute', () => {
    for (const bad of ['javascript:alert(1)', 'https://a.com/"onerror=x', "./a.png') x", 'data:text/html;base64,AAAA', '/etc/x', 'https://a.com/ a'])
      expect(safeUrl(bad), bad).toBe('');
  });
});

describe('validate', () => {
  it('accepts the defaults unchanged', () => {
    expect(validate(defaults())).toEqual(defaults());
  });
  it('rejects broken or hostile content', () => {
    expect(validate(null)).toBeNull();
    expect(validate({ site: {}, projects: [], hero: [] })).toBeNull();
    const dupe = defaults(); dupe.projects.push(dupe.projects[0]);
    expect(validate(dupe)).toBeNull();
    const badSlug = defaults(); badSlug.projects[0].slug = 'Bad Slug';
    expect(validate(badSlug)).toBeNull();
  });
  it('cleans unsafe links instead of keeping them', () => {
    const c = defaults();
    c.projects[0].live = 'javascript:alert(1)';
    c.site.social.push({ label: 'x', url: 'javascript:alert(1)' });
    const v = validate(c)!;
    expect(v.projects[0].live).toBeUndefined();
    expect(v.site.social.some(s => s.label === 'x')).toBe(false);
  });
  it('drops home slides whose project is gone', () => {
    const c = defaults();
    c.projects = c.projects.filter(p => p.slug !== 'sudoku');
    expect(validate(c)!.hero.every(h => h.slug !== 'sudoku')).toBe(true);
  });
  it('lists categories with 全部 first', () => {
    expect(categories(defaults().projects)[0]).toBe('全部');
  });
});

describe('text formats', () => {
  it('round-trips project sections', () => {
    for (const p of defaults().projects) expect(textToSections(sectionsToText(p.sections))).toEqual(p.sections);
  });
  it('parses headings and paragraphs', () => {
    expect(textToSections('開場\n\n## 玩法\n第一段\n\n第二段\r\n\r\n## 空的')).toEqual([
      { paras: ['開場'] }, { heading: '玩法', paras: ['第一段', '第二段'] }, { heading: '空的', paras: [] },
    ]);
  });
  it('parses social lines and lists', () => {
    expect(textToSocial('GitHub | https://github.com/x\n\n壞掉的一行')).toEqual([{ label: 'GitHub', url: 'https://github.com/x' }]);
    expect(splitList('PixiJS, TypeScript，Vite、 ')).toEqual(['PixiJS', 'TypeScript', 'Vite']);
    expect(dataUrlBytes('data:image/webp;base64,AAAA')).toBe(3);
  });
});

describe('admin routes and meta', () => {
  it('parses admin tabs', () => {
    expect(parseRoute('#/admin')).toEqual({ name: 'admin', tab: 'dashboard' });
    expect(parseRoute(href.admin('projects'))).toEqual({ name: 'admin', tab: 'projects' });
    expect(parseRoute('#/admin/nope')).toEqual({ name: 'notfound' });
  });
  it('clips long descriptions', () => {
    expect(clip('a'.repeat(200)).length).toBe(150);
    expect(clip('短')).toBe('短');
  });
});
