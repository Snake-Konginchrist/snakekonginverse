import type {
  AccessResult,
  CollectionBeforeChangeHook,
  CollectionConfig,
  FieldAccess,
} from 'payload';
import { countNovelWords } from '../lib/word-count';
import { editorialAccess } from './access';
import { validSlug } from './fields';
import { preservePublicationDate } from './publication-date';

export const Novels: CollectionConfig = {
  slug: 'novels',
  labels: { singular: '小说', plural: '小说' },
  admin: { useAsTitle: 'title', group: '内容' },
  access: editorialAccess,
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: { beforeChange: [preservePublicationDate] },
  fields: [
    {
      name: 'publishedAt',
      type: 'date',
      label: '发布日期',
      admin: { description: '未填写时首次发布自动记录；已有日期保持不变。' },
    },
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, validate: validSlug },
    { name: 'description', type: 'textarea' },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'language', type: 'text', required: true, defaultValue: 'zh-CN' },
    { name: 'completed', type: 'checkbox', defaultValue: false },
  ],
};

const signedIn: FieldAccess = ({ req }) => Boolean(req.user);
/** 部分更新未带正文时按原正文计数，字数始终与当前保存的正文一致。 */
export const storeWordCount: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const markdown = typeof data.markdown === 'string' ? data.markdown : originalDoc?.markdown;
  if (typeof markdown === 'string') data.wordCount = countNovelWords(markdown);
  return data;
};

export const Chapters: CollectionConfig = {
  slug: 'chapters',
  labels: { singular: '章节', plural: '小说章节' },
  admin: {
    useAsTitle: 'title',
    group: '内容',
    defaultColumns: ['title', 'novel', 'position', '_status'],
  },
  access: {
    ...editorialAccess,
    read: async ({ req }): Promise<AccessResult> => {
      if (req.user) return true;
      const books = await req.payload.find({
        collection: 'novels',
        where: { _status: { equals: 'published' } },
        pagination: false,
        depth: 0,
        overrideAccess: false,
        req,
      });
      return {
        and: [
          { _status: { equals: 'published' } },
          { novel: { in: books.docs.map((book) => book.id) } },
        ],
      };
    },
  },
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: { beforeChange: [preservePublicationDate, storeWordCount] },
  indexes: [{ fields: ['novel', 'slug'], unique: true }],
  fields: [
    {
      name: 'publishedAt',
      type: 'date',
      label: '发布日期',
      admin: { description: '未填写时首次发布自动记录；已有日期保持不变。' },
    },
    { name: 'novel', type: 'relationship', relationTo: 'novels', required: true, index: true },
    { name: 'slug', type: 'text', required: true, validate: validSlug },
    { name: 'title', type: 'text', required: true },
    { name: 'position', type: 'number', required: true, min: 0 },
    {
      name: 'wordCount',
      type: 'number',
      label: '字数',
      admin: { readOnly: true, description: '保存时根据正文自动计算。' },
    },
    {
      name: 'markdown',
      type: 'textarea',
      required: true,
      // 公开正文只由服务端阅读页输出；REST 与 GraphQL 不向未登录请求返回全文。
      access: { read: signedIn },
      admin: { description: '支持 Markdown、$行内公式$ 和 $$独立公式$$。' },
    },
  ],
};
