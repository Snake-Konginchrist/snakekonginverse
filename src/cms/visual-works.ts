import type { CollectionConfig, Field, ArrayField, AccessResult, TextField } from 'payload';
import { editorialAccess } from './access';
import { validSlug } from './fields';
import { preservePublicationDate } from './publication-date';
import { drawingVisibilityHooks } from './drawing-visibility';
import { randomUUID } from 'node:crypto';

const stableSlug = (prefix: string): TextField => ({
  name: 'slug',
  label: '固定标识',
  type: 'text',
  required: true,
  validate: validSlug,
  defaultValue: () => prefix + '-' + randomUUID().replaceAll('-', '').slice(0, 16),
});
const common = (prefix: string): Field[] => [
  { name: 'title', label: '作品名', type: 'text', required: true },
  { ...stableSlug(prefix), unique: true },
  { name: 'description', label: '作品说明', type: 'textarea' },
  { name: 'publishedAt', label: '首次发表时间', type: 'date' },
];
const novel: Field = {
  name: 'novel',
  type: 'relationship',
  relationTo: 'novels',
  label: '关联小说（可选）',
  index: true,
};
function pageFields(spreads: boolean): ArrayField {
  return {
    name: 'pages',
    label: '画页（拖动排序）',
    type: 'array',
    required: true,
    minRows: 1,
    validate: (rows) => {
      if (!Array.isArray(rows) || !rows.length) return '至少需要一张画页';
      const keys = rows.map((row) => (row as { slug?: string }).slug);
      return new Set(keys).size === keys.length || '画页标识不能重复';
    },
    fields: [
      stableSlug('p'),
      { name: 'image', type: 'upload', relationTo: 'drawings', required: true, label: '画稿' },
      { name: 'alt', label: '画面描述', type: 'text' },
      ...(spreads ? [{ name: 'spread', label: '跨页大画面', type: 'checkbox' } as Field] : []),
    ],
  };
}
const base = {
  admin: { group: '创作', useAsTitle: 'title' },
  access: editorialAccess,
  versions: { drafts: true, maxPerDoc: 20 },
  // 发布状态与画页引用决定公开图片可见性，变更后清空核验缓存。
  hooks: { beforeChange: [preservePublicationDate], ...drawingVisibilityHooks },
};
export const Comics: CollectionConfig = {
  ...base,
  slug: 'comics',
  labels: { singular: '漫画', plural: '漫画' },
  fields: [
    ...common('m'),
    { name: 'cover', type: 'upload', relationTo: 'drawings', label: '漫画封面' },
    { ...novel, label: '原作小说（改编作品选填）' },
    {
      name: 'direction',
      type: 'select',
      label: '默认读法',
      required: true,
      defaultValue: 'ltr',
      options: [
        { label: '从左到右', value: 'ltr' },
        { label: '从右到左', value: 'rtl' },
        { label: '纵向条漫', value: 'strip' },
      ],
    },
  ],
};
export const Episodes: CollectionConfig = {
  ...base,
  slug: 'episodes',
  labels: { singular: '漫画话', plural: '漫画分话' },
  access: {
    ...editorialAccess,
    read: ({ req }): AccessResult =>
      req.user
        ? true
        : {
            and: [
              { _status: { equals: 'published' } },
              { 'comic._status': { equals: 'published' } },
            ],
          },
  },
  indexes: [{ fields: ['comic', 'slug'], unique: true }],
  fields: [
    {
      name: 'comic',
      label: '所属漫画',
      type: 'relationship',
      relationTo: 'comics',
      required: true,
      index: true,
    },
    { name: 'title', label: '话名', type: 'text', required: true },
    stableSlug('e'),
    {
      name: 'position',
      label: '话序（从 0 开始）',
      type: 'number',
      required: true,
      min: 0,
      defaultValue: 0,
    },
    { name: 'publishedAt', type: 'date', label: '发表时间' },
    pageFields(true),
  ],
};
export const Artworks: CollectionConfig = {
  ...base,
  slug: 'artworks',
  labels: { singular: '画作', plural: '画廊' },
  fields: [
    ...common('a'),
    novel,
    {
      name: 'comic',
      label: '关联漫画（可选）',
      type: 'relationship',
      relationTo: 'comics',
      index: true,
    },
    pageFields(false),
  ],
};
