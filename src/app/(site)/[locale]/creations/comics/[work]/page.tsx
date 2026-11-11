import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Related } from '@/components/drawings/archive';
import { comicBySlug, episodeList, relatedWork, idOf, panels } from '@/lib/visual-works';
type Props = { params: Promise<{ work: string }> };
export async function generateMetadata({ params }: Props) {
  const doc = await comicBySlug((await params).work);
  if (!doc) notFound();
  return { title: doc.title, description: doc.description };
}
export default async function Page({ params }: Props) {
  const doc = await comicBySlug((await params).work);
  if (!doc) notFound();
  const [eps, novel, n, t, cover] = await Promise.all([
    episodeList(doc.id),
    relatedWork('novels', idOf(doc.novel)),
    getTranslations('novels'),
    getTranslations('drawings'),
    panels(doc.cover ? [{ slug: 'cover', image: doc.cover }] : [], doc.title),
  ]);
  const base = '/creations/comics/' + doc.slug;
  return (
    <div className="novel-shell">
      <Link href="/creations/comics">← {t('comics')}</Link>
      <header className="novel-heading">
        <div className="novel-cover">
          {cover[0] ? (
            <Image unoptimized src={cover[0].src} fill alt={doc.title} />
          ) : (
            <div className="novel-typographic-cover">
              <strong>{doc.title}</strong>
            </div>
          )}
        </div>
        <div>
          <h1>{doc.title}</h1>
          <p className="novel-summary">{doc.description}</p>
          <div className="drawing-links">
            {eps[0] && (
              <Link className="novel-start" href={base + '/' + eps[0].slug}>
                {n('start')} →
              </Link>
            )}
            {novel && (
              <Link href={'/creations/novels/' + novel.slug}>
                {t('source')} · {novel.title} ↗
              </Link>
            )}
          </div>
        </div>
      </header>
      <h2>
        {n('contents')} <small>{eps.length}</small>
      </h2>
      {!eps.length && <p>{n('empty')}</p>}
      <ol className="novel-contents">
        {eps.map((e, i) => (
          <li key={e.id}>
            <Link href={base + '/' + e.slug}>
              <span>{i + 1}</span>
              <strong>{e.title}</strong>
              <span>↗</span>
            </Link>
          </li>
        ))}
      </ol>
      <Related kind="artworks" where={{ comic: { equals: doc.id } }} />
    </div>
  );
}
