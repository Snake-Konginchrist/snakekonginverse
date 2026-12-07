import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cachedDrawingVisibility,
  clearDrawingVisibility,
  drawingVisibilityTtl,
  rememberDrawingVisibility,
} from '../../src/cms/drawing-visibility';

test('画稿可见性短时缓存，过期或作品变更后重新核验', () => {
  clearDrawingVisibility();
  const now = 5_000_000;
  assert.equal(cachedDrawingVisibility('a.webp', now), undefined);
  rememberDrawingVisibility('a.webp', 7, now);
  rememberDrawingVisibility('draft.webp', false, now);
  assert.equal(cachedDrawingVisibility('a.webp', now + 1), 7);
  assert.equal(cachedDrawingVisibility('draft.webp', now + 1), false);
  assert.equal(cachedDrawingVisibility('a.webp', now + drawingVisibilityTtl), undefined);
  rememberDrawingVisibility('a.webp', 7, now);
  clearDrawingVisibility();
  assert.equal(cachedDrawingVisibility('a.webp', now + 1), undefined);
});
