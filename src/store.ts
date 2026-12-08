// Content store for the DEMO admin.
// The site starts from the defaults in data.ts; anything saved in the admin is kept in this
// browser's localStorage and overrides them. Nothing leaves the browser: this is a demo, not a CMS.
import { HERO, PROJECTS, SITE, type HeroSlide, type Project } from './data';

export type Site = { name: string; short: string; tagline: string; intro: string; email: string; location: string; social: { label: string; url: string }[] };
export interface Content { site: Site; projects: Project[]; hero: HeroSlide[] }
export interface Message { id: string; name: string; contact: string; msg: string; at: number; read: boolean }

const CONTENT_KEY = 'portfolio-demo-content-v1';
const MSG_KEY = 'portfolio-demo-messages-v1';

const storage = (): Storage | null => {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
};

export const defaults = (): Content => structuredClone({ site: SITE, projects: PROJECTS, hero: HERO });

// ---------- validation: anything imported or loaded must look like Content ----------
const isStr = (v: unknown): v is string => typeof v === 'string';
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const SLUG_RE = /^[a-z0-9-]+$/;

/** Only URLs that are safe inside src/href/url(): http(s), site-relative, or an embedded image. */
export function safeUrl(u: string): string {
  const s = u.trim();
  if (/["'()<>\s\\]/.test(s)) return '';
  if (/^https?:\/\//i.test(s) || /^\.\//.test(s) || /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(s)) return s;
  return '';
}

function checkProject(p: unknown): Project | null {
  if (!isObj(p)) return null;
  const { slug, title, subtitle, category, year, tech, cover, images, summary, sections } = p;
  if (!isStr(slug) || !SLUG_RE.test(slug) || !isStr(title) || !isStr(subtitle) || !isStr(category) || typeof year !== 'number') return null;
  if (!Array.isArray(tech) || !tech.every(isStr) || !isStr(cover) || !isStr(summary)) return null;
  if (!Array.isArray(images) || !images.every(i => isObj(i) && isStr(i.src) && isStr(i.caption))) return null;
  if (!Array.isArray(sections) || !sections.every(s => isObj(s) && Array.isArray(s.paras) && s.paras.every(isStr) && (s.heading === undefined || isStr(s.heading)))) return null;
  const out: Project = {
    slug, title, subtitle, category, year, tech: [...tech] as string[], cover: safeUrl(cover), summary,
    images: (images as { src: string; caption: string }[]).map(i => ({ src: safeUrl(i.src), caption: i.caption })).filter(i => i.src),
    sections: (sections as { heading?: string; paras: string[] }[]).map(s => (s.heading ? { heading: s.heading, paras: [...s.paras] } : { paras: [...s.paras] })),
  };
  if (isStr(p.live) && safeUrl(p.live)) out.live = safeUrl(p.live);
  if (isStr(p.repo) && safeUrl(p.repo)) out.repo = safeUrl(p.repo);
  if (p.embed === true) out.embed = true;
  return out;
}

export function validate(x: unknown): Content | null {
  if (!isObj(x) || !isObj(x.site) || !Array.isArray(x.projects) || !Array.isArray(x.hero)) return null;
  const s = x.site;
  const keys = ['name', 'short', 'tagline', 'intro', 'email', 'location'] as const;
  if (!keys.every(k => isStr(s[k])) || !Array.isArray(s.social)) return null;
  const site: Site = {
    name: s.name as string, short: s.short as string, tagline: s.tagline as string, intro: s.intro as string,
    email: s.email as string, location: s.location as string,
    social: (s.social as unknown[]).filter((v): v is { label: string; url: string } => isObj(v) && isStr(v.label) && isStr(v.url) && !!safeUrl(v.url)),
  };
  const projects = x.projects.map(checkProject);
  if (projects.some(p => !p)) return null;
  const ps = projects as Project[];
  if (new Set(ps.map(p => p.slug)).size !== ps.length) return null;
  const hero = x.hero.filter((h): h is HeroSlide =>
    isObj(h) && isStr(h.slug) && ps.some(p => p.slug === h.slug) && isStr(h.image) && !!safeUrl(h.image) && typeof h.year === 'number' && isStr(h.title) && isStr(h.desc));
  return { site, projects: ps, hero: hero.map(h => ({ ...h, image: safeUrl(h.image) })) };
}

// ---------- the live content ----------
function load(): Content {
  const raw = storage()?.getItem(CONTENT_KEY);
  if (raw) { try { const c = validate(JSON.parse(raw)); if (c) return c; } catch { /* fall through */ } }
  return defaults();
}

/** The content the site renders. Always read properties at render time: save() swaps them. */
export const content: Content = load();

export const isCustomised = () => !!storage()?.getItem(CONTENT_KEY);

/** Throws if the browser refuses (usually: storage full because of large uploaded images). */
export function save(next: Content) {
  const c = validate(next);
  if (!c) throw new Error('資料格式不正確');
  storage()?.setItem(CONTENT_KEY, JSON.stringify(c));
  Object.assign(content, c);
}

export function resetContent() {
  storage()?.removeItem(CONTENT_KEY);
  Object.assign(content, defaults());
}

export const categories = (projects: Project[] = content.projects) => ['全部', ...Array.from(new Set(projects.map(p => p.category)))];

/** Rough size of what the demo keeps in localStorage (browsers allow about 5 MB). */
export function usedBytes() {
  const st = storage();
  if (!st) return 0;
  return [CONTENT_KEY, MSG_KEY].reduce((n, k) => n + (st.getItem(k)?.length ?? 0) * 2, 0);
}

// ---------- contact messages ----------
export function messages(): Message[] {
  try {
    const list = JSON.parse(storage()?.getItem(MSG_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter(m => isObj(m) && isStr(m.id) && isStr(m.msg)) : [];
  } catch { return []; }
}
const putMessages = (list: Message[]) => storage()?.setItem(MSG_KEY, JSON.stringify(list));
export function addMessage(m: Pick<Message, 'name' | 'contact' | 'msg'>) {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  putMessages([{ id, ...m, at: Date.now(), read: false }, ...messages()]);
}
export const setRead = (id: string, read: boolean) => putMessages(messages().map(m => (m.id === id ? { ...m, read } : m)));
export const deleteMessage = (id: string) => putMessages(messages().filter(m => m.id !== id));
