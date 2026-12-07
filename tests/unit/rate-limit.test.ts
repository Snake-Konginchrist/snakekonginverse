import assert from 'node:assert/strict';
import test from 'node:test';
import { clientKey, resetRateLimits, takeToken } from '../../src/lib/rate-limit';

test('固定窗口内超过上限拒绝，窗口结束后恢复，不同来源互不影响', () => {
  resetRateLimits();
  const start = 1_000_000;
  for (let i = 0; i < 3; i++) assert.ok(takeToken('a', 3, 1000, start + i));
  assert.equal(takeToken('a', 3, 1000, start + 10), false);
  assert.ok(takeToken('b', 3, 1000, start + 10));
  assert.ok(takeToken('a', 3, 1000, start + 1000));
  resetRateLimits();
});

test('来源只以 Nginx 写入的 X-Real-IP 摘要区分，不保留原始地址', () => {
  const key = clientKey(new Headers({ 'x-real-ip': '203.0.113.9' }));
  assert.equal(key, clientKey(new Headers({ 'x-real-ip': ' 203.0.113.9 ' })));
  assert.notEqual(key, clientKey(new Headers({ 'x-real-ip': '203.0.113.10' })));
  assert.ok(!key.includes('203'));
  assert.equal(clientKey(new Headers()), clientKey(new Headers({ 'x-forwarded-for': '1.1.1.1' })));
});
