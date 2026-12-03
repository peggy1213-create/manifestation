import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  Button,
  Card,
  Chip,
  ChipTag,
  EmptyState,
  GraphPaper,
  Highlight,
  Slider,
  TextArea,
  TextField,
  Tile,
} from '@/components/ui';
import { isLocale } from '@/i18n/routing';
import { SheetDemo } from './sheet-demo';
import { ThemeToggle } from './theme-toggle';

/**
 * The Warm notebook spec, rendered by the real components. Nothing links here;
 * it exists so a change to a token or a component can be seen at 375px and
 * 1280px, in light and dark, in one pass.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

const swatches = [
  { key: 'ink', className: 'bg-ink', note: null },
  { key: 'paper', className: 'bg-paper border-kraft/60 border', note: null },
  { key: 'paper2', className: 'bg-paper-2 border-kraft/60 border', note: null },
  { key: 'terracotta', className: 'bg-terracotta', note: 'terracotta' },
  { key: 'terracottaStrong', className: 'bg-terracotta-strong', note: 'terracottaStrong' },
  { key: 'honey', className: 'bg-honey', note: 'honey' },
  { key: 'kraft', className: 'bg-kraft', note: null },
] as const;

export default async function Styleguide({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isLocale(locale)) setRequestLocale(locale);
  const t = await getTranslations('styleguide');
  const d = await getTranslations('styleguide.demo');

  const vividWords = [d('vividFaint'), d('vividSome'), d('vividClear')];

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <h1 className="text-terracotta text-3xl font-bold">{t('title')}</h1>
        <p className="text-ink/70">{t('lead')}</p>
        <ThemeToggle />
      </header>

      <Section title={t('sections.colour')}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {swatches.map((swatch) => (
            <li key={swatch.key} className="flex flex-col gap-1">
              <span className={`block h-14 rounded-xl ${swatch.className}`} />
              <span className="text-sm font-bold">{t(`swatch.${swatch.key}`)}</span>
              {swatch.note ? (
                <span className="text-ink/70 text-sm">{t(`notes.${swatch.note}`)}</span>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">
          <span className="bg-terracotta-strong text-on-accent rounded-xl px-4 py-2 text-sm font-bold">
            terracotta-strong · text-on-accent
          </span>
          <span className="bg-honey text-on-honey rounded-xl px-4 py-2 text-sm font-bold">
            honey · ink-on-honey
          </span>
        </div>
      </Section>

      <Section title={t('sections.type')} note={t('notes.type')}>
        <h2 className="text-terracotta text-3xl font-bold">{d('heading1')}</h2>
        <h3 className="mt-3 text-xl font-bold">{d('heading2')}</h3>
        <p className="mt-2">{d('body')}</p>
        <p className="font-numeric text-ink/70 mt-2 tabular-nums">{d('numbers')}</p>
      </Section>

      <Section title={t('sections.buttons')}>
        <div className="flex flex-wrap items-center gap-3">
          <Button>{d('buttonPrimary')}</Button>
          <Button variant="secondary">{d('buttonSecondary')}</Button>
          <Button variant="ghost">{d('buttonGhost')}</Button>
          <Button disabled>{d('buttonDisabled')}</Button>
        </div>
        <Button block className="mt-3">
          {d('buttonPrimary')}
        </Button>
      </Section>

      <Section title={t('sections.fields')}>
        <div className="flex flex-col gap-5">
          <TextField
            label={d('wishLabel')}
            hint={d('wishHint')}
            placeholder={d('wishPlaceholder')}
            maxLength={120}
          />
          <TextArea
            label={d('noteLabel')}
            hint={d('noteHint')}
            placeholder={d('notePlaceholder')}
            maxLength={500}
          />
          <TextArea label={d('noteLabel')} error={d('noteError')} rows={2} />
          <Slider label={d('vividLabel')} min={1} max={10} scaleWords={vividWords} />
        </div>
      </Section>

      <Section title={t('sections.chips')} note={d('chipsLabel')}>
        <div className="flex flex-wrap gap-2">
          <Chip selected>{d('cue1')}</Chip>
          <Chip>{d('cue2')}</Chip>
          <Chip>{d('cue3')}</Chip>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <ChipTag>{d('cue1')}</ChipTag>
          <ChipTag>{d('cue3')}</ChipTag>
        </div>
      </Section>

      <Section title={t('sections.cards')}>
        <div className="flex flex-col gap-4">
          <Card title={d('cardTitle')} caption={d('cardCaption')} margin>
            <p className="text-sm">{d('cardBody')}</p>
          </Card>
          <Card>
            <p className="text-sm">{d('cardBody')}</p>
          </Card>
        </div>
      </Section>

      <Section title={t('sections.tiles')}>
        <GraphPaper className="border-kraft/40 rounded-2xl border p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Tile index={1} label={d('tile1')} caption={d('tile1Caption')} />
            <Tile index={2} label={d('tile2')} caption={d('tile2Caption')} />
            <Tile index={3} label={d('tile3')} caption={d('tile3Caption')} />
          </div>
          <Tile
            tone="outcome"
            label={d('tileOutcome')}
            caption={d('tileOutcomeCaption')}
            className="mt-3"
          />
        </GraphPaper>
      </Section>

      <Section title={t('sections.highlight')}>
        <p className="text-xl font-bold">
          {d.rich('highlight', { mark: (chunks) => <Highlight>{chunks}</Highlight> })}
        </p>
      </Section>

      <Section title={t('sections.empty')}>
        <EmptyState
          title={d('heading2')}
          body={d('body')}
          action={<Button variant="secondary">{d('buttonGhost')}</Button>}
        />
      </Section>

      <Section title={t('sections.grid')} note={t('notes.grid')}>
        <GraphPaper className="border-kraft/40 h-32 rounded-2xl border">
          <div className="notebook-margin ms-6 h-full" />
        </GraphPaper>
      </Section>

      <Section title={t('sections.sheet')}>
        <SheetDemo />
      </Section>
    </div>
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-kraft/40 border-t pt-6">
      <h2 className="text-sm font-bold tracking-wide uppercase">{title}</h2>
      {note ? <p className="text-ink/70 mt-1 mb-4 text-sm">{note}</p> : <div className="mb-4" />}
      {children}
    </section>
  );
}
