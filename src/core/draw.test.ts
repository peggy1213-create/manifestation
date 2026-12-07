import { describe, expect, it } from 'vitest';
import {
  AVOID_RECENT_DAYS,
  canRedraw,
  currentCardId,
  drawForDay,
  marbleCount,
  markDone,
  recentlyShown,
  redrawForDay,
  type DayDraw,
  type DrawableCard,
} from './draw';
import cards from '../../content/cards.zh-TW.json';

/** The deck we ship, so these rules are tested against the real 18 cards. */
const deck: DrawableCard[] = cards.cards.map((card) => ({ id: card.id, group: card.group }));

function draw(date: string, shown: string[], doneCardId: string | null = null): DayDraw {
  return { date, shown, doneCardId };
}

describe('the deck', () => {
  it('is 18 cards in 6 groups', () => {
    expect(deck).toHaveLength(18);
    expect(new Set(deck.map((card) => card.group)).size).toBe(6);
  });

  it('has no repeated id', () => {
    expect(new Set(deck.map((card) => card.id)).size).toBe(deck.length);
  });
});

describe('one draw a day', () => {
  it('draws a card from the deck', () => {
    const today = drawForDay(deck, '2026-03-02', null);
    expect(today?.shown).toHaveLength(1);
    expect(deck.map((card) => card.id)).toContain(currentCardId(today));
  });

  it('gives the same card when the sheet is opened again', () => {
    const first = drawForDay(deck, '2026-03-02', null);
    const second = drawForDay(deck, '2026-03-02', first);
    expect(second).toBe(first);
  });

  it('does not spend the redraw by reopening', () => {
    const first = drawForDay(deck, '2026-03-02', null)!;
    const reopened = drawForDay(deck, '2026-03-02', first)!;
    expect(canRedraw(reopened)).toBe(true);
  });

  it('draws afresh on a new day', () => {
    const yesterday = draw('2026-03-01', ['if-then-write-one']);
    const today = drawForDay(deck, '2026-03-02', yesterday);
    expect(today?.date).toBe('2026-03-02');
    expect(today?.shown).toHaveLength(1);
  });

  it('is the same card for the same person and day, and differs across days', () => {
    const seed = 'user-a:2026-03-02';
    expect(currentCardId(drawForDay(deck, '2026-03-02', null, [], seed))).toBe(
      currentCardId(drawForDay(deck, '2026-03-02', null, [], seed)),
    );

    const week = ['2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06'].map(
      (date) => currentCardId(drawForDay(deck, date, null, [], `user-a:${date}`)),
    );
    expect(new Set(week).size).toBeGreaterThan(1);
  });

  it('draws nothing from an empty deck rather than throwing', () => {
    expect(drawForDay([], '2026-03-02', null)).toBeNull();
  });
});

describe('one redraw', () => {
  it('shows a different card', () => {
    const today = drawForDay(deck, '2026-03-02', null)!;
    const again = redrawForDay(deck, today);
    expect(again.shown).toHaveLength(2);
    expect(currentCardId(again)).not.toBe(currentCardId(today));
  });

  it('is spent after one, and the second tap changes nothing', () => {
    const today = drawForDay(deck, '2026-03-02', null)!;
    const again = redrawForDay(deck, today);
    expect(canRedraw(again)).toBe(false);
    expect(redrawForDay(deck, again)).toBe(again);
  });

  it('is gone once the card is done', () => {
    const today = drawForDay(deck, '2026-03-02', null)!;
    const done = markDone(today, currentCardId(today)!);
    expect(canRedraw(done)).toBe(false);
    expect(redrawForDay(deck, done)).toBe(done);
  });

  it('keeps the card when the deck has nothing else to show', () => {
    const one: DrawableCard[] = [{ id: 'only', group: 'a' }];
    const today = drawForDay(one, '2026-03-02', null)!;
    expect(redrawForDay(one, today)).toBe(today);
  });

  it('is not offered before the day is drawn', () => {
    expect(canRedraw(null)).toBe(false);
    expect(canRedraw(draw('2026-03-02', []))).toBe(false);
  });
});

describe('what the last fortnight showed', () => {
  it('passes over a card drawn yesterday', () => {
    const yesterday = drawForDay(deck, '2026-03-01', null)!;
    const today = drawForDay(deck, '2026-03-02', null, [yesterday]);
    expect(currentCardId(today)).not.toBe(currentCardId(yesterday));
  });

  it('changes group from the card before it', () => {
    const yesterday = drawForDay(deck, '2026-03-01', null)!;
    const groupOf = (id: string | null) => deck.find((card) => card.id === id)?.group;
    const today = drawForDay(deck, '2026-03-02', null, [yesterday]);
    expect(groupOf(currentCardId(today))).not.toBe(groupOf(currentCardId(yesterday)));
  });

  it('reads most recent first and ignores days from the future', () => {
    const history = [
      draw('2026-03-01', ['a']),
      draw('2026-02-28', ['b', 'c']),
      draw('2026-03-09', ['d']),
    ];
    expect(recentlyShown(history, '2026-03-02')).toEqual(['a', 'c', 'b']);
  });

  it('still draws when every card is recent', () => {
    const history = deck
      .slice(0, AVOID_RECENT_DAYS)
      .map((card, index) => draw(`2026-02-${String(index + 1).padStart(2, '0')}`, [card.id]));
    const today = drawForDay(deck, '2026-03-02', null, history);
    expect(currentCardId(today)).not.toBeNull();
  });

  it('runs a fortnight without repeating a card', () => {
    const history: DayDraw[] = [];
    for (let day = 1; day <= 14; day += 1) {
      const date = `2026-03-${String(day).padStart(2, '0')}`;
      history.push(drawForDay(deck, date, null, history, `user-a:${date}`)!);
    }
    const shown = history.flatMap((day) => day.shown);
    expect(new Set(shown).size).toBe(shown.length);
  });
});

describe('我做完了', () => {
  it('drops one marble', () => {
    const today = drawForDay(deck, '2026-03-02', null)!;
    const done = markDone(today, currentCardId(today)!);
    expect(done.doneCardId).toBe(currentCardId(today));
    expect(marbleCount([done])).toBe(1);
  });

  it('marks the card on screen, not an earlier one', () => {
    const today = drawForDay(deck, '2026-03-02', null)!;
    const again = redrawForDay(deck, today);
    const passedOver = today.shown[0]!;
    expect(markDone(again, passedOver)).toBe(again);
    expect(markDone(again, currentCardId(again)!).doneCardId).toBe(currentCardId(again));
  });

  it('yields one marble a day however often it is tapped', () => {
    const today = drawForDay(deck, '2026-03-02', null)!;
    const once = markDone(today, currentCardId(today)!);
    expect(markDone(once, currentCardId(once)!)).toBe(once);
    expect(marbleCount([once])).toBe(1);
  });
});

describe('skipping', () => {
  it('records nothing: a drawn day with no done card is no marble', () => {
    const skipped = drawForDay(deck, '2026-03-02', null)!;
    expect(skipped.doneCardId).toBeNull();
    expect(marbleCount([skipped])).toBe(0);
  });

  it('counts only the days a card was done, and a gap costs nothing', () => {
    const history = [
      draw('2026-03-01', ['a'], 'a'),
      draw('2026-03-02', ['b']),
      draw('2026-03-05', ['c'], 'c'),
    ];
    expect(marbleCount(history)).toBe(2);
  });
});
