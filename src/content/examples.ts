import raw from '../../content/examples.zh-TW.json';
import type { Locale } from '@/i18n/routing';

/**
 * 小行動 examples, read from content/examples.<locale>.json — something to
 * pick from and reword when the 「就…」 half of an if-then line is blank.
 *
 * Every example carries its own when or where, because an action with no
 * moment attached is a wish again.
 */

export interface ExampleTheme {
  id: string;
  title: string;
  examples: readonly string[];
}

export interface ExampleLibrary {
  locale: string;
  themes: readonly ExampleTheme[];
}

function text(value: unknown, where: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`examples: ${where} must be a non-empty string`);
  }
  return value;
}

export function parseExamples(input: unknown): ExampleLibrary {
  if (!input || typeof input !== 'object') throw new Error('examples: not an object');
  const { locale, themes } = input as Record<string, unknown>;
  if (!Array.isArray(themes) || themes.length === 0) throw new Error('examples: themes is empty');

  const seen = new Set<string>();
  const parsed = themes.map((theme): ExampleTheme => {
    const record = theme as Record<string, unknown>;
    const id = text(record.id, 'a theme id');
    if (seen.has(id)) throw new Error(`examples: theme ${id} appears twice`);
    seen.add(id);

    if (!Array.isArray(record.examples) || record.examples.length === 0) {
      throw new Error(`examples: theme ${id} has no examples`);
    }

    return {
      id,
      title: text(record.title, `${id}.title`),
      examples: record.examples.map((example, index) => text(example, `${id}.examples[${index}]`)),
    };
  });

  return { locale: text(locale, 'locale'), themes: parsed };
}

export const examples: ExampleLibrary = parseExamples(raw);

const libraries: Partial<Record<Locale, ExampleLibrary>> = { 'zh-TW': examples };

/** The example library for a locale, or null where it is not written yet. */
export function examplesFor(locale: Locale): ExampleLibrary | null {
  return libraries[locale] ?? null;
}

export function examplesForTheme(id: string, from: ExampleLibrary = examples): readonly string[] {
  return from.themes.find((theme) => theme.id === id)?.examples ?? [];
}

export function allExamples(from: ExampleLibrary = examples): string[] {
  return from.themes.flatMap((theme) => [...theme.examples]);
}
