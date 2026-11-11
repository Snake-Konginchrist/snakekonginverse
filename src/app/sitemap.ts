import type { MetadataRoute } from 'next';
import { cms, kinds } from '@/lib/content';
import { locales, localizedPath } from '@/i18n/routing';
import { requiredEnv } from '@/lib/env';
import siteConfig from '@/config/site.json';

export const dynamic = 'force-dynamic';
/** 分页遍历而非固定截取，站点增长后仍覆盖全部已发布内容。 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = requiredEnv('NEXT_PUBLIC_SITE_URL');
  const publicRoutes = kinds;
  const result: MetadataRoute.Sitemap = locales.flatMap((locale) => [
    { url: `${origin}${localizedPath('/', locale)}` },
    ...publicRoutes.map((route) => ({ url: `${origin}${localizedPath(`/${route}`, locale)}` })),
  ]);
  const payload = await cms();
  for (const collection of ['pages', 'entries'] as const) {
    let page = 1;
    let more = true;
    while (more) {
      const batch = await payload.find({
        collection,
        page,
        limit: siteConfig.sitemapPageSize,
        depth: 0,
        overrideAccess: false,
      });
      for (const doc of batch.docs) {
        const pathname = 'path' in doc ? doc.path : `/${doc.kind}/${doc.slug}`;
        for (const locale of locales) {
          result.push({
            url: `${origin}${localizedPath(pathname, locale)}`,
            lastModified: doc.updatedAt,
          });
        }
      }
      more = batch.hasNextPage;
      page++;
    }
  }
  const novels = await payload.find({
    collection: 'novels',
    pagination: false,
    overrideAccess: false,
    depth: 0,
  });
  for (const novel of novels.docs) {
    const base = `${origin}/creations/novels/${novel.slug}`;
    result.push({ url: base, lastModified: novel.updatedAt });
    const chapters = await payload.find({
      collection: 'chapters',
      where: { novel: { equals: novel.id } },
      pagination: false,
      overrideAccess: false,
      depth: 0,
      select: { slug: true, updatedAt: true },
    });
    for (const chapter of chapters.docs)
      result.push({ url: `${base}/${chapter.slug}`, lastModified: chapter.updatedAt });
  }
  for (const collection of ['comics', 'artworks'] as const) {
    const base = origin + '/creations/' + collection;
    let page = 1;
    while (true) {
      const batch = await payload.find({
        collection,
        page,
        limit: siteConfig.sitemapPageSize,
        select: { slug: true, updatedAt: true },
        overrideAccess: false,
        depth: 0,
      });
      if (page === 1 && batch.totalDocs) result.push({ url: base });
      for (const work of batch.docs) {
        const url = base + '/' + work.slug;
        result.push({ url, lastModified: work.updatedAt });
        if (collection === 'comics') {
          const episodes = await payload.find({
            collection: 'episodes',
            where: { comic: { equals: work.id } },
            pagination: false,
            select: { slug: true, updatedAt: true },
            depth: 0,
            overrideAccess: false,
          });
          for (const e of episodes.docs)
            result.push({ url: url + '/' + e.slug, lastModified: e.updatedAt });
        }
      }
      if (!batch.hasNextPage) break;
      page++;
    }
  }
  return result;
}
