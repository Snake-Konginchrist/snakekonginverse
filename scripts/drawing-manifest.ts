import { readingDimensions } from '../src/lib/reading-image';
import { createHash, randomUUID } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { insideFile, readCover, validatePublicationDate } from './novel-import-validation';

export type WorkKind = 'comics' | 'artworks';
export type Page = { id: string; file: string; alt?: string; spread?: boolean };
type Part = { id: string; title: string; pages: Page[] };
export type Manifest = {
  id: string;
  title: string;
  description?: string;
  publishedAt?: string;
  novel?: string | null;
  comic?: string | null;
  cover?: string;
  direction?: 'ltr' | 'rtl' | 'strip';
  episodes?: Part[];
  pages?: Page[];
};
const images = /\.(png|jpe?g|webp|avif)$/i;
const numbered = (prefix: string, i: number) => prefix + '-' + String(i + 1).padStart(4, '0');
const fileName = (kind: WorkKind) => (kind === 'comics' ? 'comic.json' : 'artwork.json');
async function entries(folder: string) {
  return (await readdir(folder, { withFileTypes: true })).sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { numeric: true }),
  );
}
async function pages(folder: string, dir = ''): Promise<Page[]> {
  return (await entries(join(folder, dir)))
    .filter((e) => e.isFile() && images.test(e.name))
    .map((e, i) => ({ id: numbered('p', i), file: join(dir, e.name) }));
}
export async function initManifest(kind: WorkKind, folder: string) {
  const comic = kind === 'comics';
  const data: Manifest = {
    id: (comic ? 'm-' : 'a-') + randomUUID().replaceAll('-', '').slice(0, 16),
    title: basename(folder),
  };
  if (comic) {
    data.direction = 'ltr';
    data.episodes = [];
    const files = await entries(folder);
    data.cover = files.find(
      (e) => e.isFile() && /^cover\.(png|jpe?g|webp|avif)$/i.test(e.name),
    )?.name;
    for (const dir of files.filter((d) => d.isDirectory() && !d.name.startsWith('.'))) {
      const drawings = await pages(folder, dir.name);
      if (drawings.length)
        data.episodes.push({
          id: numbered('e', data.episodes.length),
          title: dir.name,
          pages: drawings,
        });
    }
    if (!data.episodes.length) throw Error('每一话放在单独的子目录内，至少需要一话。');
    data.cover ??= data.episodes[0].pages[0].file;
  } else {
    data.pages = await pages(folder);
    if (!data.pages.length) throw Error('目录中至少需要一张图片。');
  }
  await writeFile(join(folder, fileName(kind)), JSON.stringify(data, null, 2) + '\n', {
    flag: 'wx',
  });
}
const nonempty = (v: unknown) => typeof v === 'string' && Boolean(v.trim());
function checkRows(rows: { id: string }[] | undefined, prefix: string) {
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.some((r) => !r || !new RegExp('^' + prefix + '-[a-z0-9]+$').test(r.id)) ||
    new Set(rows.map((r) => r.id)).size !== rows.length
  )
    throw Error('缺少内容或标识无效、重复：' + prefix);
}
export async function loadManifest(kind: WorkKind, folder: string) {
  const data: Manifest = JSON.parse(await readFile(join(folder, fileName(kind)), 'utf8'));
  if (
    !data ||
    !nonempty(data.title) ||
    !(kind === 'comics' ? /^m-[a-z0-9]+$/ : /^a-[a-z0-9]+$/).test(data.id)
  )
    throw Error('作品标题或 ID 无效');
  if (data.description !== undefined && typeof data.description !== 'string')
    throw Error('简介无效');
  validatePublicationDate(data.publishedAt);
  for (const [value, re] of [
    [data.novel, /^n-[a-z0-9]+$/],
    [data.comic, /^m-[a-z0-9]+$/],
  ] as const) {
    if (value != null && (typeof value !== 'string' || !re.test(value)))
      throw Error('关联作品 ID 无效');
  }
  const files = new Set<string>();
  function validatePages(rows: Page[] | undefined) {
    checkRows(rows, 'p');
    for (const p of rows!) {
      if (
        !nonempty(p.file) ||
        (p.alt !== undefined && typeof p.alt !== 'string') ||
        (p.spread !== undefined && typeof p.spread !== 'boolean')
      )
        throw Error('画页字段无效');
      files.add(p.file);
    }
  }
  if (kind === 'comics') {
    checkRows(data.episodes, 'e');
    if (data.direction !== undefined && !['rtl', 'ltr', 'strip'].includes(data.direction))
      throw Error('读法无效');
    for (const e of data.episodes!) {
      if (!nonempty(e.title)) throw Error('缺少话名');
      validatePages(e.pages);
    }
    if (data.cover !== undefined) {
      if (!nonempty(data.cover)) throw Error('封面路径无效');
      files.add(data.cover);
    }
  } else validatePages(data.pages);
  const hashes = new Map<string, string>();
  for (const file of files) {
    const blob = await readCover(folder, file);
    const buffer = Buffer.from(await blob.arrayBuffer());
    await readingDimensions(buffer);
    hashes.set(file, createHash('sha256').update(buffer).digest('hex'));
  }
  return { data, hashes };
}
export async function sourceFile(folder: string, file: string, expected: string) {
  const buffer = await readFile(await insideFile(folder, file));
  if (createHash('sha256').update(buffer).digest('hex') !== expected)
    throw Error('文件在校验后发生变化：' + file);
  return new Blob([new Uint8Array(buffer)]);
}
