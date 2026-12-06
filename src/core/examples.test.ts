import { describe, expect, it } from 'vitest';
import { addTile, emptyBoard, TILE_TEXT_MAX_LENGTH, TILE_WHEN_MAX_LENGTH } from './board';
import { exampleThemes } from './examples';
import { locales } from '@/i18n/routing';

/** The themes CLAUDE.md's brief names. Each locale writes its own names. */
const themeIds = ['exercise', 'learning', 'making', 'sleep', 'work-change'];

describe('example 小行動 library', () => {
  it.each(locales)('%s has every theme, named in its own language', (locale) => {
    const themes = exampleThemes(locale);
    expect(themes.map((theme) => theme.id)).toEqual(themeIds);
    for (const theme of themes) {
      expect(theme.name.trim()).not.toBe('');
      expect(theme.actions.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('lines the ids up across locales, so a tapped example is the same one', () => {
    const ids = locales.map((locale) =>
      exampleThemes(locale).flatMap((theme) => theme.actions.map((action) => action.id)),
    );
    for (const list of ids) expect(list).toEqual(ids[0]);
  });

  it.each(locales)('%s examples fit on a tile as they stand', (locale) => {
    for (const theme of exampleThemes(locale)) {
      for (const action of theme.actions) {
        expect(action.text.length).toBeLessThanOrEqual(TILE_TEXT_MAX_LENGTH);
        expect(action.when.length).toBeLessThanOrEqual(TILE_WHEN_MAX_LENGTH);
        // The real check: every example can be added to a board unedited.
        expect(() =>
          addTile(emptyBoard('user-a', 'm1'), action.id, {
            zone: 'process',
            text: action.text,
            when: action.when,
          }),
        ).not.toThrow();
      }
    }
  });

  it('says no dates and counts nothing down', () => {
    for (const locale of locales) {
      for (const theme of exampleThemes(locale)) {
        for (const action of theme.actions) {
          expect(`${action.text} ${action.when}`).not.toMatch(/\d{4}-\d{2}-\d{2}|天內|剩下|倒數/);
        }
      }
    }
  });
});
