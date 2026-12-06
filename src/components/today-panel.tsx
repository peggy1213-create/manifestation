'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui';
import { LOCAL_USER_ID } from '@/core/local-ids';
import type { Locale } from '@/i18n/routing';
import { browserStorage, createLocalStore } from '@/storage/local';
import type { Manifestation } from '@/storage/types';

/**
 * What is on this device, and the way into the three-minute rehearsal.
 *
 * The 顯化 live in this browser, so the prerendered page cannot know whether
 * there are any: it shows the empty state the server rendered until storage has
 * been read. `empty` comes down from the page so its copy stays on the server.
 */
export function TodayPanel({ locale, empty }: { locale: Locale; empty: ReactNode }) {
  const t = useTranslations('today');
  const [records, setRecords] = useState<Manifestation[] | null>(null);

  useEffect(() => {
    const storage = browserStorage();
    if (!storage) {
      setRecords([]);
      return;
    }
    let cancelled = false;
    void createLocalStore(storage)
      .listManifestations(LOCAL_USER_ID)
      .then((found) => {
        if (!cancelled) setRecords(found);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!records || records.length === 0) return <>{empty}</>;

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {records.map((record) => (
          <li key={record.id}>
            <Card title={record.woop.wish} margin>
              <Link
                href={`/${locale}/app/${record.id}/rehearse/`}
                className="text-terracotta-strong inline-flex min-h-11 items-center underline"
              >
                {t('rehearse')}
              </Link>
            </Card>
          </li>
        ))}
      </ul>
      <Link
        href={`/${locale}/app/new/`}
        className="text-terracotta-strong inline-flex min-h-11 items-center self-start underline"
      >
        {t('another')}
      </Link>
    </div>
  );
}
