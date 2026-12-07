import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload';

/**
 * 公开画稿文件的可见性缓存：一话几十页时，避免每张图都重复查询引用它的作品。
 * 存在 globalThis 上，使后台 REST、Server Function 与文件路由在同一进程内共享并同时失效；
 * 作品、分话、画廊或画稿变更后立即清空，TTL 只作为多实例部署时的兜底。
 */
type Entry = { asset: number | false; expires: number };
type Store = { entries: Map<string, Entry> };

export const drawingVisibilityTtl = 60_000;
const maxEntries = 5_000;
const key = Symbol.for('snakekonginverse.drawingVisibility');
function store(): Store {
  const shared = globalThis as typeof globalThis & { [key]?: Store };
  shared[key] ??= { entries: new Map() };
  return shared[key];
}

export function cachedDrawingVisibility(filename: string, now = Date.now()) {
  const entry = store().entries.get(filename);
  if (!entry) return undefined;
  if (entry.expires <= now) {
    store().entries.delete(filename);
    return undefined;
  }
  return entry.asset;
}

export function rememberDrawingVisibility(
  filename: string,
  asset: number | false,
  now = Date.now(),
) {
  const { entries } = store();
  if (entries.size >= maxEntries) entries.clear();
  entries.set(filename, { asset, expires: now + drawingVisibilityTtl });
}

export function clearDrawingVisibility() {
  store().entries.clear();
}

/** 供作品集合注册：发布、下架、改页序或删除后，下一次图片请求重新核验。 */
const afterChange: CollectionAfterChangeHook = ({ doc }) => {
  clearDrawingVisibility();
  return doc;
};
const afterDelete: CollectionAfterDeleteHook = ({ doc }) => {
  clearDrawingVisibility();
  return doc;
};
export const drawingVisibilityHooks = { afterChange: [afterChange], afterDelete: [afterDelete] };
