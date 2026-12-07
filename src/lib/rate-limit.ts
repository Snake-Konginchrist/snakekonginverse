import { createHash } from 'node:crypto';

/**
 * 进程内固定窗口限流：单实例部署足以挡住脚本刷量，重启后计数归零。
 * 存在 globalThis 上，避免不同路由打包出的模块各自计数。
 */
type Window = { count: number; resets: number };
type Store = { windows: Map<string, Window>; sweep: number };
const maxKeys = 20_000;
const key = Symbol.for('snakekonginverse.rateLimit');
function store(): Store {
  const shared = globalThis as typeof globalThis & { [key]?: Store };
  shared[key] ??= { windows: new Map(), sweep: 0 };
  return shared[key];
}

/** 在窗口内未超过 limit 时计数并返回 true。 */
export function takeToken(id: string, limit: number, windowMs: number, now = Date.now()) {
  const state = store();
  if (state.windows.size >= maxKeys || now >= state.sweep) {
    for (const [name, window] of state.windows)
      if (window.resets <= now) state.windows.delete(name);
    state.sweep = now + 60_000;
  }
  const window = state.windows.get(id);
  if (!window || window.resets <= now) {
    // 仍然超量时淘汰最早的来源，内存保持有界。
    if (state.windows.size >= maxKeys) state.windows.delete(state.windows.keys().next().value!);
    state.windows.delete(id);
    state.windows.set(id, { count: 1, resets: now + windowMs });
    return true;
  }
  if (window.count >= limit) return false;
  window.count++;
  return true;
}

export function resetRateLimits() {
  store().windows.clear();
  store().sweep = 0;
}

/**
 * 生产环境只监听回环地址，由 Nginx 覆盖 X-Real-IP；只在内存中保存摘要，不记录原始 IP。
 * 本机开发没有该头时所有请求共用一个来源。
 */
export function clientKey(headers: Headers) {
  const address = headers.get('x-real-ip')?.trim() || 'local';
  return createHash('sha256').update(address).digest('base64url').slice(0, 22);
}
