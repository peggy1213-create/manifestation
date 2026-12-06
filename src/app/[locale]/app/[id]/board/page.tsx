import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BoardEditor } from '@/components/board/board-editor';
import { CURRENT_MANIFESTATION_ID } from '@/core/board';
import { isLocale } from '@/i18n/routing';

/**
 * 顯化板 — process first: the repeatable steps get the space.
 *
 * Only the sentinel id is prerendered, because a static export can write out
 * only the ids the build knows and ids are made in the browser (see
 * CURRENT_MANIFESTATION_ID). The board itself is a client component: what
 * somebody writes here never leaves their device on this deploy.
 */
export function generateStaticParams() {
  return [{ id: CURRENT_MANIFESTATION_ID }];
}

export const dynamicParams = false;

export default async function BoardPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('board');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      <BoardEditor locale={isLocale(locale) ? locale : 'zh-TW'} manifestationId={id} />
    </div>
  );
}
