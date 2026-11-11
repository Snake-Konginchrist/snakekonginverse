import { VisualArchive } from '@/components/drawings/archive';
import { getTranslations } from 'next-intl/server';
export async function generateMetadata() {
  return { title: (await getTranslations('drawings'))('comics') };
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; filter?: string }>;
}) {
  const { page, filter } = await searchParams;
  return <VisualArchive kind="comics" page={Number(page ?? 1)} filter={filter} />;
}
