import { getLocale, getTranslations } from 'next-intl/server';

/** 字数在保存章节时计算，目录和阅读页不再为统计而读取全部正文。 */
export async function WordCount({ count }: { count: number | null | undefined }) {
  const locale = await getLocale();
  const t = await getTranslations('novels');
  return (
    <span className="novel-word-count">
      {t('wordCount', { count: new Intl.NumberFormat(locale).format(count ?? 0) })}
    </span>
  );
}
