import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Bookshelf } from '@/components/novels/bookshelf';
import { getNovels } from '@/lib/novels';
import { visualCards, type Card, type Kind } from '@/lib/visual-works';
import type { Where } from 'payload';
import { notFound } from 'next/navigation';

export async function CardGrid({ cards, showKind = false }: { cards: Card[]; showKind?: boolean }) {
  const t = await getTranslations('drawings'),
    n = await getTranslations('novels');
  return (
    <div className="drawing-grid">
      {cards.map((card) => (
        <Link key={card.href} href={card.href} className="drawing-card" data-kind={card.kind}>
          <div className="drawing-mat">
            {card.image ? (
              <Image
                unoptimized
                src={card.image}
                width={480}
                height={600}
                alt=""
                draggable={false}
              />
            ) : (
              <span>{card.title}</span>
            )}
          </div>
          {showKind && (
            <small className="drawing-kind">
              {card.kind === 'novels' ? n('library') : t(card.kind)}
            </small>
          )}
          <strong>{card.title}</strong>
        </Link>
      ))}
    </div>
  );
}
export async function Related({ kind, where }: { kind: Kind; where: Where }) {
  const { cards } = await visualCards(kind, where, 1, 0);
  const t = await getTranslations('drawings');
  return cards.length ? (
    <section className="drawing-section">
      <h2>{t(kind === 'comics' ? 'adaptations' : 'relatedArt')}</h2>
      <CardGrid cards={cards} />
    </section>
  ) : null;
}
export async function CreationShelves({ generalEntries }: { generalEntries: boolean }) {
  const [novels, comics, art, t, n, a] = await Promise.all([
    getNovels(),
    visualCards('comics', undefined, 1, 6),
    visualCards('artworks', undefined, 1, 6),
    getTranslations('drawings'),
    getTranslations('novels'),
    getTranslations('archive'),
  ]);
  const groups = [
    { key: 'novels', title: n('library'), count: novels.totalDocs },
    { key: 'comics', title: t('comics'), count: comics.count },
    { key: 'artworks', title: t('artworks'), count: art.count },
  ].filter((g) => g.count);
  const books: Card[] = novels.docs.map((doc) => ({
    title: doc.title,
    href: '/creations/novels/' + doc.slug,
    kind: 'novels',
    date: doc.publishedAt || doc.createdAt,
    image: typeof doc.cover === 'object' ? doc.cover?.url : null,
  }));
  const latest = [...books, ...comics.cards, ...art.cards]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);
  return (
    <>
      {groups.length > 1 && (
        <>
          <nav className="drawing-jumps">
            {groups.map((g) => (
              <a key={g.key} href={'#' + g.key}>
                {g.title} <small>{g.count}</small>
              </a>
            ))}
          </nav>
          <section className="drawing-section">
            <h2>{t('recent')}</h2>
            <CardGrid cards={latest} showKind />
          </section>
        </>
      )}
      {novels.totalDocs > 0 && (
        <div id="novels">
          <Bookshelf />
        </div>
      )}
      {(
        [
          { key: 'comics', data: comics },
          { key: 'artworks', data: art },
        ] as const
      ).map(
        ({ key, data }) =>
          data.count > 0 && (
            <section key={key} id={key} className="drawing-section">
              <header>
                <h2>{t(key)}</h2>
                <Link href={'/creations/' + key}>{t('all')} →</Link>
              </header>
              <CardGrid cards={data.cards} />
            </section>
          ),
      )}
      {!groups.length && !generalEntries && <p>{a('emptyTitle')}</p>}
    </>
  );
}
export async function VisualArchive({
  kind,
  page,
  filter,
}: {
  kind: Kind;
  page: number;
  filter?: string;
}) {
  if (!Number.isSafeInteger(page) || page < 1) notFound();
  const t = await getTranslations('drawings'),
    common = await getTranslations('common');
  const where =
    kind === 'comics' && ['original', 'adapted'].includes(filter || '')
      ? { novel: { exists: filter === 'adapted' } }
      : undefined;
  const { cards, more, total } = await visualCards(kind, where, page);
  if (page > 1 && page > total) notFound();
  const base = '/creations/' + kind;
  const url = (p: number) => base + '?page=' + p + (where ? '&filter=' + filter : '');
  return (
    <div className="novel-shell">
      <Link href="/creations">← {t('creations')}</Link>
      <h1 className="drawing-title">{t(kind)}</h1>
      {kind === 'comics' && (
        <nav className="drawing-jumps">
          {(['all', 'original', 'adapted'] as const).map((f) => (
            <Link
              aria-current={f === (where ? filter : 'all') ? 'page' : undefined}
              key={f}
              href={f === 'all' ? base : base + '?filter=' + f}
            >
              {t(f)}
            </Link>
          ))}
        </nav>
      )}
      {cards.length ? <CardGrid cards={cards} /> : <p>{t('empty')}</p>}
      <nav className="drawing-links">
        {page > 1 && <Link href={url(page - 1)}>← {common('previous')}</Link>}
        {more && <Link href={url(page + 1)}>{common('next')} →</Link>}
      </nav>
    </div>
  );
}
