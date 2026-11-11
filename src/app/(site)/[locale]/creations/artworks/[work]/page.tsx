import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { artBySlug, relatedWork, idOf, panels } from '@/lib/visual-works';
import { ArtPrint } from '@/components/drawings/art-print';
import site from '@/config/site.json';
type Props = { params: Promise<{ work: string }> };
export async function generateMetadata({ params }: Props) {
  const doc = await artBySlug((await params).work);
  if (!doc) notFound();
  return { title: doc.title, description: doc.description };
}
export default async function Page({ params }: Props) {
  const doc = await artBySlug((await params).work);
  if (!doc) notFound();
  const [images, novel, comic, t, n] = await Promise.all([
    panels(doc.pages, doc.title),
    relatedWork('novels', idOf(doc.novel)),
    relatedWork('comics', idOf(doc.comic)),
    getTranslations('drawings'),
    getTranslations('novels'),
  ]);
  return (
    <article className="novel-shell">
      <Link href="/creations/artworks">← {t('artworks')}</Link>
      <h1 className="drawing-title">{doc.title}</h1>
      {doc.description && <p className="novel-summary">{doc.description}</p>}
      <div className="drawing-links">
        {novel && (
          <Link href={'/creations/novels/' + novel.slug}>
            {n('library')} · {novel.title} ↗
          </Link>
        )}
        {comic && (
          <Link href={'/creations/comics/' + comic.slug}>
            {t('comics')} · {comic.title} ↗
          </Link>
        )}
      </div>
      {images.map((p) => (
        <ArtPrint panel={p} key={p.slug} />
      ))}
      <p className="novel-rights">
        © {site.author} · {n('rights')}
      </p>
    </article>
  );
}
