// Everything you'd want to change lives here: the studio's name, contact details, and the works.

export const SITE = {
  name: 'KAYO STUDIO',            // placeholder brand: change it here
  short: 'KAYO.',
  tagline: '把程式碼，畫成看得見的作品。',
  intro: '從 Unity 走到 PixiJS 的遊戲客戶端工程師。做互動藝術、小遊戲，也做幫自己工作的工具。',
  email: 'hello@example.com',     // placeholder: replace with a real address
  location: '台灣',
  social: [
    { label: 'GitHub', url: 'https://github.com/mrliuyo' },
  ],
};

export interface Section { heading?: string; paras: string[] }
export interface Project {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  year: number;
  tech: string[];
  cover: string;
  images: { src: string; caption: string }[];
  summary: string;
  sections: Section[];
  live?: string;        // link to play / view it
  embed?: boolean;      // show the live page inline in an iframe
  repo?: string;
}

const img = (f: string) => `./works/${f}`;

export const PROJECTS: Project[] = [
  {
    slug: 'flower-pillars',
    title: '花開橋柱｜茶花 × 油桐花',
    subtitle: '程式生成的互動橋柱彩繪',
    category: '互動藝術',
    year: 2026,
    tech: ['PixiJS v8', 'TypeScript', 'Vite'],
    cover: img('pillar-camellia-front.png'),
    images: [
      { src: img('pillar-camellia-front.png'), caption: '茶花｜正面・動能' },
      { src: img('pillar-camellia-back.png'), caption: '茶花｜背面・承載' },
      { src: img('pillar-tung-front.png'), caption: '油桐花｜正面・動能' },
      { src: img('pillar-tung-back.png'), caption: '油桐花｜背面・承載' },
      { src: img('pillar-camellia-front-2.png'), caption: '茶花｜另一種排列' },
      { src: img('pillar-tung-front-2.png'), caption: '油桐花｜另一種排列' },
    ],
    summary: '一根會開花的橋柱。正面是被風推著往上長的幾何花景，背面是藍染暈開、透出客家花布的安靜花景。每一次打開，排列都不一樣。',
    sections: [
      {
        paras: [
          '靈感來自公共藝術裡的橋墩彩繪：同一根柱子的正面與背面，可以講兩件不同的事。這件作品把這個想法搬進瀏覽器，整根柱子由程式即時畫出，沒有任何一張預先畫好的圖。',
        ],
      },
      {
        heading: '正面｜動能',
        paras: [
          '斜向的幾何色塊沿著同一個方向往上推，花朵沿著三條「生長路徑」分布，從下往上依序綻放。滑鼠左右移動就是風向，花瓣會跟著被吹走；點一下柱子，就在那裡開出新的花。',
        ],
      },
      {
        heading: '背面｜承載',
        paras: [
          '底色是由淺到深的靛藍，模擬布料浸染越久、顏色越深。不規則的白化區塊裡透出原創的花布紋樣，部分花朵被藍染「吃」進去一半。油桐花的背面會一直下著五月雪。',
        ],
      },
      {
        heading: '技術重點',
        paras: [
          '版面生成（色塊、花朵位置、白化區塊）全部寫成不依賴 PixiJS 的純函式，用固定亂數種子就能重現同一張圖，也因此可以寫單元測試。翻轉正背面用 scale.x 做壓扁再展開，柱子的立體感則是一層從中間往兩側變暗的遮罩。',
        ],
      },
    ],
    live: 'https://mrliuyo.github.io/flower-pillars/',
    embed: true,
    repo: 'https://github.com/mrliuyo/flower-pillars',
  },
  {
    slug: 'sudoku',
    title: '數獨',
    subtitle: 'PixiJS 版數獨，三種難度、保證唯一解',
    category: '遊戲',
    year: 2026,
    tech: ['PixiJS v8', 'TypeScript', 'Vitest'],
    cover: img('sudoku-play.png'),
    images: [
      { src: img('sudoku-play.png'), caption: '遊戲中：錯誤標紅、筆記、相同數字高亮' },
      { src: img('sudoku-win.png'), caption: '完成畫面：用時與錯誤次數' },
    ],
    summary: '從出題、解題到畫面都自己寫的數獨。每一題都用求解器確認只有一個解，深色介面，手機也能玩。',
    sections: [
      {
        paras: ['由「我的 AI Team」遊戲開發部先寫出規格與程式草稿，再實際安裝、測試、修正後完成。'],
      },
      {
        heading: '玩法',
        paras: ['點格子後輸入數字，再按一次同一個數字就清除。筆記模式可以標候選數字，填入正式數字時，同列、同行、同宮的筆記會自動清掉。支援復原與重做。'],
      },
      {
        heading: '出題',
        paras: ['先隨機填滿一個合法盤面，再隨機挖洞；每挖一格就用求解器檢查是否仍只有唯一解，不是就放回去。困難題約 26 個提示，在電腦上出一題只要幾毫秒。'],
      },
    ],
    live: 'https://mrliuyo.github.io/sudoku/',
    embed: false,
    repo: 'https://github.com/mrliuyo/sudoku',
  },
];

// Home page full-screen slider: one slide each, linking to a project.
export interface HeroSlide { slug: string; image: string; year: number; title: string; desc: string }
export const HERO: HeroSlide[] = [
  { slug: 'flower-pillars', image: img('pillar-camellia-front.png'), year: 2026, title: '花開橋柱｜茶花・正面', desc: '斜向的幾何色塊被風推著往上長，茶花從下往上依序綻放。整根柱子由程式即時畫出，每次打開都不一樣。' },
  { slug: 'flower-pillars', image: img('pillar-tung-back.png'), year: 2026, title: '花開橋柱｜油桐花・背面', desc: '靛藍由淺到深的藍染底，白化區塊裡透出原創花布紋樣，五月雪一直落下。' },
  { slug: 'flower-pillars', image: img('pillar-tung-front-2.png'), year: 2026, title: '花開橋柱｜油桐花・另一種排列', desc: '同一套規則、不同的亂數種子，長出另一根柱子。滑鼠就是風向，點一下開出新的花。' },
  { slug: 'sudoku', image: img('sudoku-play.png'), year: 2026, title: '數獨｜三種難度、保證唯一解', desc: '從出題、解題到畫面都自己寫。每一題都用求解器確認只有一個解，深色介面，手機也能玩。' },
];

export const CATEGORIES =['全部', ...Array.from(new Set(PROJECTS.map(p => p.category)))];
