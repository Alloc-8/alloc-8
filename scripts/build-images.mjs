/**
 * Turns the source screenshots and logos into the small, sharp files the page
 * uses. Run it with `npm run images` after replacing anything in screens-src/
 * or brand/.
 *
 *   screens-src/*.png  ->  src/img/<name>-<width>.avif and .webp
 *                          (which files, sizes and crops: screens-src/screens.json)
 *   brand/*.png        ->  src/img/brand/*, and the icons in public/
 *
 * Screenshots are taken at twice their on-screen size, so the widest version
 * of each stays crisp on high-density displays.
 */
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...parts) => path.join(root, ...parts);

const PAPER = '#f3f7f4';

const { screens } = JSON.parse(
  await readFile(at('screens-src', 'screens.json'), 'utf8')
);

await mkdir(at('src', 'img', 'brand'), { recursive: true });

for (const screen of screens) {
  const file = at('screens-src', screen.file);
  // "crop" keeps one part of a screenshot: { left, top, width, height } in pixels.
  const source = screen.crop
    ? await sharp(file).extract(screen.crop).png().toBuffer()
    : file;
  const meta = await sharp(source).metadata();
  for (const width of screen.widths) {
    if (width > meta.width) continue;
    const base = sharp(source).resize({ width, kernel: 'lanczos3' });
    await base
      .clone()
      .avif({ quality: 62, effort: 6, chromaSubsampling: '4:4:4' })
      .toFile(at('src', 'img', `${screen.name}-${width}.avif`));
    await base
      .clone()
      .webp({ quality: 86, effort: 6, smartSubsample: true })
      .toFile(at('src', 'img', `${screen.name}-${width}.webp`));
  }
  const ratio = (meta.height / meta.width).toFixed(4);
  console.log(`${screen.name}: ${meta.width} x ${meta.height} (height / width ${ratio})`);
}

/* Logos */

const mark = at('brand', 'alloc8-mark.png');
await sharp(mark).resize({ width: 144 }).webp({ quality: 92 }).toFile(at('src', 'img', 'brand', 'alloc8-mark.webp'));

await sharp(at('brand', 'cyber-panda-consulting-logo.png'))
  .resize({ width: 168 })
  .webp({ quality: 90 })
  .toFile(at('src', 'img', 'brand', 'cyber-panda.webp'));

/* Icons: the mark on its own for browser tabs, on paper for home screens. */

async function icon(size, file, { padded }) {
  const inner = Math.round(size * (padded ? 0.68 : 1));
  const logo = await sharp(mark)
    .resize({ width: inner, height: inner, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: padded ? PAPER : { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: logo, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(at('public', file));
}

await icon(32, 'favicon-32.png', { padded: false });
await icon(180, 'apple-touch-icon.png', { padded: true });
await icon(192, 'icon-192.png', { padded: true });
await icon(512, 'icon-512.png', { padded: true });

console.log('Images written to src/img and public.');
