import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { toString } from 'mdast-util-to-string';

/** 中日韩按字、其他文字按词计数，不含标点与 Markdown 语法；保存章节时写入 wordCount。 */
export function countNovelWords(markdown: string) {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown);
  const text = toString(tree, { includeImageAlt: false, includeHtml: false });
  return (
    text.match(
      /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]|[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu,
    )?.length ?? 0
  );
}
