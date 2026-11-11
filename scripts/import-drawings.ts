import { basename, resolve } from 'node:path';
import { parseArgs, checkPositions } from './novel-import-validation';
import { initManifest, loadManifest, sourceFile, type Page } from './drawing-manifest';
const [kind, ...args] = process.argv.slice(2);
if (kind !== 'comics' && kind !== 'artworks') throw Error('Specify comics or artworks');
const folder = resolve(parseArgs(args));
if (args.includes('--help')) {
  console.info(`pnpm import:${kind} <folder> [--init | --dry-run | --publish]`);
  process.exit(0);
}
if (args.includes('--init')) {
  await initManifest(kind, folder);
  process.exit(0);
}
const { data, hashes } = await loadManifest(kind, folder);
console.info(`${data.title} · ${hashes.size} images`);
if (args.includes('--dry-run')) process.exit(0);
const base = new URL(process.env.NOVEL_SITE_URL || 'http://localhost:3000');
if (base.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(base.hostname))
  throw Error('Remote imports require HTTPS');
const token = process.env.NOVEL_TOKEN;
if (!token) throw Error('Set NOVEL_TOKEN to an administrator JWT');
async function api(path: string, method = 'GET', body?: unknown) {
  const form = body instanceof FormData;
  const response = await fetch(new URL('/api/' + path, base), {
    method,
    signal: AbortSignal.timeout(60_000),
    redirect: 'error',
    headers: {
      Authorization: 'JWT ' + token,
      ...(form ? {} : { 'Content-Type': 'application/json' }),
    },
    body: form ? body : JSON.stringify(body),
  });
  if (!response.ok)
    throw Error(
      method + ' ' + path.split('?')[0] + ' ' + response.status + ' ' + (await response.text()),
    );
  return response.json();
}
async function find(collection: string, field: string, value: string) {
  return (
    await api(
      `${collection}?depth=0&draft=true&limit=1&where[${field}][equals]=${encodeURIComponent(value)}`,
    )
  ).docs[0];
}
async function relation(collection: string, slug: string | null | undefined) {
  if (slug == null) return slug;
  const doc = await find(collection, 'slug', slug);
  if (!doc) throw Error('关联作品不存在：' + slug);
  return doc.id as number;
}
const publish = args.includes('--publish');
async function save(
  collection: string,
  id: number | undefined,
  fields: Record<string, unknown>,
  live: boolean,
) {
  const path = collection + (id ? '/' + id : '') + (live ? '?depth=0' : '?depth=0&draft=true');
  return (
    await api(path, id ? 'PATCH' : 'POST', { ...fields, _status: live ? 'published' : 'draft' })
  ).doc;
}
const assets = new Map<string, number>();
async function upload(file: string) {
  const digest = hashes.get(file)!;
  const cached = assets.get(digest);
  if (cached) return cached;
  let doc = await find('drawings', 'digest', digest);
  if (!doc) {
    const form = new FormData();
    form.set('file', await sourceFile(folder, file, digest), basename(file));
    form.set('_payload', '{}');
    try {
      doc = (await api('drawings', 'POST', form)).doc;
    } catch (error) {
      doc = await find('drawings', 'digest', digest);
      if (!doc) throw error;
    }
  }
  assets.set(digest, doc.id);
  return doc.id as number;
}
async function linkPages(items: Page[]) {
  const rows = [];
  for (const p of items)
    rows.push({ slug: p.id, image: await upload(p.file), alt: p.alt, spread: p.spread });
  return rows;
}
const existing = await find(kind, 'slug', data.id);
const common = {
  slug: data.id,
  title: data.title,
  description: data.description,
  publishedAt: data.publishedAt,
  novel: await relation('novels', data.novel),
};
if (kind === 'artworks') {
  const comic = await relation('comics', data.comic);
  await save(
    kind,
    existing?.id,
    { ...common, comic, pages: await linkPages(data.pages!) },
    publish,
  );
} else {
  type RemoteEpisode = { slug: string; id: number; position: number };
  const remote: RemoteEpisode[] = [];
  if (existing)
    for (let page = 1; ; page++) {
      const batch = await api(
        `episodes?where[comic][equals]=${existing.id}&depth=0&draft=true&limit=100&page=${page}`,
      );
      remote.push(...batch.docs);
      if (!batch.hasNextPage) break;
    }
  const episodes = data.episodes!;
  checkPositions(
    episodes.map((e, position) => ({ slug: e.id, position })),
    remote,
  );
  const fields = {
    ...common,
    direction: data.direction,
    cover: data.cover ? await upload(data.cover) : undefined,
  };
  const comic = await save(kind, existing?.id, fields, false);
  for (const [position, e] of episodes.entries()) {
    const pages = await linkPages(e.pages);
    await save(
      'episodes',
      remote.find((r) => r.slug === e.id)?.id,
      { slug: e.id, comic: comic.id, title: e.title, position, pages },
      publish,
    );
  }
  if (publish) await save(kind, comic.id, fields, true);
}
console.info(
  (publish ? 'Published' : 'Saved draft') +
    ' · ' +
    new URL('/creations/' + kind + '/' + data.id, base),
);
