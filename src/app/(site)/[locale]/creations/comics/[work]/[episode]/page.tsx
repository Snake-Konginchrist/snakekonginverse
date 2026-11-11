import { notFound } from 'next/navigation';
import { comicBySlug, episodeBySlug, episodeList, panels } from '@/lib/visual-works';
import { Reader } from '@/components/drawings/reader';
type Props = { params: Promise<{ work: string; episode: string }> };
async function load({ params }: Props) {
  const { work, episode } = await params,
    comic = await comicBySlug(work);
  if (!comic) notFound();
  const part = await episodeBySlug(comic.id, episode);
  if (!part) notFound();
  return { comic, part };
}
export async function generateMetadata(props: Props) {
  const { comic, part } = await load(props);
  return { title: part.title + ' · ' + comic.title };
}
export default async function Page(props: Props) {
  const { comic, part } = await load(props);
  const [pages, parts] = await Promise.all([panels(part.pages, part.title), episodeList(comic.id)]);
  if (!pages.length) notFound();
  const next = parts[parts.findIndex((p) => p.id === part.id) + 1],
    base = '/creations/comics/' + comic.slug;
  return (
    <Reader
      key={part.id}
      title={part.title}
      direction={comic.direction}
      back={base}
      next={next && base + '/' + next.slug}
      pages={pages}
    />
  );
}
