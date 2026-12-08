// Per-page <title> and meta tags.
// Note: Google runs JavaScript, so these help search results. Facebook / LINE link previews do NOT
// run JavaScript; they only read the static tags in index.html. See docs/接案準備清單.md.

function tag(attr: 'name' | 'property', key: string): HTMLMetaElement {
  let m = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.append(m); }
  return m;
}

const abs = (u: string) => new URL(u, location.href).href;

/** Search engines show about 150 characters of description. */
export const clip = (s: string, n = 150) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

export function setMeta(o: { title: string; description: string; image?: string; noindex?: boolean }) {
  const desc = clip(o.description.replace(/\s+/g, ' ').trim());
  document.title = o.title;
  tag('name', 'description').content = desc;
  tag('property', 'og:title').content = o.title;
  tag('property', 'og:description').content = desc;
  tag('property', 'og:url').content = location.href;
  if (o.image && !o.image.startsWith('data:')) tag('property', 'og:image').content = abs(o.image);
  tag('name', 'twitter:card').content = 'summary_large_image';
  tag('name', 'robots').content = o.noindex ? 'noindex, nofollow' : 'index, follow';
}
