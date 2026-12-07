import assert from 'node:assert/strict';
import test from 'node:test';
import { countNovelWords } from '../../src/lib/word-count';
import { storeWordCount } from '../../src/cms/novels';

type HookArgs = Parameters<typeof storeWordCount>[0];
const run = (data: Record<string, unknown>, originalDoc?: Record<string, unknown>) =>
  storeWordCount({ data, originalDoc } as unknown as HookArgs) as Record<string, unknown>;

test('中日韩按字、其他文字按词计数，忽略标点与 Markdown 语法', () => {
  assert.equal(countNovelWords('你好，世界！'), 4);
  assert.equal(countNovelWords("**Hello** world, it's fine."), 4);
  assert.equal(countNovelWords('# 标题\n\n> 引用 [链接](https://example.com)'), 6);
  assert.equal(countNovelWords('$$x$$ 和 1.5'), 4);
});

test('保存章节时写入字数，未带正文的部分更新沿用原正文', () => {
  assert.equal(run({ markdown: '一二三' }).wordCount, 3);
  assert.equal(run({ _status: 'published' }, { markdown: 'one two' }).wordCount, 2);
  assert.equal(run({ markdown: '新正文', wordCount: 999 }, { markdown: '旧' }).wordCount, 3);
  assert.equal(run({ title: '无正文' }).wordCount, undefined);
});
