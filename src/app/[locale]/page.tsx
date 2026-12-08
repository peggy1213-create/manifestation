import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Card, Highlight, Tile, buttonClasses } from '@/components/ui';
import { CYCLE_LENGTH_DAYS } from '@/core/cycle';
import { JAR_CAPACITY, type MarbleKind } from '@/core/jar';
import { FootprintPath } from '@/components/practice/footprint-path';
import { Jar } from '@/components/practice/jar';
import { PracticeCard } from '@/components/practice/practice-card';
import { ResumeCard } from '@/components/practice/resume-card';
import { isLocale } from '@/i18n/routing';

/** The three findings the method rests on, in the order the method uses them. */
const research = ['fantasy', 'ifThen', 'process'] as const;

/** A sample jar: a few of each kind, so the legend means something. */
const sampleJar: MarbleKind[] = [
  'step',
  'rehearsal',
  'step',
  'adjust',
  'step',
  'step',
  'rehearsal',
  'step',
];

/**
 * The home page: what this is, the four steps, why it is not magic, and what
 * the practice looks like once it is running.
 *
 * Server-rendered down to the citations, so the one claim the product makes —
 * that the method comes out of research someone can go and read — is in the
 * HTML rather than behind JavaScript.
 */
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('home');
  const tToday = await getTranslations('today');

  const sample = {
    wish: t('sample.wish'),
    outcome: t('sample.outcome'),
    obstacle: t('sample.obstacle'),
    plan: { cue: t('sample.cue'), action: t('sample.action') },
  };
  const tWoop = await getTranslations('woop');

  return (
    <div className="flex flex-col gap-10">
      <ResumeCard locale={locale} />

      <section className="flex flex-col gap-4">
        <h1 className="text-terracotta text-3xl leading-tight font-bold">{t('title')}</h1>
        <p className="text-lg">{t('lead')}</p>
        <Link href={`/${locale}/new/`} className={buttonClasses('primary', 'self-start')}>
          {t('cta')}
        </Link>
        <p className="text-ink/70 text-sm">{t('ctaNote')}</p>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl font-bold">{t('stepsTitle')}</h2>
          <p className="text-ink/70 mt-1 text-sm">{t('stepsLead')}</p>
        </div>
        <ol className="flex flex-col gap-3">
          {(['wish', 'outcome', 'obstacle', 'plan'] as const).map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span
                aria-hidden
                className="bg-terracotta-strong text-on-accent font-numeric mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="font-bold">{t(`steps.${step}.label`)}</h3>
                <p className="text-ink/80 text-sm">{t(`steps.${step}.body`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl font-bold">{t('whyTitle')}</h2>
          <p className="text-ink/70 mt-1 text-sm">{t('whyLead')}</p>
        </div>
        {research.map((note) => (
          <Card key={note} title={t(`research.${note}.title`)} margin>
            <p className="text-sm leading-relaxed">{t(`research.${note}.body`)}</p>
            {/* The citation is the point of the section, so it is plain text
                that can be read without following anything, with the DOI as a
                link for anyone who wants the paper itself. */}
            <p className="text-ink/70 mt-3 text-sm">
              {t(`research.${note}.cite`)}{' '}
              {/* Ink rather than the accent: this link sits on paper-2, where
                  terracotta-strong text reaches only 4.14:1. The underline is
                  what marks it as a link. */}
              <a
                href={t(`research.${note}.href`)}
                target="_blank"
                rel="noreferrer noopener"
                className="text-ink font-bold underline"
              >
                {t('citeLink')}
              </a>
            </p>
          </Card>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl font-bold">{t('previewTitle')}</h2>
          <p className="text-ink/70 mt-1 text-sm">
            {t('previewLead', { capacity: JAR_CAPACITY, days: CYCLE_LENGTH_DAYS })}
          </p>
        </div>

        <div className="flex items-center gap-5">
          <Jar
            kinds={sampleJar}
            label={t('previewJarLabel', { marbles: sampleJar.length })}
            className="h-36 w-auto shrink-0"
          />
          <p className="font-numeric font-bold tabular-nums">
            {tToday('jarCount', { marbles: sampleJar.length, capacity: JAR_CAPACITY })}
          </p>
        </div>

        <FootprintPath
          cycle={sampleCycle()}
          label={tToday('pathLabel', { footprints: 9, total: CYCLE_LENGTH_DAYS })}
        />

        <h3 className="font-bold">{t('previewCardTitle')}</h3>
        <PracticeCard
          woop={sample}
          planLabel={tToday('planLabel')}
          obstacleLabel={tToday('obstacleLabel')}
          ifThen={tWoop('ifThen', { cue: sample.plan.cue, action: sample.plan.action })}
        />
        <Tile tone="outcome" label={sample.outcome} caption={t('steps.outcome.label')} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold">{t('privacyTitle')}</h2>
        <p className="text-sm">
          {t.rich('privacyBody', { mark: (chunks) => <Highlight>{chunks}</Highlight> })}
        </p>
        <Link
          href={`/${locale}/privacy/`}
          className="text-terracotta-strong inline-flex min-h-11 items-center text-sm underline"
        >
          {t('privacyLink')}
        </Link>
      </section>

      <section className="flex flex-col gap-3">
        <Link href={`/${locale}/new/`} className={buttonClasses('primary', 'self-start')}>
          {t('cta')}
        </Link>
      </section>
    </div>
  );
}

/**
 * A sample path for the preview: nine days in, with a few quiet ones, because
 * a sample where every day is recorded is a sample that lies about the
 * practice.
 */
function sampleCycle() {
  const recorded = new Set([1, 2, 4, 5, 6, 8, 9, 10, 12]);
  return Array.from({ length: CYCLE_LENGTH_DAYS }, (_, index) => {
    const day = index + 1;
    return {
      day,
      date: `sample-${day}`,
      status: recorded.has(day)
        ? ('recorded' as const)
        : day === 13
          ? ('today' as const)
          : day < 13
            ? ('missed' as const)
            : ('upcoming' as const),
    };
  });
}
