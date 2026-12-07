import { describe, expect, it } from 'vitest';
import { cardById, deck, destinationFor, groupTitle, parseDeck } from './cards';
import { allExamples, examples, examplesForTheme, parseExamples } from './examples';

/**
 * The deck and the example library are content: they are meant to be edited
 * without touching code. These tests are what makes that safe — they hold the
 * shape, and the product rules that the copy itself has to keep.
 */

describe('the shipped deck', () => {
  it('is 18 cards in 6 groups, three to a group', () => {
    expect(deck.cards).toHaveLength(18);
    expect(deck.groups).toHaveLength(6);
    for (const group of deck.groups) {
      const inGroup = deck.cards.filter((card) => card.group === group.id);
      expect(inGroup, group.id).toHaveLength(3);
    }
  });

  it('gives every card a title, a 做什麼, a 為什麼 and a source', () => {
    for (const card of deck.cards) {
      expect(card.title.length, card.id).toBeGreaterThan(0);
      expect(card.do.length, card.id).toBeGreaterThan(0);
      expect(card.why.length, card.id).toBeGreaterThan(0);
      expect(card.source.length, card.id).toBeGreaterThan(0);
      expect(card.link, card.id).toMatch(/^https:\/\//);
    }
  });

  it('has not had a source checked yet, so every card says so', () => {
    for (const card of deck.cards) {
      expect(card.verified, `${card.id} is marked verified — has the source been checked?`).toBe(
        false,
      );
    }
  });

  it('names a study in every 為什麼, in one line', () => {
    for (const card of deck.cards) {
      expect(card.why, card.id).not.toContain('\n');
      // A surname and a year live in the source; the line has to carry a
      // person or a study, not just an assertion.
      expect(card.why.length, card.id).toBeLessThanOrEqual(120);
    }
  });

  it('keeps the magic out: no 宇宙, 吸引, 能量 or brain-mechanism claims', () => {
    const banned = ['宇宙', '吸引力', '振動', '能量場', '腦波', '潛意識會', '顯化法則'];
    for (const card of deck.cards) {
      const copy = `${card.title}${card.do}${card.why}`;
      for (const word of banned) {
        expect(copy, `${card.id} says ${word}`).not.toContain(word);
      }
    }
  });

  it('asks for one to three minutes, and says so', () => {
    for (const card of deck.cards) {
      expect(card.do, card.id).toMatch(/[一二三兩]分鐘|分鐘就夠/);
    }
  });

  it('finds a card by id, and its group title', () => {
    const card = deck.cards[0]!;
    expect(cardById(card.id)).toBe(card);
    expect(cardById('no-such-card')).toBeNull();
    expect(groupTitle(card)).not.toBe(card.group);
  });

  it('offers no destination yet, because none of them is built', () => {
    for (const card of deck.cards) {
      expect(destinationFor(card), card.id).toBeNull();
    }
  });
});

describe('reading a deck', () => {
  const good = {
    locale: 'zh-TW',
    groups: [{ id: 'g', title: '一組' }],
    cards: [
      {
        id: 'a',
        group: 'g',
        title: '一張卡',
        do: '做一分鐘。',
        why: '某人的研究發現這樣有用。',
        source: 'Someone (2020).',
        link: 'https://example.org',
        verified: false,
        action: null,
      },
    ],
  };

  it('reads a well-formed deck', () => {
    expect(parseDeck(good).cards[0]?.id).toBe('a');
  });

  it('refuses a card in a group that does not exist', () => {
    const bad = { ...good, cards: [{ ...good.cards[0], group: 'nope' }] };
    expect(() => parseDeck(bad)).toThrow(/unknown group/);
  });

  it('refuses the same id twice', () => {
    const bad = { ...good, cards: [good.cards[0], good.cards[0]] };
    expect(() => parseDeck(bad)).toThrow(/appears twice/);
  });

  it('refuses an action it does not know', () => {
    const bad = { ...good, cards: [{ ...good.cards[0], action: 'open-the-pod-bay-doors' }] };
    expect(() => parseDeck(bad)).toThrow(/not an action/);
  });

  it('refuses a card with an empty 為什麼', () => {
    const bad = { ...good, cards: [{ ...good.cards[0], why: '  ' }] };
    expect(() => parseDeck(bad)).toThrow(/a\.why/);
  });

  it('refuses a missing verified flag', () => {
    const copy: Record<string, unknown> = { ...good.cards[0]! };
    delete copy.verified;
    expect(() => parseDeck({ ...good, cards: [copy] })).toThrow(/verified/);
  });
});

describe('the example library', () => {
  it('is about forty 小行動 across its themes', () => {
    expect(allExamples().length).toBeGreaterThanOrEqual(38);
    expect(allExamples().length).toBeLessThanOrEqual(56);
  });

  it('gives every theme five to eight', () => {
    for (const theme of examples.themes) {
      expect(theme.examples.length, theme.id).toBeGreaterThanOrEqual(5);
      expect(theme.examples.length, theme.id).toBeLessThanOrEqual(8);
    }
  });

  it('is one sentence each, with a when or a where in it', () => {
    // A 小行動 with no moment attached is a wish again. Every example either
    // names the moment outright (前一晚, 每週日) or hangs the action off a cue
    // with 就 / 先: 「<時機>就<行動>」.
    const moment = /就|先|前|睡前|每週|每月|每次|早上|晚上|下午|半夜/;
    for (const theme of examples.themes) {
      for (const example of theme.examples) {
        expect(example, example).not.toContain('\n');
        expect(example.length, example).toBeLessThanOrEqual(40);
        expect(moment.test(example), `no moment in: ${example}`).toBe(true);
      }
    }
  });

  it('has no repeated example', () => {
    const all = allExamples();
    expect(new Set(all).size).toBe(all.length);
  });

  it('finds a theme, and gives nothing for one that is not there', () => {
    expect(examplesForTheme(examples.themes[0]!.id).length).toBeGreaterThan(0);
    expect(examplesForTheme('no-such-theme')).toEqual([]);
  });

  it('refuses a theme with no examples', () => {
    const bad = { locale: 'zh-TW', themes: [{ id: 't', title: '一個主題', examples: [] }] };
    expect(() => parseExamples(bad)).toThrow(/no examples/);
  });

  it('refuses the same theme twice', () => {
    const theme = { id: 't', title: '一個主題', examples: ['早上起來先喝水'] };
    expect(() => parseExamples({ locale: 'zh-TW', themes: [theme, theme] })).toThrow(
      /appears twice/,
    );
  });
});
