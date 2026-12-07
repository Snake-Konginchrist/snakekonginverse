import assert from 'node:assert/strict';
import test from 'node:test';
import { newVisitor, validVisitor, visitKey } from '../../src/lib/novel-view-identity';
import { purgeDue } from '../../src/lib/novel-views';
test('访客签名拒绝伪造，按上海日期和页面独立去重', () => {
  const token = newVisitor('test-secret');
  assert.ok(validVisitor(token, 'test-secret'));
  assert.equal(validVisitor(token, 'different-secret'), false);
  assert.equal(validVisitor(undefined, 'test-secret'), false);
  assert.equal(validVisitor('malformed', 'test-secret'), false);
  const morning = new Date('2026-11-05T00:00:00+08:00');
  const night = new Date('2026-11-05T23:59:59+08:00');
  const tomorrow = new Date('2026-11-06T00:00:00+08:00');
  assert.equal(visitKey(token, 'novel:1', morning), visitKey(token, 'novel:1', night));
  assert.notEqual(visitKey(token, 'novel:1', night), visitKey(token, 'novel:1', tomorrow));
  assert.notEqual(visitKey(token, 'chapter:1', morning), visitKey(token, 'novel:1', morning));
  assert.notEqual(
    visitKey(newVisitor('test-secret'), 'novel:1', morning),
    visitKey(token, 'novel:1', morning),
  );
});

test('过期去重记录每小时最多清理一次，不在每次阅读时执行', () => {
  const now = Date.now() + 10 * 3_600_000;
  assert.ok(purgeDue(now));
  assert.equal(purgeDue(now + 1), false);
  assert.equal(purgeDue(now + 3_599_999), false);
  assert.ok(purgeDue(now + 3_600_000));
});
