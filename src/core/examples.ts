import zhTW from '../../content/examples.zh-TW.json';
import en from '../../content/examples.en.json';
import type { Locale } from '@/i18n/routing';

/**
 * 看看別人的第一步 — an example 小行動 library, grouped by theme.
 *
 * Each locale is written in its own language rather than translated (CLAUDE.md,
 * "Language"), but the ids line up across the two files so a tapped example is
 * the same example whichever language someone is reading in.
 */
export interface ExampleAction {
  id: string;
  /** The step itself, short enough to be a tile as it stands. */
  text: string;
  /** 什麼時候、在哪裡 — the cue this step hangs on. */
  when: string;
}

export interface ExampleTheme {
  id: string;
  name: string;
  actions: ExampleAction[];
}

const libraries: Record<Locale, ExampleTheme[]> = {
  'zh-TW': zhTW.themes,
  en: en.themes,
};

export function exampleThemes(locale: Locale): ExampleTheme[] {
  return libraries[locale];
}
