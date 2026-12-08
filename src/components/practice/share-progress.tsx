'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui';
import { buildShareSummary, formatShareSummary, type ShareLabels } from '@/core/share';
import type { Marble } from '@/core/jar';
import type { IsoDate } from '@/core/date';

/**
 * 分享我的進展 — the summary, on the clipboard.
 *
 * Counts only: marbles by kind week by week, jars filled, weeks since the
 * start. No 願望, no 足跡, no dates. `formatShareSummary` is given numbers and
 * copy and nothing else, and share.test.ts holds it there.
 *
 * The text is shown before it is copied, because a person should be able to
 * read what they are about to post.
 */
export function ShareProgress({
  startDate,
  today,
  marbles,
}: {
  startDate: IsoDate;
  today: IsoDate;
  marbles: readonly Marble[];
}) {
  const t = useTranslations('shareProgress');
  const tKinds = useTranslations('record');
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');

  const text = useMemo(() => {
    // `t.raw` rather than `t`: these four are templates that formatShareSummary
    // fills in, so one function owns the whole shape of the shared text and
    // share.test.ts can read it. next-intl refuses to hand back a message with
    // a placeholder still in it, which is what `t` would be asked to do here.
    const template = (key: string) => String(t.raw(key));

    const labels: ShareLabels = {
      heading: t('heading'),
      weeksLine: template('weeksLine'),
      jarLine: template('jarLine'),
      weekLine: template('weekLine'),
      kindCount: template('kindCount'),
      kinds: {
        step: tKinds('kind.step.label'),
        rehearsal: tKinds('kind.rehearsal.label'),
        adjust: tKinds('kind.adjust.label'),
      },
      footer: t('cardFooter'),
    };
    return formatShareSummary(buildShareSummary(startDate, today, marbles), labels);
  }, [startDate, today, marbles, t, tKinds]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied('yes');
    } catch {
      // No clipboard permission, or an insecure context: the text is on screen
      // above, so there is still a way to take it.
      setCopied('failed');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink/80 text-sm">{t('why')}</p>

      <pre className="border-kraft/50 bg-paper-2 overflow-x-auto rounded-2xl border p-4 text-sm whitespace-pre-wrap">
        {text}
      </pre>

      <Button block onClick={() => void copy()}>
        {t('copy')}
      </Button>

      <p aria-live="polite" className="text-ink/70 text-sm">
        {copied === 'yes' ? t('copied') : copied === 'failed' ? t('copyFailed') : t('anonymous')}
      </p>
    </div>
  );
}
