import { cache } from 'react';
import { cms } from './content';

export const getNovels = cache(async () =>
  (await cms()).find({
    collection: 'novels',
    overrideAccess: false,
    pagination: false,
    sort: '-updatedAt',
  }),
);
export const getNovel = cache(async (slug: string) => {
  const result = await (
    await cms()
  ).find({
    collection: 'novels',
    where: { slug: { equals: slug } },
    overrideAccess: false,
    limit: 1,
  });
  return result.docs[0] ?? null;
});
/** 目录与前后章导航只读元信息，不随章节数量读取整本书的正文。 */
export const getChapters = cache(async (novel: number) =>
  (await cms()).find({
    collection: 'chapters',
    where: { novel: { equals: novel } },
    overrideAccess: false,
    pagination: false,
    sort: ['position', 'slug'],
    depth: 0,
    select: { wordCount: true, publishedAt: true, title: true, slug: true, position: true },
  }),
);
export const getChapter = cache(async (novel: number, slug: string) => {
  const result = await (
    await cms()
  ).find({
    collection: 'chapters',
    where: { and: [{ novel: { equals: novel } }, { slug: { equals: slug } }] },
    overrideAccess: false,
    depth: 0,
    limit: 1,
    select: { wordCount: true, publishedAt: true, title: true, slug: true },
  });
  return result.docs[0] ?? null;
});
/**
 * 正文字段对未登录请求不可读，阅读页需服务端读取。
 * 只能传入已经通过 getChapter 公开权限确认的章节；读取的是主表中的已发布正文。
 */
export const getChapterBody = cache(async (chapter: number) => {
  const result = await (
    await cms()
  ).find({
    collection: 'chapters',
    where: { and: [{ id: { equals: chapter } }, { _status: { equals: 'published' } }] },
    overrideAccess: true,
    depth: 0,
    limit: 1,
    select: { markdown: true },
  });
  return result.docs[0]?.markdown ?? null;
});
