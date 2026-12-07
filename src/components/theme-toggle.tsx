'use client';

import { useTranslations } from 'next-intl';
import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { THEME_STORAGE_KEY } from '@/lib/theme';

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
// 主题已由 <head> 内联脚本在首帧前写入 <html data-theme>，这里只读取，不再在挂载后切换。
const isDark = () => document.documentElement.dataset.theme === 'dark';

export function ThemeToggle() {
  const t = useTranslations('theme');
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggleTheme() {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {}
    listeners.forEach((listener) => listener());
  }

  return (
    <button
      className="theme-toggle grid [place-items:center] w-[34px] h-[34px] p-[0] [border:1px_solid_var(--line)] rounded-[50%] [background:transparent] text-[color:var(--muted)] [transition:color_0.2s,_border-color_0.2s,_background_0.2s] [&:hover]:text-[color:var(--accent)] [&:hover]:border-[var(--accent)] [&:hover]:bg-[var(--accent-soft)] min-[761px]:max-[1200px]:[margin-left:auto]"
      type="button"
      onClick={toggleTheme}
      aria-label={t(dark ? 'toLight' : 'toDark')}
      title={t(dark ? 'light' : 'dark')}
    >
      {/* 图标由 CSS 按 data-theme 切换，水合前后都显示正确图标。 */}
      <Moon className="dark:hidden" size={16} aria-hidden="true" />
      <Sun className="hidden dark:block" size={16} aria-hidden="true" />
    </button>
  );
}
