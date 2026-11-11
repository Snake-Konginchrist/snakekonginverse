import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { getPayload } from 'payload';
import { chromium, type Browser } from '@playwright/test';
import config from '../src/payload.config';
const origin = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
for (const url of [origin, process.env.DATABASE_URL!])
  assert.ok(['localhost', '127.0.0.1'].includes(new URL(url).hostname));
const payload = await getPayload({ config });
const folder = await mkdtemp(join(tmpdir(), 'verify-drawings-')),
  art = join(folder, 'art');
const nonce = randomUUID(),
  digests: string[] = [];
let admin: number | undefined,
  novel: number | undefined,
  comicSlug = '',
  artSlug = '',
  token = '';
async function cli(kind: string, dir: string, ...args: string[]) {
  await promisify(execFile)(
    process.execPath,
    ['--import', 'tsx', 'scripts/import-drawings.ts', kind, dir, ...args],
    { env: { ...process.env, NOVEL_SITE_URL: origin, NOVEL_TOKEN: token } },
  );
}
async function image(dir: string, name: string) {
  const panel = await sharp('public/images/creations.png')
    .resize(564, 804, { fit: 'cover' })
    .png()
    .toBuffer();
  const img = await sharp({
    create: {
      width: 600,
      height: 840,
      channels: 3,
      background: '#' + randomBytes(3).toString('hex'),
    },
  })
    .composite([{ input: panel, gravity: 'centre' }])
    .png()
    .toBuffer();
  digests.push(createHash('sha256').update(img).digest('hex'));
  await writeFile(join(dir, name), img);
}
let browser: Browser | undefined;
try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  const email = nonce + '@example.invalid',
    password = randomUUID();
  admin = (
    await payload.create({ collection: 'users', data: { email, password, name: 'Drawing QA' } })
  ).id;
  token = (await payload.login({ collection: 'users', data: { email, password } })).token!;
  const book = await payload.create({
    collection: 'novels',
    data: {
      slug: 'n-' + nonce.replaceAll('-', ''),
      title: nonce,
      language: 'zh-CN',
      _status: 'published',
    },
  });
  novel = book.id;
  const series = join(folder, 'comic'),
    part = join(series, '01');
  await mkdir(part, { recursive: true });
  await mkdir(art);
  for (const file of ['1.png', '2.png', '3.png', '4.png']) await image(part, file);
  await image(series, 'cover.png');
  await image(art, 'art.png');
  await cli('comics', series, '--init');
  await cli('artworks', art, '--init');
  const manifest = JSON.parse(await readFile(join(series, 'comic.json'), 'utf8'));
  comicSlug = manifest.id;
  manifest.title = 'Comic ' + nonce;
  manifest.novel = book.slug;
  manifest.direction = 'rtl';
  manifest.episodes[0].pages[3].spread = true;
  await writeFile(join(series, 'comic.json'), JSON.stringify(manifest));
  const gallery = JSON.parse(await readFile(join(art, 'artwork.json'), 'utf8'));
  artSlug = gallery.id;
  gallery.comic = comicSlug;
  gallery.novel = book.slug;
  gallery.title = 'Art ' + nonce;
  await writeFile(join(art, 'artwork.json'), JSON.stringify(gallery));
  await cli('comics', series, '--dry-run');
  await cli('comics', series);
  await cli('artworks', art);
  async function copies() {
    return (
      await payload.find({
        collection: 'drawings',
        where: { digest: { in: digests } },
        pagination: false,
      })
    ).docs;
  }
  const files = await copies();
  assert.equal(files.length, 6);
  const drawing = files.find((f) => f.digest === digests[0])!,
    thumb = files.find((f) => f.digest === digests[5])!;
  const url = (s: string) => new URL(s, origin);
  assert.ok(thumb.sizes?.thumb?.url);
  for (const file of [drawing.url!, thumb.sizes.thumb.url]) {
    assert.ok([401, 403, 404].includes((await fetch(url(file))).status), 'draft file ' + file);
  }
  console.info('PASS draft page and gallery files denied');
  await cli('comics', series, '--publish');
  await cli('artworks', art, '--publish');
  await cli('comics', series, '--publish');
  assert.equal((await copies()).length, 6);
  const response = await fetch(url(drawing.url!));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') || '', /no-store/);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal((await sharp(bytes).metadata()).format, 'webp');
  const control = await sharp(join(part, '1.png')).webp({ quality: 88 }).toBuffer();
  assert.notDeepEqual(
    await sharp(bytes).raw().toBuffer(),
    await sharp(control).raw().toBuffer(),
    'watermark in pixels',
  );
  assert.equal(
    (await fetch(url('/_next/image?url=' + encodeURIComponent(drawing.url!) + '&w=640&q=75')))
      .status,
    400,
  );
  const base = '/creations/comics/' + comicSlug,
    episode = base + '/e-0001',
    painting = '/creations/artworks/' + artSlug;
  const desktop = await browser.newPage({
    viewport: { width: 1366, height: 900 },
    locale: 'en-US',
  });
  await desktop.goto(url('/creations').href);
  assert.ok(await desktop.locator('a[href="' + base + '"]').count());
  assert.ok(await desktop.locator('a[href="' + painting + '"]').count());
  await desktop.goto(url('/creations/novels/' + book.slug).href);
  assert.ok(await desktop.locator('a[href="' + base + '"]').count());
  await desktop.goto(url(base).href);
  assert.ok(await desktop.locator('a[href="/creations/novels/' + book.slug + '"]').count());
  await desktop.goto(url(episode).href);
  await desktop.locator('.ink-reader').waitFor();
  await desktop.keyboard.press('ArrowLeft');
  await desktop.locator('#p-0002').waitFor();
  await desktop.getByLabel('Reading mode').selectOption('double');
  assert.equal(await desktop.locator('.ink-sheets figure').count(), 2);
  await desktop
    .locator('.ink-sheets img')
    .evaluateAll((images) => Promise.all(images.map((img) => (img as HTMLImageElement).decode())));
  assert.ok(
    await desktop.locator('.ink-viewport').evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
    'Double pages must fit vertically',
  );
  await mkdir('test-results/drawings', { recursive: true });
  await desktop.screenshot({ path: 'test-results/drawings/desktop.png' });
  await desktop.keyboard.press('ArrowLeft');
  await desktop.locator('#p-0004').waitFor();
  assert.equal(await desktop.locator('.ink-sheets figure').count(), 1);
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'en-US',
  });
  await mobile.goto(url(episode + '#p-0002').href);
  await mobile.locator('#p-0002').waitFor();
  await mobile
    .locator('.ink-sheets img')
    .first()
    .evaluate((img: HTMLImageElement) => img.decode());
  await mobile.screenshot({ path: 'test-results/drawings/mobile.png' });
  const mobileImage = await mobile.locator('.ink-sheets img').boundingBox();
  assert.ok(mobileImage && mobileImage.width >= 380 && mobileImage.width <= 390);
  await mobile.getByLabel('Reading mode').selectOption('strip');
  assert.equal(await mobile.locator('figure img').count(), 4);
  await mobile.getByLabel('Page', { exact: true }).selectOption('3');
  await mobile.getByLabel('Reading mode').selectOption('single');
  await mobile.locator('#p-0004').waitFor();
  await mobile.goto(url(painting).href);
  await mobile.locator('.art-print button').click();
  assert.equal(await mobile.locator('.art-print').getAttribute('data-large'), 'true');
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.info(
    'PASS homepage, original novel links, gallery zoom, desktop RTL/double/spread and mobile anchor/scroll',
  );
  await image(part, '1.png');
  await cli('comics', series);
  const replacement = (await copies()).find((f) => f.digest === digests.at(-1))!;
  assert.ok([401, 403, 404].includes((await fetch(url(replacement.url!))).status));
  assert.equal((await fetch(url(drawing.url!))).status, 200);
  const comic = (
    await payload.find({ collection: 'comics', where: { slug: { equals: comicSlug } } })
  ).docs[0];
  await payload.update({ collection: 'comics', id: comic.id, data: { _status: 'draft' } });
  assert.ok([401, 403, 404].includes((await fetch(url(drawing.url!))).status));
  assert.equal((await fetch(url(episode))).status, 404);
  console.info('PASS retry deduplication, draft revision isolation and unpublishing');
} finally {
  await browser?.close();
  const comics = await payload.find({
    collection: 'comics',
    where: { slug: { equals: comicSlug } },
    draft: true,
  });
  for (const c of comics.docs)
    await payload.delete({ collection: 'episodes', where: { comic: { equals: c.id } } });
  if (artSlug)
    await payload.delete({ collection: 'artworks', where: { slug: { equals: artSlug } } });
  for (const c of comics.docs) await payload.delete({ collection: 'comics', id: c.id });
  if (novel) await payload.delete({ collection: 'novels', id: novel });
  if (digests.length)
    await payload.delete({ collection: 'drawings', where: { digest: { in: digests } } });
  if (admin) await payload.delete({ collection: 'users', id: admin });
  await payload.destroy();
  await rm(folder, { recursive: true, force: true });
}

console.info('Temporary drawing records, R2 files and administrator cleaned.');
process.exit(0);
