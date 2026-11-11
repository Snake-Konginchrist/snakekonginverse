'use client';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import type { Panel } from '@/lib/visual-works';
import site from '@/config/site.json';
type Mode = 'single' | 'double' | 'strip';
type Props = {
  pages: Panel[];
  title: string;
  back: string;
  next?: string;
  direction: 'ltr' | 'rtl' | 'strip';
};
function subscribe(listener: () => void) {
  const mq = matchMedia('(min-width: 850px)');
  mq.addEventListener('change', listener);
  return () => mq.removeEventListener('change', listener);
}
function groups(pages: Panel[], paired: boolean) {
  const result: number[][] = [];
  for (let i = 0; i < pages.length; i++) {
    const pair = paired && i !== 0 && !pages[i].spread && pages[i + 1] && !pages[i + 1].spread;
    result.push(pair ? [i, i + 1] : [i]);
    if (pair) i++;
  }
  return result;
}
export function Reader({ pages, title, back, next, direction }: Props) {
  const t = useTranslations('drawings'),
    n = useTranslations('novels');
  const wide = useSyncExternalStore(
    subscribe,
    () => matchMedia('(min-width: 850px)').matches,
    () => false,
  );
  const [mode, setMode] = useState<Mode>(direction === 'strip' ? 'strip' : 'single');
  const [index, setIndex] = useState(0),
    [zoom, setZoom] = useState(false),
    [controls, setControls] = useState(true);
  const viewport = useRef<HTMLDivElement>(null),
    touch = useRef<{ x: number; y: number } | null>(null);
  const ignoreClick = useRef(false);
  const navigated = useRef(false);
  const rtl = direction === 'rtl',
    strip = mode === 'strip';
  const spreads = groups(pages, mode === 'double' && wide && !zoom);
  const group = spreads.findIndex((g) => g.includes(index)),
    visible = strip ? pages.map((_, i) => i) : spreads[group] || [];
  function jump(i: number) {
    if (i < 0 || i >= pages.length) return;
    navigated.current = true;
    setIndex(i);
    if (strip)
      document
        .getElementById(pages[i].slug)
        ?.scrollIntoView({ block: 'start', behavior: 'instant' });
    else viewport.current?.scrollTo(0, 0);
  }
  const previous = strip ? index - 1 : spreads[group - 1]?.[0],
    following = strip ? index + 1 : spreads[group + 1]?.[0];
  function turn(forward: boolean) {
    const i = forward ? following : previous;
    if (i !== undefined) jump(i);
  }
  useEffect(() => {
    function onHash() {
      const i = pages.findIndex((p) => '#' + p.slug === location.hash);
      if (i !== -1) {
        setIndex(i);
        document.getElementById(pages[i].slug)?.scrollIntoView({ behavior: 'instant' });
      }
    }
    onHash();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [pages]);
  useEffect(() => {
    if (!navigated.current) return;
    const timer = window.setTimeout(() => {
      const hash = '#' + pages[index].slug;
      if (location.hash !== hash) history.replaceState(history.state, '', hash);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [index, pages]);
  // Changing reading mode keeps the same page even when its vertical offset changes.
  const pendingScroll = useRef<number | null>(null);
  useLayoutEffect(() => {
    const i = pendingScroll.current;
    if (i !== null && strip)
      document.getElementById(pages[i].slug)?.scrollIntoView({ behavior: 'instant' });
    pendingScroll.current = null;
  }, [strip, zoom, pages]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target instanceof HTMLSelectElement)
        return;
      if (e.key === 'Escape') {
        setControls(true);
        setZoom(false);
        return;
      }
      if (strip || zoom || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const i = (e.key === 'ArrowRight') !== rtl ? following : previous;
      if (i !== undefined) {
        navigated.current = true;
        setIndex(i);
        viewport.current?.scrollTo(0, 0);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [previous, following, rtl, strip, zoom]);
  function trackScroll() {
    const box = viewport.current;
    if (!box || !strip) return;
    navigated.current = true;
    const target = document
      .elementFromPoint(
        box.clientWidth / 2,
        box.getBoundingClientRect().top + Math.min(box.clientHeight * 0.35, 180),
      )
      ?.closest<HTMLElement>('[data-page]');
    if (target) setIndex(Number(target.dataset.page));
    if (
      box.scrollHeight > box.clientHeight &&
      box.scrollTop + box.clientHeight >= box.scrollHeight - 2
    )
      setIndex(pages.length - 1);
  }
  return (
    <article
      className="ink-reader"
      data-mode={strip ? 'strip' : 'paged'}
      data-zoom={zoom}
      data-controls={controls}
    >
      <header className="ink-tools">
        <Link href={back} aria-label={n('contents')}>
          <ArrowLeft />
        </Link>
        <h1>{title}</h1>
        <select
          aria-label={t('mode')}
          value={mode === 'double' && !wide ? 'single' : mode}
          onChange={(e) => {
            pendingScroll.current = index;
            setMode(e.target.value as Mode);
            setZoom(false);
          }}
        >
          <option value="single">{t('single')}</option>
          {wide && <option value="double">{t('double')}</option>}
          <option value="strip">{t('strip')}</option>
        </select>
        <button
          aria-label={t('zoom')}
          aria-pressed={zoom}
          onClick={() => {
            pendingScroll.current = index;
            setZoom(!zoom);
          }}
        >
          {zoom ? <ZoomOut /> : <ZoomIn />}
        </button>
      </header>
      <div
        ref={viewport}
        className="ink-viewport"
        onScroll={trackScroll}
        onContextMenu={(e) => e.preventDefault()}
        onTouchStart={(e) => {
          ignoreClick.current = false;
          touch.current =
            e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start || strip || zoom || (window.visualViewport?.scale || 1) > 1) return;
          const dx = e.changedTouches[0].clientX - start.x,
            dy = e.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) {
            ignoreClick.current = true;
            turn(rtl ? dx > 0 : dx < 0);
          }
        }}
        onClick={(e) => {
          if (ignoreClick.current) {
            ignoreClick.current = false;
            return;
          }
          if ((window.visualViewport?.scale || 1) > 1) return;
          const rect = e.currentTarget.getBoundingClientRect(),
            ratio = (e.clientX - rect.left) / rect.width;
          if (!strip && !zoom && (ratio < 0.23 || ratio > 0.77))
            turn(rtl ? ratio < 0.23 : ratio > 0.77);
          else setControls(!controls);
        }}
      >
        <div className="ink-sheets" dir={!strip && rtl ? 'rtl' : 'ltr'}>
          {visible.map((i) => (
            <figure id={pages[i].slug} key={pages[i].slug} data-page={i}>
              <Image
                unoptimized
                src={pages[i].src}
                alt={pages[i].alt}
                width={pages[i].width}
                height={pages[i].height}
                loading={!strip || i === 0 ? 'eager' : 'lazy'}
                draggable={false}
              />
            </figure>
          ))}
        </div>
      </div>
      <footer className="ink-tools" dir={rtl && !strip ? 'rtl' : 'ltr'}>
        <button
          disabled={index === 0 || (!strip && group === 0)}
          aria-label={n('previous')}
          onClick={() => turn(false)}
        >
          {rtl && !strip ? <ChevronRight /> : <ChevronLeft />}
        </button>
        <select
          dir="ltr"
          aria-label={t('page')}
          value={index}
          onChange={(e) => jump(Number(e.target.value))}
        >
          {pages.map((p, i) => (
            <option key={p.slug} value={i}>
              {i + 1} / {pages.length}
            </option>
          ))}
        </select>
        {(strip ? index === pages.length - 1 : group === spreads.length - 1) ? (
          <Link href={next || back}>
            {next ? t('nextEpisode') : n('contents')} {rtl && !strip ? '←' : '→'}
          </Link>
        ) : (
          <button aria-label={n('next')} onClick={() => turn(true)}>
            {rtl && !strip ? <ChevronLeft /> : <ChevronRight />}
          </button>
        )}
        <small dir="ltr">© {site.author}</small>
      </footer>
      {!controls && (
        <button className="ink-reveal" onClick={() => setControls(true)} aria-label={t('mode')}>
          •••
        </button>
      )}
    </article>
  );
}
