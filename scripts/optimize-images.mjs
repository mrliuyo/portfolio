// Turns the original images in raw/works/ into small WebP files in public/works/,
// and builds the 1200×630 link-preview image public/og.jpg.
// Run after adding or changing images:  npm run images
import sharp from 'sharp';
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';

const SRC = 'raw/works', OUT = 'public/works';
mkdirSync(OUT, { recursive: true });

let before = 0, after = 0;
for (const f of readdirSync(SRC).filter(f => /\.(png|jpe?g)$/i.test(f))) {
  const out = join(OUT, parse(f).name + '.webp');
  await sharp(join(SRC, f)).resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
  const a = statSync(join(SRC, f)).size, b = statSync(out).size;
  before += a; after += b;
  console.log(`${f.padEnd(30)} ${(a / 1024).toFixed(0).padStart(5)} KB → ${(b / 1024).toFixed(0).padStart(4)} KB`);
}
console.log(`total ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB`);

// link preview: three works side by side on the site's dark background
const W = 1200, H = 630, picks = ['pillar-camellia-front.png', 'pillar-tung-back.png', 'pillar-tung-front.png'];
const tileW = 300, tileH = 400, gap = 36, x0 = W - 60 - picks.length * tileW - (picks.length - 1) * gap;
const tiles = await Promise.all(picks.map(async (f, i) => ({
  input: await sharp(join(SRC, f)).resize(tileW, tileH, { fit: 'cover', position: 'top' }).toBuffer(),
  left: x0 + i * (tileW + gap), top: Math.round((H - tileH) / 2) + (i === 1 ? 24 : -24),
})));
const label = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <text x="60" y="${H - 70}" fill="#ebe7e1" font-family="Arial, Helvetica, sans-serif" font-size="44" font-weight="700" letter-spacing="8">KAYO.</text>
  <rect x="60" y="${H - 52}" width="64" height="3" fill="#e4572e"/></svg>`);
await sharp({ create: { width: W, height: H, channels: 3, background: '#0d0d0d' } })
  .composite([...tiles, { input: label, left: 0, top: 0 }]).jpeg({ quality: 82, mozjpeg: true }).toFile('public/og.jpg');
console.log('public/og.jpg', (statSync('public/og.jpg').size / 1024).toFixed(0), 'KB');
