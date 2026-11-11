import { createHash } from 'node:crypto';
import { parse } from 'node:path';
import { readingCopy } from '../lib/reading-image';
import { APIError, type Access, type CollectionConfig } from 'payload';
import { authenticated } from './access';
const readDrawing: Access = async ({ req, data, isReadingStaticFile }) => {
  if (req.user) return true;
  if (!isReadingStaticFile || typeof data?.filename !== 'string') return false;
  const asset = await req.payload.db.findOne({
    collection: 'drawings',
    req,
    where: {
      or: [
        { filename: { equals: data.filename } },
        { 'sizes.thumb.filename': { equals: data.filename } },
      ],
    },
  });
  if (!asset) return false;
  const linked = { equals: asset.id };
  const visible = await Promise.all([
    req.payload.count({
      collection: 'comics',
      where: { cover: linked },
      overrideAccess: false,
      req,
    }),
    req.payload.count({
      collection: 'artworks',
      where: { 'pages.image': linked },
      overrideAccess: false,
      req,
    }),
    req.payload.count({
      collection: 'episodes',
      where: { 'pages.image': linked },
      overrideAccess: false,
      req,
    }),
  ]);
  return visible.some((result) => result.totalDocs > 0) ? { id: linked } : false;
};

export const Drawings: CollectionConfig = {
  slug: 'drawings',
  labels: { singular: '画稿', plural: '画稿库' },
  admin: { group: '创作', useAsTitle: 'filename' },
  disableDuplicate: true,
  access: { read: readDrawing, create: authenticated, update: () => false, delete: authenticated },
  upload: {
    disableLocalStorage: true,
    pasteURL: false,
    crop: false,
    focalPoint: false,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    imageSizes: [{ name: 'thumb', width: 480, withoutEnlargement: true }],
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, no-store');
      headers.set('Cross-Origin-Resource-Policy', 'same-origin');
      return headers;
    },
  },
  hooks: {
    beforeOperation: [
      async ({ operation, req, args, overrideAccess }) => {
        if (operation !== 'create') return;
        if (!overrideAccess && !req.user) throw new APIError('请先登录', 403);
        const file = req.file;
        if (!file?.data.length) throw new APIError('请选择本地画稿', 400);
        const digest = createHash('sha256').update(file.data).digest('hex');
        const copy = await readingCopy(file.data).catch((error: Error) => {
          throw new APIError(error.message, 400);
        });
        const label =
          parse(file.name)
            .name.normalize('NFKC')
            .replace(/[^\p{L}\p{N}_-]+/gu, '-')
            .slice(0, 60) || 'drawing';
        req.file = {
          data: copy,
          mimetype: 'image/webp',
          size: copy.length,
          name: `${label}-${digest.slice(0, 16)}.webp`,
        };
        args.data = { ...args.data, digest };
      },
    ],
  },
  fields: [{ name: 'digest', type: 'text', unique: true, admin: { readOnly: true } }],
};
