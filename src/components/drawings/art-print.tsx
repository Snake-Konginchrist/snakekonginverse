'use client';
import Image from 'next/image';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Panel } from '@/lib/visual-works';
export function ArtPrint({ panel }: { panel: Panel }) {
  const [large, setLarge] = useState(false),
    t = useTranslations('drawings');
  return (
    <figure
      id={panel.slug}
      className="art-print"
      data-large={large}
      onContextMenu={(e) => e.preventDefault()}
    >
      <button
        aria-label={t('zoom') + ' · ' + panel.alt}
        aria-pressed={large}
        onClick={() => setLarge(!large)}
      >
        <Image
          unoptimized
          src={panel.src}
          width={panel.width}
          height={panel.height}
          alt={panel.alt}
          draggable={false}
        />
      </button>
    </figure>
  );
}
