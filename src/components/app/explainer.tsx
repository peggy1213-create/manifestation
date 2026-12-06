'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui';
import { browserStorage } from '@/storage/local';
import { explainerRead, markExplainerRead } from '@/storage/visit';
import { appPaths } from './paths';

/**
 * The first thing anyone sees here, once: where their writing lives, and that
 * keeping it is on them. It is read before the list, not after, because the
 * answer changes what someone is willing to type.
 */
export function Explainer() {
  const t = useTranslations('explainer');
  const locale = useLocale();
  // Nothing is shown until storage has been read: the prerendered HTML has no
  // storage in it, and an explainer that flashes up for a returning reader is
  // worse than one shown a moment late.
  const [show, setShow] = useState<boolean | null>(null);

  useEffect(() => {
    setShow(!explainerRead(browserStorage()));
  }, []);

  if (show !== true) return null;

  return (
    <aside
      aria-labelledby="explainer-title"
      className="bg-paper-2 border-kraft/50 notebook-margin rounded-2xl border p-5 ps-6"
    >
      <h2 id="explainer-title" className="text-lg leading-snug font-bold">
        {t('title')}
      </h2>
      <p className="mt-2 text-sm leading-relaxed">{t('body')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          onClick={() => {
            markExplainerRead(browserStorage());
            setShow(false);
          }}
        >
          {t('ok')}
        </Button>
        <Link href={appPaths.backup(locale)} className="text-terracotta-strong underline">
          {t('backup')}
        </Link>
      </div>
    </aside>
  );
}
