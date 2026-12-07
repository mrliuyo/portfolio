import './style.css';
import { PROJECTS, SITE } from './data';
import { parseRoute, wrap } from './router';
import { aboutView, contactView, homeView, notFoundView, projectsView, projectView, shell } from './views';

const app = document.getElementById('app')!;
app.innerHTML = shell();
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
const page = $('#page');

// ---------- menu (lives for the whole visit) ----------
const burger = $<HTMLButtonElement>('.burger'), menu = $('.menu');
function setMenu(open: boolean) {
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
  document.body.classList.toggle('menu-open', open);
  if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('on')); }
  else { menu.classList.remove('on'); setTimeout(() => { if (!menu.classList.contains('on')) menu.hidden = true; }, 350); }
}
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', e => { if ((e.target as Element).closest('a')) setMenu(false); });

// ---------- lightbox (shared) ----------
const lb = $('.lightbox'), lbImg = $<HTMLImageElement>('img', lb), lbCap = $('figcaption', lb);
let lbList: { src: string; caption: string }[] = [], lbIdx = 0, lbReturn: HTMLElement | null = null;
function lbShow(i: number) {
  lbIdx = wrap(i, lbList.length);
  lbImg.src = lbList[lbIdx].src; lbImg.alt = lbList[lbIdx].caption;
  lbCap.textContent = `${lbList[lbIdx].caption}　${lbIdx + 1} / ${lbList.length}`;
}
function lbOpen(list: typeof lbList, i: number) {
  lbList = list; lbReturn = document.activeElement as HTMLElement; lbShow(i);
  lb.hidden = false; document.body.classList.add('lb-open'); $<HTMLButtonElement>('.lb-close', lb).focus();
}
function lbClose() { lb.hidden = true; document.body.classList.remove('lb-open'); lbReturn?.focus(); }
$('.lb-close', lb).addEventListener('click', lbClose);
$('.lb-prev', lb).addEventListener('click', () => lbShow(lbIdx - 1));
$('.lb-next', lb).addEventListener('click', () => lbShow(lbIdx + 1));
lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });

document.addEventListener('keydown', e => {
  if (!lb.hidden) {
    if (e.key === 'Escape') lbClose();
    else if (e.key === 'ArrowLeft') lbShow(lbIdx - 1);
    else if (e.key === 'ArrowRight') lbShow(lbIdx + 1);
    return;
  }
  if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') setMenu(false);
});

// ---------- per-page behaviour; everything is torn down through `signal` ----------
let pageAc = new AbortController();

function heroSlideshow(signal: AbortSignal) {
  const imgs = [...page.querySelectorAll<HTMLImageElement>('.hero-bg img')];
  if (imgs.length < 2) return;
  let i = 0;
  const t = setInterval(() => { imgs[i].classList.remove('on'); i = wrap(i + 1, imgs.length); imgs[i].classList.add('on'); }, 4000);
  signal.addEventListener('abort', () => clearInterval(t));
}

function slider(root: HTMLElement, images: { src: string; caption: string }[], signal: AbortSignal) {
  const track = $('.track', root), cap = $('.slider-cap', root), count = $('.slider-count', root);
  let i = 0;
  const go = (n: number) => {
    i = wrap(n, images.length);
    track.style.transform = `translateX(${-i * 100}%)`;
    cap.textContent = images[i].caption;
    count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(images.length).padStart(2, '0')}`;
  };
  const opt = { signal };
  $('.prev', root).addEventListener('click', () => go(i - 1), opt);
  $('.next', root).addEventListener('click', () => go(i + 1), opt);
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
  }, opt);
  // swipe: a horizontal drag of more than 40px changes slide, a tap opens the lightbox
  let x0 = 0, dragging = false;
  track.addEventListener('pointerdown', e => { x0 = e.clientX; dragging = true; }, opt);
  track.addEventListener('pointerup', e => {
    if (!dragging) return; dragging = false;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
    else if ((e.target as HTMLElement).dataset.open) lbOpen(images, i);
  }, opt);
  track.addEventListener('dragstart', e => e.preventDefault(), opt);
  go(0);
}

function reveal(signal: AbortSignal) {
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12 });
  page.querySelectorAll('.reveal').forEach(el => io.observe(el));
  signal.addEventListener('abort', () => io.disconnect());
}

function contactForm(signal: AbortSignal) {
  const f = page.querySelector<HTMLFormElement>('.form');
  if (!f) return;
  f.addEventListener('submit', e => {
    e.preventDefault();
    const name = (f.elements.namedItem('name') as HTMLInputElement).value.trim();
    const msg = (f.elements.namedItem('msg') as HTMLTextAreaElement).value.trim();
    f.classList.toggle('err', !name || !msg);
    if (!name || !msg) return;
    location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('來自作品集網站：' + name)}&body=${encodeURIComponent(msg)}`;
  }, { signal });
}

function render() {
  pageAc.abort();
  pageAc = new AbortController();
  const signal = pageAc.signal;
  const r = parseRoute(location.hash);
  let title = SITE.name;
  let html: string;
  if (r.name === 'home') html = homeView();
  else if (r.name === 'projects') { html = projectsView(r.category); title = `作品｜${SITE.name}`; }
  else if (r.name === 'project') {
    const p = PROJECTS.find(x => x.slug === r.slug);
    html = p ? projectView(p) : notFoundView();
    title = p ? `${p.title}｜${SITE.name}` : `找不到頁面｜${SITE.name}`;
  }
  else if (r.name === 'about') { html = aboutView(); title = `關於｜${SITE.name}`; }
  else if (r.name === 'contact') { html = contactView(); title = `聯絡｜${SITE.name}`; }
  else { html = notFoundView(); title = `找不到頁面｜${SITE.name}`; }

  page.innerHTML = `<div class="view">${html}</div>`;
  document.title = title;
  document.body.dataset.route = r.name;
  window.scrollTo(0, 0);

  heroSlideshow(signal);
  reveal(signal);
  contactForm(signal);
  if (r.name === 'project') {
    const p = PROJECTS.find(x => x.slug === r.slug);
    const s = page.querySelector<HTMLElement>('.slider');
    if (p && s) slider(s, p.images, signal);
    page.querySelector('.cover img')?.addEventListener('click', () => p && lbOpen(p.images, 0), { signal });
  }
}

window.addEventListener('hashchange', render);
render();
