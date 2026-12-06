'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Card, EmptyState, Highlight, TextArea, TextField } from '@/components/ui';
import { useToday } from '@/components/viewer-time-zone';
import { LOCAL_MANIFESTATION_IDS, LOCAL_USER_ID, nextLocalManifestationId } from '@/core/local-ids';
import {
  FIELD_MAX_LENGTH,
  WISH_MAX_LENGTH,
  emptyWoop,
  normaliseWoop,
  validateWoop,
  type Woop,
  type WoopField,
  type WoopProblem,
} from '@/core/woop';
import type { Locale } from '@/i18n/routing';
import { browserStorage, createLocalStore } from '@/storage/local';
import type { ClearPathStore } from '@/storage/types';

/**
 * Writing a 顯化 down: wish, outcome, obstacle, and the if-then plan.
 *
 * The four parts are one form rather than four screens on purpose — the
 * pairing is what makes it work, and a wish saved without its obstacle and
 * plan is the thing the product rules rule out. validateWoop reports every
 * problem at once, so nothing is held back one field at a time.
 */
export function WoopForm({ locale }: { locale: Locale }) {
  const t = useTranslations('write');
  const tRehearse = useTranslations('rehearse');
  const router = useRouter();
  const today = useToday();

  const [store, setStore] = useState<ClearPathStore | null>(null);
  const [taken, setTaken] = useState<string[] | null>(null);
  const [draft, setDraft] = useState<Woop>(emptyWoop);
  const [problems, setProblems] = useState<WoopProblem[]>([]);
  const [saving, setSaving] = useState(false);
  const summary = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const storage = browserStorage();
    const created = storage ? createLocalStore(storage) : null;
    setStore(created);
    if (!created) {
      setTaken([]);
      return;
    }
    let cancelled = false;
    void created.listManifestations(LOCAL_USER_ID).then((records) => {
      if (!cancelled) setTaken(records.map((record) => record.id));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const problemFor = (field: WoopField): string | undefined => {
    const found = problems.find((problem) => problem.field === field);
    if (!found) return undefined;
    return found.reason === 'empty'
      ? t('problems.empty')
      : t('problems.tooLong', { max: field === 'wish' ? WISH_MAX_LENGTH : FIELD_MAX_LENGTH });
  };

  const set = (field: 'wish' | 'outcome' | 'obstacle', value: string) =>
    setDraft((current) => ({ ...current, [field]: value }));
  const setPlan = (field: 'cue' | 'action', value: string) =>
    setDraft((current) => ({ ...current, plan: { ...current.plan, [field]: value } }));

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || !store || taken === null) return;

    const woop = normaliseWoop(draft);
    const found = validateWoop(woop);
    setProblems(found);
    if (found.length > 0) {
      // The summary takes focus, so a keyboard or screen-reader reader hears
      // what is left rather than being dropped back at the top of the form.
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }

    const id = nextLocalManifestationId(taken);
    if (!id) return;

    setSaving(true);
    await store.saveManifestation({
      id,
      userId: LOCAL_USER_ID,
      woop,
      startDate: today,
      createdAt: new Date().toISOString(),
    });
    router.push(`/${locale}/app/${id}/rehearse/`);
  };

  const home = `/${locale}/`;

  if (taken !== null && nextLocalManifestationId(taken) === null) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <EmptyState
          title={t('full.title')}
          body={t('full.body', { max: LOCAL_MANIFESTATION_IDS.length })}
          action={
            <Link href={home} className="text-terracotta-strong underline">
              {t('full.back')}
            </Link>
          }
        />
      </div>
    );
  }

  // The preview is headed "your if-then line", so a half nobody has written
  // yet reads as a blank. Putting the placeholder's words there would be the
  // app writing their plan for them.
  const ifThen = tRehearse('ifThen', {
    cue: draft.plan.cue.trim() || t('blank'),
    action: draft.plan.action.trim() || t('blank'),
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70 mt-1">{t('lead')}</p>
      </div>

      {problems.length > 0 ? (
        <div
          ref={summary}
          tabIndex={-1}
          role="alert"
          className="border-terracotta-strong rounded-2xl border p-4 outline-none"
        >
          <p className="font-bold">{t('problems.title')}</p>
        </div>
      ) : null}

      <TextField
        label={t('wish.label')}
        hint={t('wish.hint')}
        placeholder={t('wish.placeholder')}
        maxLength={WISH_MAX_LENGTH}
        value={draft.wish}
        error={problemFor('wish')}
        onChange={(event) => set('wish', event.target.value)}
      />

      <TextArea
        label={t('outcome.label')}
        hint={t('outcome.hint')}
        placeholder={t('outcome.placeholder')}
        maxLength={FIELD_MAX_LENGTH}
        value={draft.outcome}
        error={problemFor('outcome')}
        onChange={(event) => set('outcome', event.target.value)}
      />

      {/* The obstacle sits directly under the outcome, never apart from it. */}
      <TextArea
        label={t('obstacle.label')}
        hint={t('obstacle.hint')}
        placeholder={t('obstacle.placeholder')}
        maxLength={FIELD_MAX_LENGTH}
        value={draft.obstacle}
        error={problemFor('obstacle')}
        onChange={(event) => set('obstacle', event.target.value)}
      />

      <TextArea
        label={t('cue.label')}
        hint={t('cue.hint')}
        placeholder={t('cue.placeholder')}
        rows={2}
        maxLength={FIELD_MAX_LENGTH}
        value={draft.plan.cue}
        error={problemFor('cue')}
        onChange={(event) => setPlan('cue', event.target.value)}
      />

      <TextArea
        label={t('action.label')}
        hint={t('action.hint')}
        placeholder={t('action.placeholder')}
        rows={2}
        maxLength={FIELD_MAX_LENGTH}
        value={draft.plan.action}
        error={problemFor('action')}
        onChange={(event) => setPlan('action', event.target.value)}
      />

      {/* The sentence they will rehearse, built as they type. */}
      <Card title={t('preview')}>
        <p className="text-lg leading-relaxed">
          <Highlight>{ifThen}</Highlight>
        </p>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? t('saving') : t('save')}
        </Button>
        <Link
          href={home}
          className="text-terracotta-strong inline-flex min-h-11 items-center px-2 hover:underline"
        >
          {t('cancel')}
        </Link>
      </div>
    </form>
  );
}
