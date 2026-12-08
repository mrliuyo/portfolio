// DEMO admin. Everything is saved to this browser's localStorage (see store.ts).
// The "login" only hides the screens from casual visitors; it is NOT security:
// a real client site needs a server-side login (see docs/接案準備清單.md).
import type { HeroSlide, Project } from './data';
import { dataUrlBytes, fmtBytes, sectionsToText, socialToText, splitList, textToSections, textToSocial } from './format';
import { esc, href } from './router';
import {
  content, defaults, deleteMessage, isCustomised, messages, resetContent, safeUrl, save, setRead,
  SLUG_RE, usedBytes, validate, type Content,
} from './store';

const LOGIN_KEY = 'portfolio-demo-admin';
export const DEMO_PASSWORD = 'demo';
const LIMIT = 5 * 1024 * 1024;

const TABS: [string, string][] = [
  ['dashboard', '總覽'], ['site', '網站設定'], ['projects', '作品'], ['hero', '首頁輪播'], ['messages', '訊息'], ['data', '備份與還原'],
];

const loggedIn = () => sessionStorage.getItem(LOGIN_KEY) === '1';
const clone = <T>(x: T): T => structuredClone(x);
const u = (s: string | undefined) => esc(safeUrl(s ?? ''));

// drafts survive redraws while the admin is open
let projectDraft: { index: number; p: Project } | null = null;
let heroDraft: HeroSlide[] | null = null;

// ---------- images: shrink in the browser before storing ----------
async function compress(file: File): Promise<{ url: string; before: number; after: number }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  let url = c.toDataURL('image/webp', 0.82);
  if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', 0.82);
  return { url, before: file.size, after: dataUrlBytes(url) };
}

/** Every image the site already has, for the "pick an existing image" lists. */
function knownImages(): { src: string; caption: string }[] {
  const seen = new Set<string>(), out: { src: string; caption: string }[] = [];
  for (const p of [...content.projects, ...defaults().projects])
    for (const im of [{ src: p.cover, caption: `${p.title}（封面）` }, ...p.images.map(i => ({ src: i.src, caption: `${p.title}｜${i.caption}` }))])
      if (im.src && !seen.has(im.src)) { seen.add(im.src); out.push(im); }
  return out;
}

// ---------- screens ----------
function loginScreen() {
  return `
  <header class="page-head wrap"><p class="eyebrow">Admin · DEMO</p><h1>後台登入</h1></header>
  <section class="wrap adm-login">
    <form class="form" data-form="login">
      <label>密碼<input name="pw" type="password" autocomplete="current-password" required></label>
      <button class="btn" type="submit">登入 →</button>
      <p class="form-note">DEMO 密碼是 <code>${DEMO_PASSWORD}</code>。這個登入只是示範畫面，不是真的保護；正式網站要用伺服器端登入。</p>
    </form>
  </section>`;
}

function dashboard() {
  const msgs = messages(), unread = msgs.filter(m => !m.read).length, used = usedBytes();
  return `
  <div class="adm-cards">
    <a class="adm-card" href="${href.admin('projects')}"><b>${content.projects.length}</b><span>作品</span></a>
    <a class="adm-card" href="${href.admin('hero')}"><b>${content.hero.length}</b><span>首頁輪播</span></a>
    <a class="adm-card" href="${href.admin('messages')}"><b>${unread}</b><span>未讀訊息（共 ${msgs.length}）</span></a>
    <div class="adm-card"><b>${fmtBytes(used)}</b><span>已用儲存空間（上限約 5 MB）</span><i class="adm-bar"><i style="width:${Math.min(100, used / LIMIT * 100).toFixed(1)}%"></i></i></div>
  </div>
  <p class="adm-status">目前網站顯示的是：<b>${isCustomised() ? '你在後台改過的內容' : '預設內容'}</b></p>
  <div class="prose adm-help">
    <h3>這個後台能做什麼</h3>
    <p>改網站名稱與聯絡資料、新增／編輯／排序作品、上傳圖片（會自動縮小並轉成 WebP）、調整首頁輪播、查看聯絡表單送來的訊息、匯出備份和還原。</p>
    <h3>DEMO 的限制</h3>
    <p>資料只存在「這台電腦的這個瀏覽器」。換一台電腦、換瀏覽器或清除網站資料，就會回到預設內容；別人看網站也看不到你的修改。正式交給客戶時，要換成真的後台（資料庫＋伺服器端登入），做法寫在 <a href="https://github.com/mrliuyo/portfolio/blob/main/docs/%E6%8E%A5%E6%A1%88%E6%BA%96%E5%82%99%E6%B8%85%E5%96%AE.md" target="_blank" rel="noopener">接案準備清單 ↗</a>。</p>
  </div>`;
}

function siteForm() {
  const s = content.site;
  return `
  <form class="form adm-form" data-form="site">
    <label>網站名稱（瀏覽器分頁、頁尾）<input name="name" value="${esc(s.name)}" required maxlength="40"></label>
    <label>簡稱（左上角 Logo）<input name="short" value="${esc(s.short)}" required maxlength="16"></label>
    <label>標語（也會當作搜尋結果的描述）<input name="tagline" value="${esc(s.tagline)}" maxlength="80"></label>
    <label>自我介紹<textarea name="intro" rows="3" maxlength="300">${esc(s.intro)}</textarea></label>
    <label>Email<input name="email" type="email" value="${esc(s.email)}" maxlength="120"></label>
    <label>所在地<input name="location" value="${esc(s.location)}" maxlength="40"></label>
    <label>社群連結（一行一個：名稱 | 網址）<textarea name="social" rows="3">${esc(socialToText(s.social))}</textarea></label>
    <button class="btn" type="submit">儲存設定</button>
  </form>`;
}

function projectList() {
  if (projectDraft) return projectEditor(projectDraft.p, projectDraft.index);
  const ps = content.projects;
  return `
  <p class="adm-actions"><button class="btn" type="button" data-act="p-new">＋ 新增作品</button></p>
  <ul class="adm-list">${ps.map((p, i) => `
    <li>
      <span class="adm-thumb">${p.cover ? `<img src="${u(p.cover)}" alt="">` : ''}</span>
      <span class="adm-li-main"><b>${esc(p.title)}</b><small>${esc(p.category)}・${p.year}・${p.images.length} 張圖・/${esc(p.slug)}</small></span>
      <span class="adm-li-btns">
        <button type="button" class="mini" data-act="p-up" data-i="${i}" ${i ? '' : 'disabled'} aria-label="上移">↑</button>
        <button type="button" class="mini" data-act="p-down" data-i="${i}" ${i < ps.length - 1 ? '' : 'disabled'} aria-label="下移">↓</button>
        <a class="mini" href="${href.project(p.slug)}">看</a>
        <button type="button" class="mini" data-act="p-edit" data-i="${i}">編輯</button>
        <button type="button" class="mini danger" data-act="p-del" data-i="${i}">刪除</button>
      </span>
    </li>`).join('') || '<li class="empty">還沒有作品。</li>'}</ul>`;
}

function imagePicker(name: string, label: string) {
  return `
  <div class="adm-pick">
    <label class="btn ghost small">上傳圖片<input type="file" accept="image/*" data-upload="${name}" ${name === 'images' ? 'multiple' : ''} hidden></label>
    <select data-pick="${name}" aria-label="${label}"><option value="">或從現有圖片選…</option>${knownImages().map(im => `<option value="${esc(im.src.startsWith('data:') ? '' : im.src)}" ${im.src.startsWith('data:') ? 'disabled' : ''}>${esc(im.caption)}</option>`).join('')}</select>
  </div>`;
}

function projectEditor(p: Project, index: number) {
  return `
  <form class="form adm-form" data-form="project">
    <p class="adm-sub">${index < 0 ? '新增作品' : `編輯：${esc(p.title)}`}</p>
    <label>標題<input name="title" value="${esc(p.title)}" required maxlength="60"></label>
    <label>網址代號（英文小寫、數字、-）<input name="slug" value="${esc(p.slug)}" required pattern="[a-z0-9\\-]+" maxlength="40"></label>
    <label>副標<input name="subtitle" value="${esc(p.subtitle)}" maxlength="80"></label>
    <div class="adm-row">
      <label>分類<input name="category" value="${esc(p.category)}" list="adm-cats" required maxlength="20"></label>
      <label>年份<input name="year" type="number" value="${p.year}" min="1990" max="2100" required></label>
    </div>
    <datalist id="adm-cats">${[...new Set(content.projects.map(x => x.category))].map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <label>技術（用逗號分隔）<input name="tech" value="${esc(p.tech.join(', '))}"></label>
    <label>摘要<textarea name="summary" rows="3" maxlength="400">${esc(p.summary)}</textarea></label>
    <label>內文（空一行換段；「## 」開頭是小標題）<textarea name="body" rows="9">${esc(sectionsToText(p.sections))}</textarea></label>
    <div class="adm-row">
      <label>線上網址（選填）<input name="live" type="url" value="${esc(p.live ?? '')}" placeholder="https://"></label>
      <label>原始碼網址（選填）<input name="repo" type="url" value="${esc(p.repo ?? '')}" placeholder="https://"></label>
    </div>
    <label class="adm-check"><input type="checkbox" name="embed" ${p.embed ? 'checked' : ''}> 在作品頁內嵌線上網址（iframe）</label>

    <fieldset class="adm-fs"><legend>封面</legend>
      <div class="adm-cover">${p.cover ? `<img src="${u(p.cover)}" alt="">` : '<span class="empty">還沒有封面</span>'}</div>
      ${imagePicker('cover', '選封面')}
    </fieldset>

    <fieldset class="adm-fs"><legend>作品圖片（${p.images.length}）</legend>
      <ul class="adm-imgs">${p.images.map((im, k) => `
        <li>
          <img src="${u(im.src)}" alt="">
          <input name="cap-${k}" value="${esc(im.caption)}" placeholder="圖片說明" aria-label="第 ${k + 1} 張說明">
          <span class="adm-li-btns">
            <button type="button" class="mini" data-act="i-up" data-i="${k}" ${k ? '' : 'disabled'} aria-label="上移">↑</button>
            <button type="button" class="mini" data-act="i-down" data-i="${k}" ${k < p.images.length - 1 ? '' : 'disabled'} aria-label="下移">↓</button>
            <button type="button" class="mini" data-act="i-cover" data-i="${k}">設為封面</button>
            <button type="button" class="mini danger" data-act="i-del" data-i="${k}">移除</button>
          </span>
        </li>`).join('')}</ul>
      ${imagePicker('images', '加入圖片')}
    </fieldset>

    <p class="adm-actions"><button class="btn" type="submit">儲存作品</button><button class="btn ghost" type="button" data-act="p-cancel">取消</button></p>
  </form>`;
}

function heroEditor() {
  const list = heroDraft ?? (heroDraft = clone(content.hero));
  const ps = content.projects;
  return `
  <form class="form adm-form" data-form="hero">
    <p class="form-note">首頁輪播一張一張往下排，最上面是第一張。改完按「儲存輪播」才會生效。</p>
    <ol class="adm-hero">${list.map((h, k) => {
      const p = ps.find(x => x.slug === h.slug);
      const imgs = p ? [...new Set([p.cover, ...p.images.map(i => i.src)])].filter(Boolean) : [];
      return `
      <li>
        <img src="${u(h.image)}" alt="">
        <div class="adm-hero-f">
          <div class="adm-row">
            <label>連到作品<select name="slug-${k}" data-act="h-proj">${ps.map(x => `<option value="${esc(x.slug)}" ${x.slug === h.slug ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
            <label>年份<input name="year-${k}" type="number" value="${h.year}" min="1990" max="2100"></label>
          </div>
          <label>圖片<select name="image-${k}" data-act="h-img">${imgs.map((src, j) => `<option value="${esc(src)}" ${src === h.image ? 'selected' : ''}>第 ${j + 1} 張${src === p?.cover ? '（封面）' : ''}</option>`).join('')}</select></label>
          <label>大標題<input name="title-${k}" value="${esc(h.title)}" maxlength="40"></label>
          <label>說明<textarea name="desc-${k}" rows="2" maxlength="160">${esc(h.desc)}</textarea></label>
          <span class="adm-li-btns">
            <button type="button" class="mini" data-act="h-up" data-i="${k}" ${k ? '' : 'disabled'} aria-label="上移">↑</button>
            <button type="button" class="mini" data-act="h-down" data-i="${k}" ${k < list.length - 1 ? '' : 'disabled'} aria-label="下移">↓</button>
            <button type="button" class="mini danger" data-act="h-del" data-i="${k}">刪除這張</button>
          </span>
        </div>
      </li>`;
    }).join('') || '<li class="empty">沒有輪播，首頁會改成顯示標語。</li>'}</ol>
    <p class="adm-actions">
      ${ps.length ? '<button class="btn ghost" type="button" data-act="h-add">＋ 新增一張</button>' : ''}
      <button class="btn" type="submit">儲存輪播</button>
      <button class="btn ghost" type="button" data-act="h-reset">放棄修改</button>
    </p>
  </form>`;
}

function messageList() {
  const list = messages();
  const t = (n: number) => new Date(n).toLocaleString('zh-TW', { hour12: false });
  return `
  <p class="form-note">聯絡頁表單送出的訊息。DEMO 只存在這個瀏覽器；正式網站會寄到客戶信箱或存進資料庫。</p>
  <ul class="adm-msgs">${list.map(m => `
    <li class="${m.read ? '' : 'unread'}">
      <div class="adm-msg-h"><b>${esc(m.name)}</b>${m.contact ? `<span>${esc(m.contact)}</span>` : ''}<time>${t(m.at)}</time></div>
      <p>${esc(m.msg)}</p>
      <span class="adm-li-btns">
        <button type="button" class="mini" data-act="m-read" data-id="${esc(m.id)}">${m.read ? '標為未讀' : '標為已讀'}</button>
        <button type="button" class="mini danger" data-act="m-del" data-id="${esc(m.id)}">刪除</button>
      </span>
    </li>`).join('') || `<li class="empty">還沒有訊息。可以到<a href="${href.contact()}">聯絡頁</a>送一則試試。</li>`}</ul>`;
}

function dataTools() {
  return `
  <div class="adm-data">
    <section><h3>匯出備份</h3><p>把目前所有內容存成一個 JSON 檔。換電腦時再匯入就能接著改。</p><button class="btn" type="button" data-act="d-export">下載備份檔</button></section>
    <section><h3>匯入備份</h3><p>讀取之前匯出的 JSON 檔，會覆蓋目前的內容。</p><label class="btn ghost">選擇備份檔<input type="file" accept="application/json,.json" data-act="d-import" hidden></label></section>
    <section><h3>還原成預設內容</h3><p>清掉你在後台的所有修改（訊息不受影響）。</p><button class="btn ghost danger" type="button" data-act="d-reset">還原預設</button></section>
  </div>`;
}

export function adminView(tab: string) {
  if (!loggedIn()) return loginScreen();
  const unread = messages().filter(m => !m.read).length;
  const body = tab === 'site' ? siteForm() : tab === 'projects' ? projectList() : tab === 'hero' ? heroEditor()
    : tab === 'messages' ? messageList() : tab === 'data' ? dataTools() : dashboard();
  const title = TABS.find(([k]) => k === tab)?.[1] ?? '總覽';
  return `
  <header class="page-head wrap adm-head"><p class="eyebrow">Admin · DEMO</p><h1>${title}</h1></header>
  <div class="wrap adm">
    <nav class="adm-nav" aria-label="後台">
      ${TABS.map(([k, t]) => `<a href="${href.admin(k)}" ${k === tab ? 'aria-current="page"' : ''}>${t}${k === 'messages' && unread ? `<sup>${unread}</sup>` : ''}</a>`).join('')}
      <hr><a href="${href.home()}">看網站 ↗</a><button type="button" data-act="logout">登出</button>
    </nav>
    <div class="adm-body">${body}</div>
  </div>
  <div class="toast" role="status" aria-live="polite"></div>`;
}

// ---------- behaviour ----------
export function mountAdmin(root: HTMLElement, tab: string, signal: AbortSignal, redraw: () => void) {
  const opt = { signal };
  const toast = (text: string, bad = false) => {
    const t = root.querySelector<HTMLElement>('.toast');
    if (!t) return;
    t.textContent = text; t.classList.toggle('bad', bad); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  };
  /** Save, or explain why the browser refused. Returns true on success. */
  const commit = (next: Content, done: string) => {
    try { save(next); redraw(); toast(done); return true; }
    catch (e) {
      const full = e instanceof DOMException && /quota/i.test(e.name);
      toast(full ? '儲存空間不夠：請刪掉幾張上傳的大圖再試。' : `沒有儲存：${(e as Error).message}`, true);
      return false;
    }
  };
  const form = (name: string) => root.querySelector<HTMLFormElement>(`form[data-form="${name}"]`);
  const val = (f: HTMLFormElement, n: string) => ((f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? '').trim();

  // keep what was typed in the project / hero forms when the screen is redrawn
  const syncProject = () => {
    const f = form('project');
    if (!f || !projectDraft) return;
    const p = projectDraft.p;
    p.title = val(f, 'title'); p.slug = val(f, 'slug'); p.subtitle = val(f, 'subtitle'); p.category = val(f, 'category');
    p.year = Number(val(f, 'year')) || new Date().getFullYear(); p.tech = splitList(val(f, 'tech'));
    p.summary = val(f, 'summary'); p.sections = textToSections(val(f, 'body'));
    const live = safeUrl(val(f, 'live')), repo = safeUrl(val(f, 'repo'));
    if (live) p.live = live; else delete p.live;
    if (repo) p.repo = repo; else delete p.repo;
    if ((f.elements.namedItem('embed') as HTMLInputElement).checked) p.embed = true; else delete p.embed;
    p.images.forEach((im, k) => { im.caption = val(f, `cap-${k}`); });
  };
  const syncHero = () => {
    const f = form('hero');
    if (!f || !heroDraft) return;
    heroDraft.forEach((h, k) => {
      h.slug = val(f, `slug-${k}`) || h.slug; h.image = val(f, `image-${k}`) || h.image;
      h.year = Number(val(f, `year-${k}`)) || h.year; h.title = val(f, `title-${k}`); h.desc = val(f, `desc-${k}`);
    });
  };
  const move = <T>(a: T[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; };

  root.addEventListener('submit', e => {
    const f = e.target as HTMLFormElement;
    e.preventDefault();
    const kind = f.dataset.form;
    if (kind === 'login') {
      if (val(f, 'pw') === DEMO_PASSWORD) { sessionStorage.setItem(LOGIN_KEY, '1'); redraw(); }
      else { f.classList.add('err'); toast('密碼不對（DEMO 密碼寫在下面）', true); }
      return;
    }
    if (kind === 'site') {
      if (!f.reportValidity()) return;
      const next = clone(content);
      next.site = { name: val(f, 'name'), short: val(f, 'short'), tagline: val(f, 'tagline'), intro: val(f, 'intro'), email: val(f, 'email'), location: val(f, 'location'), social: textToSocial(val(f, 'social')) };
      const bad = next.site.social.some(s => !safeUrl(s.url));
      commit(next, bad ? '已儲存（有網址格式不對的連結被略過）' : '設定已儲存');
      return;
    }
    if (kind === 'project' && projectDraft) {
      syncProject();
      const p = projectDraft.p, idx = projectDraft.index;
      if (!p.title || !p.category) { f.reportValidity(); return; }
      if (!SLUG_RE.test(p.slug)) { toast('網址代號只能用英文小寫、數字和 -', true); return; }
      if (content.projects.some((x, i) => x.slug === p.slug && i !== idx)) { toast('這個網址代號已經有作品在用了', true); return; }
      const next = clone(content);
      if (idx < 0) next.projects.push(clone(p));
      else {
        const old = next.projects[idx].slug;
        next.projects[idx] = clone(p);
        next.hero.forEach(h => { if (h.slug === old) h.slug = p.slug; });
      }
      const draft = projectDraft;
      projectDraft = null;
      if (!commit(next, '作品已儲存')) projectDraft = draft;
      return;
    }
    if (kind === 'hero' && heroDraft) {
      syncHero();
      const next = clone(content);
      next.hero = clone(heroDraft);
      if (commit(next, '輪播已儲存')) heroDraft = null;
    }
  }, opt);

  root.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
    const act = b.dataset.act!, i = Number(b.dataset.i);
    const next = () => clone(content);

    if (act === 'logout') { sessionStorage.removeItem(LOGIN_KEY); projectDraft = null; heroDraft = null; redraw(); return; }

    // project list
    if (act === 'p-new') {
      projectDraft = { index: -1, p: { slug: '', title: '', subtitle: '', category: content.projects[0]?.category ?? '作品', year: new Date().getFullYear(), tech: [], cover: '', images: [], summary: '', sections: [] } };
      redraw(); return;
    }
    if (act === 'p-edit') { projectDraft = { index: i, p: clone(content.projects[i]) }; redraw(); return; }
    if (act === 'p-cancel') { projectDraft = null; redraw(); return; }
    if (act === 'p-up' || act === 'p-down') { const n = next(); move(n.projects, i, act === 'p-up' ? -1 : 1); commit(n, '順序已更新'); return; }
    if (act === 'p-del') {
      const p = content.projects[i];
      const inHero = content.hero.filter(h => h.slug === p.slug).length;
      if (!confirm(`確定刪除「${p.title}」？${inHero ? `\n首頁輪播裡有 ${inHero} 張連到它，也會一起刪除。` : ''}\n（可以到「備份與還原」還原預設內容）`)) return;
      const n = next(); n.projects.splice(i, 1); n.hero = n.hero.filter(h => h.slug !== p.slug); commit(n, '作品已刪除'); return;
    }

    // images inside the project editor
    if (projectDraft && act.startsWith('i-')) {
      syncProject();
      const imgs = projectDraft.p.images;
      if (act === 'i-up' || act === 'i-down') move(imgs, i, act === 'i-up' ? -1 : 1);
      if (act === 'i-del') imgs.splice(i, 1);
      if (act === 'i-cover') projectDraft.p.cover = imgs[i].src;
      redraw(); return;
    }

    // hero editor
    if (heroDraft && act.startsWith('h-') && act !== 'h-proj' && act !== 'h-img') {
      if (act === 'h-reset') { heroDraft = null; redraw(); toast('已放棄修改'); return; }
      syncHero();
      if (act === 'h-up' || act === 'h-down') move(heroDraft, i, act === 'h-up' ? -1 : 1);
      if (act === 'h-del') heroDraft.splice(i, 1);
      if (act === 'h-add') {
        const p = content.projects[0];
        heroDraft.push({ slug: p.slug, image: p.cover || p.images[0]?.src || '', year: p.year, title: p.title, desc: p.summary.slice(0, 80) });
      }
      redraw(); return;
    }

    // messages
    if (act === 'm-read') { const m = messages().find(x => x.id === b.dataset.id); if (m) setRead(m.id, !m.read); redraw(); return; }
    if (act === 'm-del') { if (confirm('刪除這則訊息？')) { deleteMessage(b.dataset.id!); redraw(); } return; }

    // backup
    if (act === 'd-export') {
      const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `site-content-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast('備份檔已下載'); return;
    }
    if (act === 'd-reset') {
      if (!confirm('確定還原成預設內容？你在後台做的修改都會清掉。')) return;
      resetContent(); projectDraft = null; heroDraft = null; redraw(); toast('已還原預設內容');
    }
  }, opt);

  root.addEventListener('change', async e => {
    const el = e.target as HTMLInputElement | HTMLSelectElement;

    // hero: changing the project refreshes the image list; changing the image refreshes the preview
    if (heroDraft && (el.dataset.act === 'h-proj' || el.dataset.act === 'h-img')) {
      syncHero();
      if (el.dataset.act === 'h-proj') {
        const k = Number(el.name.split('-')[1]), p = content.projects.find(x => x.slug === el.value);
        if (p) heroDraft[k].image = p.cover || p.images[0]?.src || '';
      }
      redraw(); return;
    }

    // project editor: pick an existing image
    if (projectDraft && el instanceof HTMLSelectElement && el.dataset.pick && el.value) {
      syncProject();
      const im = knownImages().find(x => x.src === el.value)!;
      if (el.dataset.pick === 'cover') projectDraft.p.cover = im.src;
      else projectDraft.p.images.push({ src: im.src, caption: im.caption.split('｜').pop() ?? '' });
      redraw(); return;
    }

    // project editor: upload, shrinking each image first
    if (projectDraft && el instanceof HTMLInputElement && el.dataset.upload && el.files?.length) {
      syncProject();
      const target = el.dataset.upload, draft = projectDraft;
      let before = 0, after = 0;
      try {
        for (const file of [...el.files]) {
          const r = await compress(file);
          before += r.before; after += r.after;
          if (target === 'cover') draft.p.cover = r.url;
          else draft.p.images.push({ src: r.url, caption: file.name.replace(/\.[^.]+$/, '') });
        }
      } catch { toast('這個檔案讀不出來，請換一張圖片', true); return; }
      redraw();
      toast(`圖片已縮小：${fmtBytes(before)} → ${fmtBytes(after)}（記得按「儲存作品」）`);
      return;
    }

    // backup: import
    if (el instanceof HTMLInputElement && el.dataset.act === 'd-import' && el.files?.[0]) {
      let parsed: Content | null = null;
      try { parsed = validate(JSON.parse(await el.files[0].text())); } catch { parsed = null; }
      el.value = '';
      if (!parsed) { toast('這不是正確的備份檔', true); return; }
      if (!confirm(`匯入 ${parsed.projects.length} 個作品、${parsed.hero.length} 張輪播，覆蓋目前內容？`)) return;
      projectDraft = null; heroDraft = null;
      commit(parsed, '備份已匯入');
    }
  }, opt);

  // leaving a tab drops unsaved drafts for other tabs
  if (tab !== 'projects') projectDraft = null;
  if (tab !== 'hero') heroDraft = null;
  root.querySelector<HTMLInputElement>('input[name="pw"]')?.focus();
}
