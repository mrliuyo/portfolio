import { CATEGORIES, HERO, PROJECTS, SITE, type Project } from './data';
import { esc, href, wrap } from './router';

const pad = (n: number) => String(n).padStart(2, '0');

function card(p: Project, i: number) {
  return `
  <a class="card reveal" href="${href.project(p.slug)}" style="--d:${i * 80}ms">
    <div class="card-img"><img src="${p.cover}" alt="${esc(p.title)}" loading="lazy"></div>
    <div class="card-meta"><span>${esc(p.category)}</span><span>${p.year}</span></div>
    <h3>${esc(p.title)}</h3>
    <p>${esc(p.subtitle)}</p>
  </a>`;
}

// every character in its own clipped box, rising one after another
const wave = (t: string) =>
  [...t].map((c, i) => `<span class="w"><span style="transition-delay:${(i / 30).toFixed(3)}s">${esc(c)}</span></span>`).join('');
const ARROW = `<path d="M20 17l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;

export function homeView() {
  return `
  <section class="hs curtain" aria-roledescription="輪播" aria-label="精選作品">
    <div class="hs-images"><div class="hs-track">${HERO.map(s =>
      `<div class="hs-slide"><div class="hs-img" style="background-image:url('${s.image}')"></div></div>`).join('')}</div></div>
    <div class="hs-caps">${HERO.map((s, i) => `
      <div class="hs-cap" aria-hidden="${i ? 'true' : 'false'}">
        <p class="hs-year du"><span>${s.year}年</span></p>
        <h1 class="hs-title" aria-label="${esc(s.title)}">${wave(s.title)}</h1>
        <p class="hs-desc du"><span>${esc(s.desc)}</span></p>
        <a class="hs-more du" href="${href.project(s.slug)}" tabindex="${i ? -1 : 0}"><span>詳細內容<i class="circ">→</i></span></a>
      </div>`).join('')}</div>
    <div class="hs-ctrl">
      <button class="hs-nav hs-prev" type="button" aria-label="上一張"><svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="22.5"/><g transform="rotate(180 23 23)">${ARROW}</g></svg></button>
      <div class="hs-dots">${HERO.map((_, i) => `<button type="button" aria-label="第 ${i + 1} 張"></button>`).join('')}</div>
      <button class="hs-nav hs-next" type="button" aria-label="下一張"><svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="22.5"/><circle class="ring" cx="23" cy="23" r="22.5"/>${ARROW}</svg></button>
    </div>
  </section>`;
}

export function projectsView(category: string | null) {
  const cat = category && CATEGORIES.includes(category) ? category : '全部';
  const list = cat === '全部' ? PROJECTS : PROJECTS.filter(p => p.category === cat);
  return `
  <header class="page-head wrap">
    <p class="eyebrow">Works</p>
    <h1>作品</h1>
    <nav class="chips" aria-label="分類">
      ${CATEGORIES.map(c => `<a href="${href.projects(c)}" class="chip${c === cat ? ' on' : ''}" ${c === cat ? 'aria-current="page"' : ''}>${esc(c)}<sup>${c === '全部' ? PROJECTS.length : PROJECTS.filter(p => p.category === c).length}</sup></a>`).join('')}
    </nav>
  </header>
  <section class="wrap"><div class="grid">${list.map(card).join('') || '<p class="empty">這個分類還沒有作品。</p>'}</div></section>`;
}

export function projectView(p: Project) {
  const i = PROJECTS.indexOf(p), n = PROJECTS.length;
  const prev = PROJECTS[wrap(i - 1, n)], next = PROJECTS[wrap(i + 1, n)];
  let sec = 0;
  const num = () => `${pad(++sec)} —`;
  return `
  <header class="page-head wrap">
    <p class="eyebrow">Project</p>
    <h1>${esc(p.title)}</h1>
    <dl class="meta">
      <div><dt>類別</dt><dd><a href="${href.projects(p.category)}">${esc(p.category)}</a></dd></div>
      <div><dt>年份</dt><dd>${p.year}</dd></div>
      <div><dt>技術</dt><dd>${p.tech.map(esc).join('・')}</dd></div>
      ${p.live ? `<div><dt>線上</dt><dd><a href="${p.live}" target="_blank" rel="noopener">開啟 ↗</a></dd></div>` : ''}
    </dl>
  </header>
  <figure class="cover wrap"><img src="${p.cover}" alt="${esc(p.title)}" data-open="0"></figure>

  <section class="wrap detail">
    <div class="sec-head"><p class="num">${num()}</p><h2>專案說明</h2></div>
    <div class="prose">
      <p class="lead">${esc(p.summary)}</p>
      ${p.sections.map(s => `${s.heading ? `<h3>${esc(s.heading)}</h3>` : ''}${s.paras.map(t => `<p>${esc(t)}</p>`).join('')}`).join('')}
    </div>
  </section>

  <section class="wrap detail">
    <div class="sec-head"><p class="num">${num()}</p><h2>作品圖片</h2></div>
    <div class="slider" tabindex="0" aria-roledescription="輪播" aria-label="作品圖片">
      <div class="track">${p.images.map((im, k) => `<figure class="slide"><img src="${im.src}" alt="${esc(im.caption)}" data-open="${k}" loading="lazy"></figure>`).join('')}</div>
      <div class="slider-bar">
        <p class="slider-cap" aria-live="polite"></p>
        <span class="slider-count"></span>
        <button class="sq prev" type="button" aria-label="上一張">←</button>
        <button class="sq next" type="button" aria-label="下一張">→</button>
      </div>
    </div>
  </section>

  ${p.live ? `
  <section class="wrap detail">
    <div class="sec-head"><p class="num">${num()}</p><h2>線上體驗</h2></div>
    ${p.embed ? `<div class="embed"><iframe src="${p.live}" title="${esc(p.title)}" loading="lazy"></iframe></div>` : ''}
    <p class="actions"><a class="btn" href="${p.live}" target="_blank" rel="noopener">在新分頁開啟 ↗</a>${p.repo ? `<a class="btn ghost" href="${p.repo}" target="_blank" rel="noopener">原始碼 ↗</a>` : ''}</p>
  </section>` : ''}

  <nav class="pager wrap" aria-label="其他作品">
    <a href="${href.project(prev.slug)}" class="pg prev"><span>← 上一個作品</span><b>${esc(prev.title)}</b></a>
    <a href="${href.projects()}" class="pg back">返回列表</a>
    <a href="${href.project(next.slug)}" class="pg next"><span>下一個作品 →</span><b>${esc(next.title)}</b></a>
  </nav>`;
}

export function aboutView() {
  return `
  <header class="page-head wrap"><p class="eyebrow">About</p><h1>關於</h1></header>
  <section class="wrap detail">
    <div class="sec-head"><p class="num">01 —</p><h2>我是誰</h2></div>
    <div class="prose">
      <p class="lead">${esc(SITE.intro)}</p>
      <p>這裡的作品都在瀏覽器裡跑：打開網址就能玩、能互動。比起一張靜態截圖，我更喜歡讓人親手動一動。</p>
    </div>
  </section>
  <section class="wrap detail">
    <div class="sec-head"><p class="num">02 —</p><h2>擅長</h2></div>
    <ul class="skills">
      <li><b>遊戲客戶端</b><span>Unity / C#、PixiJS / TypeScript</span></li>
      <li><b>互動與動畫</b><span>程式生成圖像、粒子、緩動</span></li>
      <li><b>工具與流程</b><span>Git、CI/CD、自動部署</span></li>
      <li><b>連線</b><span>後端 API、WebSocket</span></li>
    </ul>
  </section>`;
}

export function contactView() {
  return `
  <header class="page-head wrap"><p class="eyebrow">Contact</p><h1>聯絡</h1></header>
  <section class="wrap contact">
    <div class="prose">
      <p class="lead">想合作、想聊作品，或只是想打聲招呼，都歡迎。</p>
      <dl class="meta col">
        <div><dt>Email</dt><dd><a href="mailto:${SITE.email}">${esc(SITE.email)}</a></dd></div>
        <div><dt>所在地</dt><dd>${esc(SITE.location)}</dd></div>
        ${SITE.social.map(s => `<div><dt>${esc(s.label)}</dt><dd><a href="${s.url}" target="_blank" rel="noopener">${esc(s.url.replace(/^https?:\/\//, ''))} ↗</a></dd></div>`).join('')}
      </dl>
    </div>
    <form class="form" novalidate>
      <label>你的名字<input name="name" required autocomplete="name"></label>
      <label>想說的話<textarea name="msg" rows="6" required></textarea></label>
      <button class="btn" type="submit">用 Email 寄出 →</button>
      <p class="form-note">按下後會開啟你的郵件程式，內容已經填好，確認後再寄出。</p>
    </form>
  </section>`;
}

export function notFoundView() {
  return `
  <header class="page-head wrap"><p class="eyebrow">404</p><h1>找不到這一頁</h1></header>
  <section class="wrap"><a class="btn" href="${href.home()}">回首頁 →</a></section>`;
}

export function shell() {
  const links = [['作品', href.projects()], ['關於', href.about()], ['聯絡', href.contact()]];
  return `
  <div class="pre" aria-hidden="true"><div class="pre-wrap"><b class="pre-logo">${esc(SITE.short)}</b><div class="pre-bar"><span></span></div></div></div>
  <header class="top">
    <a class="logo" href="${href.home()}"><span class="logo-a">${esc(SITE.short)}</span><span class="logo-b" aria-hidden="true">${esc(SITE.short)}</span></a>
    <button class="burger" type="button" aria-label="開啟選單" aria-expanded="false" aria-controls="menu"><span class="b-a">選單</span><span class="b-b" aria-hidden="true">關閉</span></button>
  </header>
  <div class="menu" id="menu" inert>
    <nav class="menu-list">${links.map(([t, h], i) => `<a href="${h}"><span><small>${pad(i + 1)}</small>${t}</span></a>`).join('')}</nav>
    <div class="menu-foot">
      <a href="mailto:${SITE.email}">${esc(SITE.email)}</a>
      ${SITE.social.map(s => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join('')}
    </div>
  </div>
  <div class="ef" aria-hidden="true"></div>
  <div class="cursor" aria-hidden="true"></div>
  <main id="page"></main>
  <footer class="foot wrap">
    <div><b>${esc(SITE.name)}</b><p>${esc(SITE.tagline)}</p></div>
    <div><a href="mailto:${SITE.email}">${esc(SITE.email)}</a>${SITE.social.map(s => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join('')}</div>
    <p class="copy">© ${new Date().getFullYear()} ${esc(SITE.name)}</p>
  </footer>
  <div class="lightbox" hidden role="dialog" aria-modal="true" aria-label="放大圖片">
    <button class="lb-close" type="button" aria-label="關閉">×</button>
    <button class="sq lb-prev" type="button" aria-label="上一張">←</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button class="sq lb-next" type="button" aria-label="下一張">→</button>
  </div>`;
}
