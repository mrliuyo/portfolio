// Hash routes, so the site works on GitHub Pages without server rewrites.
export type Route =
  | { name: 'home' }
  | { name: 'projects'; category: string | null }
  | { name: 'project'; slug: string }
  | { name: 'about' }
  | { name: 'contact' }
  | { name: 'admin'; tab: string }
  | { name: 'notfound' };

export const ADMIN_TABS = ['dashboard', 'site', 'projects', 'hero', 'messages', 'data'] as const;

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, '');
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  if (parts.length === 0) return { name: 'home' };
  if (parts[0] === 'projects') {
    if (parts.length === 1) return { name: 'projects', category: new URLSearchParams(query).get('cat') };
    if (parts.length === 2) return { name: 'project', slug: parts[1] };
  }
  if (parts.length === 1 && parts[0] === 'about') return { name: 'about' };
  if (parts.length === 1 && parts[0] === 'contact') return { name: 'contact' };
  if (parts[0] === 'admin' && parts.length <= 2) {
    const tab = parts[1] ?? 'dashboard';
    if ((ADMIN_TABS as readonly string[]).includes(tab)) return { name: 'admin', tab };
  }
  return { name: 'notfound' };
}

export const href = {
  home: () => '#/',
  projects: (cat?: string) => (cat && cat !== '全部' ? `#/projects?cat=${encodeURIComponent(cat)}` : '#/projects'),
  project: (slug: string) => `#/projects/${encodeURIComponent(slug)}`,
  about: () => '#/about',
  contact: () => '#/contact',
  admin: (tab = 'dashboard') => (tab === 'dashboard' ? '#/admin' : `#/admin/${tab}`),
};

/** Index of the previous / next item, wrapping around. */
export const wrap = (i: number, n: number) => ((i % n) + n) % n;

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
