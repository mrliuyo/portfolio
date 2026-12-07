import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { esc, href, parseRoute, wrap } from '../src/router';
import { CATEGORIES, HERO, PROJECTS } from '../src/data';

describe('router', () => {
  it('parses every route', () => {
    expect(parseRoute('')).toEqual({ name: 'home' });
    expect(parseRoute('#/')).toEqual({ name: 'home' });
    expect(parseRoute('#/projects')).toEqual({ name: 'projects', category: null });
    expect(parseRoute('#/projects?cat=%E9%81%8A%E6%88%B2')).toEqual({ name: 'projects', category: '遊戲' });
    expect(parseRoute('#/projects/sudoku')).toEqual({ name: 'project', slug: 'sudoku' });
    expect(parseRoute('#/about')).toEqual({ name: 'about' });
    expect(parseRoute('#/contact')).toEqual({ name: 'contact' });
    expect(parseRoute('#/nope')).toEqual({ name: 'notfound' });
    expect(parseRoute('#/projects/a/b')).toEqual({ name: 'notfound' });
  });
  it('links round-trip through the parser', () => {
    for (const p of PROJECTS) expect(parseRoute(href.project(p.slug))).toEqual({ name: 'project', slug: p.slug });
    for (const c of CATEGORIES.slice(1)) expect(parseRoute(href.projects(c))).toEqual({ name: 'projects', category: c });
    expect(href.projects('全部')).toBe('#/projects');
  });
  it('wraps indexes both ways', () => {
    expect(wrap(-1, 3)).toBe(2);
    expect(wrap(3, 3)).toBe(0);
  });
  it('escapes HTML', () => expect(esc(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;'));
});

describe('data', () => {
  it('slugs are unique and URL-safe', () => {
    const slugs = PROJECTS.map(p => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });
  it('every image file exists', () => {
    for (const p of PROJECTS)
      for (const src of [p.cover, ...p.images.map(i => i.src)])
        expect(existsSync(resolve(__dirname, '../public', src.replace(/^\.\//, ''))), src).toBe(true);
  });
  it('home slides point at real projects and real images', () => {
    expect(HERO.length).toBeGreaterThan(1);
    for (const h of HERO) {
      expect(PROJECTS.some(p => p.slug === h.slug), h.slug).toBe(true);
      expect(existsSync(resolve(__dirname, '../public', h.image.replace(/^\.\//, ''))), h.image).toBe(true);
    }
  });
  it('every project has a summary, at least one section and one image', () => {
    for (const p of PROJECTS) {
      expect(p.summary.length).toBeGreaterThan(10);
      expect(p.sections.length).toBeGreaterThan(0);
      expect(p.images.length).toBeGreaterThan(0);
    }
  });
});
