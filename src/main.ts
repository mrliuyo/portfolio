import './style.css';
import { adminView, mountAdmin } from './admin';
import { setMeta } from './seo';
import { addMessage, content } from './store';
import { parseRoute, wrap } from './router';
import { aboutView, chrome, contactView, homeView, notFoundView, projectsView, projectView, shell } from './views';

const app = document.getElementById('app')!;
app.innerHTML = shell();
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const reflow = (el: Element) => void el.getBoundingClientRect();
const page = $('#page');

// ---------- preloader: logo sharpens out of a blur, bar fills, everything fades ----------
function loadImages(srcs: string[]) {
  return Promise.all(srcs.map(src => new Promise<void>(r => { const im = new Image(); im.onload = im.onerror = () => r(); im.src = src; })));
}
async function intro() {
  const pre = $('.pre');
  document.body.classList.add('no-scroll');
  const firstRoute = parseRoute(location.hash).name;
  await loadImages(firstRoute === 'home' ? content.hero.map(h => h.image) : []);
  pre.classList.add('go');                 // logo: 1.2s
  await wait(700);
  pre.classList.add('fill');               // bar: 1s, starts 0.5s before the logo ends
  await wait(1000);
  pre.classList.add('out');                // fade: 1s
  document.body.classList.remove('no-scroll');
  setTimeout(() => pre.remove(), 1000);
}
const introDone = intro();

// ---------- black panel that sweeps up through the screen (menu toggle, page change) ----------
const ef = $('.ef');
function playEf() {
  ef.classList.remove('on'); reflow(ef); ef.classList.add('on');
}
ef.addEventListener('animationend', () => ef.classList.remove('on'));

// ---------- cursor: orange dot, grows over anything clickable, ripples on click ----------
const cursor = $('.cursor');
if (matchMedia('(pointer:fine)').matches) {
  document.body.classList.add('has-cursor');
  addEventListener('mousemove', e => { cursor.style.left = e.clientX + 'px'; cursor.style.top = e.clientY + 'px'; cursor.classList.add('shown'); });
  document.addEventListener('mouseleave', () => cursor.classList.remove('shown'));
  document.addEventListener('mouseover', e => cursor.classList.toggle('zoom', !!(e.target as Element).closest?.('a, button, .zoom')));
  addEventListener('mousedown', () => { cursor.classList.remove('active'); reflow(cursor); cursor.classList.add('active'); });
  cursor.addEventListener('animationend', () => cursor.classList.remove('active'));
}

// ---------- menu (lives for the whole visit) ----------
const burger = $<HTMLButtonElement>('.burger'), menu = $('.menu');
const menuOpen = () => burger.getAttribute('aria-expanded') === 'true';
function setMenu(open: boolean, sweep = true) {
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
  document.body.classList.toggle('menu-open', open);
  menu.classList.toggle('show', open);
  menu.inert = !open;
  if (sweep) playEf();
}
burger.addEventListener('click', () => setMenu(!menuOpen()));
menu.addEventListener('click', e => { if ((e.target as Element).closest('a[href^="#"]')) setMenu(false, false); });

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

let pageKeys: ((e: KeyboardEvent) => void) | null = null;
document.addEventListener('keydown', e => {
  if (!lb.hidden) {
    if (e.key === 'Escape') lbClose();
    else if (e.key === 'ArrowLeft') lbShow(lbIdx - 1);
    else if (e.key === 'ArrowRight') lbShow(lbIdx + 1);
    return;
  }
  if (e.key === 'Escape' && menuOpen()) { setMenu(false); return; }
  if (!menuOpen()) pageKeys?.(e);
});

// ---------- per-page behaviour; everything is torn down through `signal` ----------
let pageAc = new AbortController();

/**
 * Full-screen home slider.
 * Images slide sideways (1.2s) while the picture inside each slide lags behind at 70% (parallax);
 * captions cross-fade, the title rises letter by letter, the rest rises line by line.
 * Autoplay every 6s (the ring on the "next" button shows the countdown), rewinding after the last.
 * Arrows, dots, keyboard, mouse wheel and drag all work.
 */
function heroSlider(root: HTMLElement, signal: AbortSignal) {
  const track = $('.hs-track', root), ring = $('.ring', root);
  const imgs = [...root.querySelectorAll<HTMLElement>('.hs-img')];
  const caps = [...root.querySelectorAll<HTMLElement>('.hs-cap')];
  const dots = [...root.querySelectorAll<HTMLButtonElement>('.hs-dots button')];
  if (!imgs.length) return;
  const n = imgs.length, SPEED = 1200, DELAY = 6000, PARALLAX = 0.7;
  let i = 0, animating = false, started = false, autoT = 0, endT = 0;

  const place = (pos: number, ms: number) => {
    const w = root.clientWidth, tr = ms ? `transform ${ms}ms ease` : 'none';
    track.style.transition = tr;
    track.style.transform = `translate3d(${-pos * w}px,0,0)`;
    imgs.forEach((im, k) => { im.style.transition = tr; im.style.transform = `translate3d(${(pos - k) * PARALLAX * w}px,0,0)`; });
  };
  const showCaption = (k: number) => {
    caps.forEach((c, j) => {
      c.classList.toggle('on', j === k);
      c.setAttribute('aria-hidden', String(j !== k));
      $<HTMLAnchorElement>('a', c).tabIndex = j === k ? 0 : -1;
    });
    dots.forEach((d, j) => { d.classList.toggle('on', j === k); d.setAttribute('aria-current', String(j === k)); });
  };
  const stopAuto = () => { clearTimeout(autoT); ring.classList.remove('run'); };
  const startAuto = () => {
    stopAuto(); reflow(ring); ring.classList.add('run');
    autoT = window.setTimeout(() => go(i + 1 >= n ? 0 : i + 1), DELAY);
  };
  function go(k: number) {
    if (!started) return;
    k = Math.max(0, Math.min(n - 1, k));
    if (k === i) { place(i, 300); return; }
    i = k; animating = true;
    stopAuto(); place(i, SPEED); showCaption(i);
    clearTimeout(endT);
    endT = window.setTimeout(() => { animating = false; startAuto(); }, SPEED);
  }

  place(0, 0);
  dots.forEach((d, k) => d.addEventListener('click', () => go(k), { signal }));
  $('.hs-prev', root).addEventListener('click', () => go(i - 1), { signal });
  $('.hs-next', root).addEventListener('click', () => go(i + 1), { signal });
  addEventListener('resize', () => place(i, 0), { signal });
  pageKeys = e => {
    if (e.key === 'ArrowRight') go(i + 1);
    if (e.key === 'ArrowLeft') go(i - 1);
  };
  root.addEventListener('wheel', e => {
    e.preventDefault();
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (animating || Math.abs(d) < 4) return;
    go(i + Math.sign(d));
  }, { signal, passive: false });

  // drag: the slides follow the finger / mouse; let go past 50px to change slide
  let x0 = 0, dx = 0, down = false, dragged = false;
  root.addEventListener('pointerdown', e => {
    if (!started || (e.target as Element).closest('.hs-ctrl') || e.button !== 0) return;
    down = true; dragged = false; x0 = e.clientX; dx = 0; stopAuto(); clearTimeout(endT);
  }, { signal });
  addEventListener('pointermove', e => {
    if (!down) return;
    dx = e.clientX - x0;
    if (Math.abs(dx) > 6) dragged = true;
    let pos = i - dx / root.clientWidth;
    if (pos < 0 || pos > n - 1) pos = i - dx / root.clientWidth / 3;   // resist past the ends
    place(pos, 0);
  }, { signal });
  addEventListener('pointerup', () => {
    if (!down) return; down = false;
    const k = Math.abs(dx) > 50 ? i + (dx < 0 ? 1 : -1) : i;
    if (k === i || k < 0 || k >= n) { place(i, 300); animating = false; startAuto(); } else go(k);
  }, { signal });
  root.addEventListener('click', e => { if (dragged) { e.preventDefault(); dragged = false; } }, { signal, capture: true });
  root.addEventListener('dragstart', e => e.preventDefault(), { signal });

  signal.addEventListener('abort', () => { stopAuto(); clearTimeout(endT); pageKeys = null; });

  // entrance: curtain sweeps across, then the first caption rises and autoplay starts
  introDone.then(async () => {
    if (signal.aborted) return;
    reflow(root); root.classList.add('animated');
    await wait(1000);
    if (signal.aborted) return;
    started = true; showCaption(0); startAuto();
  });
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
    const get = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value.trim();
    const name = get('name'), contact = get('contact'), msg = get('msg');
    f.classList.toggle('err', !name || !msg);
    if (!name || !msg) return;
    addMessage({ name, contact, msg });
    f.reset();
    $('.form-note', f).textContent = '已送出，謝謝！（DEMO：訊息存在這台電腦，後台「訊息」看得到）';
  }, { signal });
}

function refreshChrome() {
  $('.logo').innerHTML = chrome.logo();
  $('.menu-foot').innerHTML = chrome.menuFoot();
  $('.foot').innerHTML = chrome.foot();
}

function render() {
  pageAc.abort();
  pageAc = new AbortController();
  const signal = pageAc.signal;
  const r = parseRoute(location.hash);
  const S = content.site;
  const site = (t: string) => `${t}｜${S.name}`;
  let title = S.name, desc = `${S.tagline} ${S.intro}`, image = content.hero[0]?.image ?? content.projects[0]?.cover;
  let html: string;
  if (r.name === 'home') html = homeView();
  else if (r.name === 'projects') { html = projectsView(r.category); title = site('作品'); }
  else if (r.name === 'project') {
    const p = content.projects.find(x => x.slug === r.slug);
    html = p ? projectView(p) : notFoundView();
    title = site(p ? p.title : '找不到頁面');
    if (p) { desc = p.summary; image = p.cover; }
  }
  else if (r.name === 'about') { html = aboutView(); title = site('關於'); }
  else if (r.name === 'contact') { html = contactView(); title = site('聯絡'); }
  else if (r.name === 'admin') { html = ''; title = site('後台 DEMO'); }
  else { html = notFoundView(); title = site('找不到頁面'); }

  page.innerHTML = `<div class="view">${html}</div>`;
  document.body.dataset.route = r.name;
  setMeta({ title, description: desc, image, noindex: r.name === 'admin' || r.name === 'notfound' });
  refreshChrome();
  window.scrollTo(0, 0);

  if (r.name === 'admin') {
    // the admin redraws itself in place (no page sweep, scroll kept) after every change
    const box = $('.view', page);
    let sub = new AbortController();
    const draw = () => {
      sub.abort(); sub = new AbortController();
      const y = scrollY;
      box.innerHTML = adminView(r.tab);
      mountAdmin(box, r.tab, sub.signal, draw);
      refreshChrome();
      scrollTo(0, y);
    };
    signal.addEventListener('abort', () => sub.abort());
    draw();
    return;
  }

  const hs = page.querySelector<HTMLElement>('.hs');
  if (hs) heroSlider(hs, signal);
  reveal(signal);
  contactForm(signal);
  if (r.name === 'project') {
    const p = content.projects.find(x => x.slug === r.slug);
    const s = page.querySelector<HTMLElement>('.slider');
    if (p && s) slider(s, p.images, signal);
    page.querySelector('.cover img')?.addEventListener('click', () => p && lbOpen(p.images, 0), { signal });
  }
}

// page change: the black panel rises over the screen, the new page is swapped in behind it
let navTok = 0;
window.addEventListener('hashchange', () => {
  const tok = ++navTok;
  // switching between admin tabs is instant
  if (document.body.dataset.route === 'admin' && parseRoute(location.hash).name === 'admin') { render(); return; }
  playEf();
  setTimeout(() => { if (tok === navTok) render(); }, 500);
});
render();
