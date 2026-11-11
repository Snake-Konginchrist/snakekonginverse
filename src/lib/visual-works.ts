import { cache } from 'react';
import type { Where } from 'payload';
import { cms } from './content';
import type { Artwork, Comic, Drawing, Episode } from '@/payload-types';

export const publicQuery = { overrideAccess: false, depth: 0 } as const;
export const comicBySlug = cache(
  async (slug: string) =>
    (
      await (
        await cms()
      ).find({ collection: 'comics', where: { slug: { equals: slug } }, limit: 1, ...publicQuery })
    ).docs[0],
);
export const artBySlug = cache(
  async (slug: string) =>
    (
      await (
        await cms()
      ).find({
        collection: 'artworks',
        where: { slug: { equals: slug } },
        limit: 1,
        ...publicQuery,
      })
    ).docs[0],
);
export const episodeList = cache(
  async (comic: number) =>
    (
      await (
        await cms()
      ).find({
        collection: 'episodes',
        where: { comic: { equals: comic } },
        pagination: false,
        sort: ['position', 'slug'],
        select: { slug: true, title: true },
        ...publicQuery,
      })
    ).docs,
);
export const episodeBySlug = cache(
  async (comic: number, slug: string) =>
    (
      await (
        await cms()
      ).find({
        collection: 'episodes',
        where: { and: [{ comic: { equals: comic } }, { slug: { equals: slug } }] },
        limit: 1,
        ...publicQuery,
      })
    ).docs[0],
);

type Ref<T extends { id: number }> = number | T | null | undefined;
export function idOf<T extends { id: number }>(ref: Ref<T>) {
  return typeof ref === 'number' ? ref : ref?.id;
}
export async function relatedWork(collection: 'novels' | 'comics', id?: number) {
  if (!id) return null;
  return (
    await (
      await cms()
    ).find({
      collection,
      where: { id: { equals: id } },
      limit: 1,
      select: { slug: true, title: true },
      ...publicQuery,
    })
  ).docs[0];
}
// Only resolve IDs from a published parent's selected rows. Public file requests independently verify their current references.
async function drawings(refs: Ref<Drawing>[]) {
  const ids = [...new Set(refs.map(idOf).filter((id): id is number => id !== undefined))];
  if (!ids.length) return new Map<number, Drawing>();
  const result = await (
    await cms()
  ).find({
    collection: 'drawings',
    where: { id: { in: ids } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });
  return new Map(result.docs.map((doc) => [doc.id, doc]));
}
export type Panel = {
  slug: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  spread: boolean;
};
export async function panels(
  rows: Episode['pages'] | Artwork['pages'],
  title: string,
): Promise<Panel[]> {
  const files = await drawings(rows.map((p) => p.image));
  return rows.flatMap((p, i) => {
    const file = files.get(idOf(p.image)!);
    return file?.url
      ? [
          {
            slug: p.slug,
            src: file.url,
            width: file.width || 1,
            height: file.height || 1,
            alt: p.alt || title + ' · ' + (i + 1),
            spread: 'spread' in p && p.spread === true,
          },
        ]
      : [];
  });
}
export type Kind = 'comics' | 'artworks';
export type Card = {
  href: string;
  title: string;
  image?: string | null;
  date: string;
  kind: Kind | 'novels';
};
export async function visualCards(kind: Kind, where?: Where, page = 1, limit = 12) {
  const result = await (
    await cms()
  ).find({ collection: kind, where, page, limit, sort: ['-publishedAt', '-id'], ...publicQuery });
  const cover = (doc: Comic | Artwork) => ('pages' in doc ? doc.pages?.[0]?.image : doc.cover);
  const files = await drawings(result.docs.map(cover));
  const cards: Card[] = result.docs.map((doc) => {
    const file = files.get(idOf(cover(doc))!);
    return {
      title: doc.title,
      href: '/creations/' + kind + '/' + doc.slug,
      kind,
      date: doc.publishedAt || doc.createdAt,
      image: file?.sizes?.thumb?.url || file?.url,
    };
  });
  return { cards, more: result.hasNextPage, total: result.totalPages, count: result.totalDocs };
}
