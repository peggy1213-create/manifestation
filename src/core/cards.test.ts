import { describe, expect, it } from 'vitest';
import {
  AVOID_RECENT_DAYS,
  BASE_WEIGHT,
  DECK,
  NEED_WEIGHT,
  QUIET_DAYS,
  REDRAWS_PER_DAY,
  canRedraw,
  cardById,
  cardOfToday,
  drawToday,
  eligibleCards,
  hasDrawnToday,
  kindWeights,
  recentCardIds,
  redrawToday,
  type CardDraw,
  type DrawNeed,
} from './cards';
import { addDays } from './date';
import { createRandom } from './rng';

const TODAY = '2026-12-20';

const settled: DrawNeed = { hasIfThen: true, daysSinceStepMarble: 0 };
const noPlan: DrawNeed = { hasIfThen: false, daysSinceStepMarble: 0 };
const quiet: DrawNeed = { hasIfThen: true, daysSinceStepMarble: QUIET_DAYS };

function draw(cardId: string, date: string, redrawn = false): CardDraw {
  return { date, cardId, redrawn };
}

describe('DECK', () => {
  it('has unique ids and covers every kind the weights name', () => {
    expect(new Set(DECK.map((card) => card.id)).size).toBe(DECK.length);
    const kinds = new Set(DECK.map((card) => card.kind));
    for (const kind of Object.keys(kindWeights(settled))) {
      expect(kinds).toContain(kind);
    }
  });

  it('is bigger than the recency window, so a draw is always possible', () => {
    expect(DECK.length).toBeGreaterThan(AVOID_RECENT_DAYS + 1);
  });

  it('finds a card by id', () => {
    expect(cardById('rest-counts')?.kind).toBe('letItGo');
    expect(cardById('no-such-card')).toBeNull();
  });
});

describe('kindWeights', () => {
  it('leans on 計畫 cards while there is no if-then line', () => {
    expect(kindWeights(noPlan).plan).toBe(NEED_WEIGHT);
    expect(kindWeights(settled).plan).toBe(BASE_WEIGHT);
  });

  it('leans on 放過今天 and 兩分鐘版本 after three quiet days', () => {
    expect(kindWeights(quiet).letItGo).toBe(NEED_WEIGHT);
    expect(kindWeights(quiet).twoMinute).toBe(NEED_WEIGHT);
    expect(kindWeights({ ...quiet, daysSinceStepMarble: QUIET_DAYS - 1 }).letItGo).toBe(
      BASE_WEIGHT,
    );
  });

  it('weights everything the same once nothing is missing', () => {
    expect(new Set(Object.values(kindWeights(settled)))).toEqual(new Set([BASE_WEIGHT]));
  });

  it('does not lean on quiet-day cards before the path starts', () => {
    expect(kindWeights({ hasIfThen: true, daysSinceStepMarble: null }).letItGo).toBe(BASE_WEIGHT);
  });
});

describe('weighted draws', () => {
  /** Draws a fresh day many times over, so the weights show up as a share. */
  function share(need: DrawNeed, kind: string): number {
    let hits = 0;
    const runs = 600;
    const random = createRandom('weights');
    for (let i = 0; i < runs; i += 1) {
      const result = drawToday({ today: TODAY, history: [], need, random });
      if (result.status === 'drawn' && cardById(result.draw.cardId)?.kind === kind) hits += 1;
    }
    return hits / runs;
  }

  it('draws 計畫 cards far more often when there is no if-then line', () => {
    expect(share(noPlan, 'plan')).toBeGreaterThan(share(settled, 'plan') * 2);
  });

  it('draws 放過今天 and 兩分鐘版本 more often after quiet days', () => {
    expect(share(quiet, 'letItGo')).toBeGreaterThan(share(settled, 'letItGo') * 1.5);
    expect(share(quiet, 'twoMinute')).toBeGreaterThan(share(settled, 'twoMinute') * 1.5);
    // Together they take most of the deck's weight on a quiet day.
    expect(share(quiet, 'letItGo') + share(quiet, 'twoMinute')).toBeGreaterThan(0.6);
  });

  it('still reaches every kind when nothing is missing', () => {
    const seen = new Set<string>();
    const random = createRandom('spread');
    for (let i = 0; i < 400; i += 1) {
      const result = drawToday({ today: TODAY, history: [], need: settled, random });
      if (result.status === 'drawn') seen.add(cardById(result.draw.cardId)?.kind ?? '');
    }
    expect(seen.size).toBe(Object.keys(kindWeights(settled)).length);
  });
});

describe('recentCardIds and eligibleCards', () => {
  it('holds back a card drawn within the last five days, today included', () => {
    const history = [
      draw('rest-counts', addDays(TODAY, -1)),
      draw('set-a-timer', addDays(TODAY, -AVOID_RECENT_DAYS)),
      draw('name-the-cue', addDays(TODAY, -(AVOID_RECENT_DAYS + 1))),
    ];
    expect(recentCardIds(history, TODAY).sort()).toEqual(['rest-counts', 'set-a-timer']);
    const ids = eligibleCards(history, TODAY).map((card) => card.id);
    expect(ids).not.toContain('rest-counts');
    expect(ids).not.toContain('set-a-timer');
    expect(ids).toContain('name-the-cue');
  });

  it('ignores draws in the future', () => {
    expect(recentCardIds([draw('rest-counts', addDays(TODAY, 1))], TODAY)).toEqual([]);
  });

  it('lets the recency rule give way rather than leave the day with no card', () => {
    const history = DECK.map((card, index) => draw(card.id, addDays(TODAY, -(index % 3) - 1)));
    expect(eligibleCards(history, TODAY)).toHaveLength(DECK.length);
  });

  it('never returns a card the caller ruled out while others remain', () => {
    expect(eligibleCards([], TODAY, ['rest-counts']).map((c) => c.id)).not.toContain('rest-counts');
  });
});

describe('drawToday', () => {
  it('draws one card and then hands back the same one', () => {
    const first = drawToday({ today: TODAY, history: [], need: settled });
    expect(first.status).toBe('drawn');
    if (first.status !== 'drawn') return;

    const again = drawToday({ today: TODAY, history: [first.draw], need: settled });
    expect(again).toEqual({ status: 'alreadyDrawn', draw: first.draw });
    expect(hasDrawnToday([first.draw], TODAY)).toBe(true);
  });

  it('is deterministic without a seed, so a reload cannot reroll the day', () => {
    const a = drawToday({ today: TODAY, history: [], need: settled });
    const b = drawToday({ today: TODAY, history: [], need: settled });
    expect(a).toEqual(b);
  });

  it('gives a different day a different draw to make', () => {
    const today = drawToday({ today: TODAY, history: [], need: settled });
    const tomorrow = drawToday({ today: addDays(TODAY, 1), history: [], need: settled });
    expect(today.status).toBe('drawn');
    expect(tomorrow.status).toBe('drawn');
    if (today.status !== 'drawn' || tomorrow.status !== 'drawn') return;
    expect(tomorrow.draw.date).toBe(addDays(TODAY, 1));
  });

  it('marks the first card of the day as not redrawn', () => {
    const result = drawToday({ today: TODAY, history: [], need: settled });
    if (result.status !== 'drawn') throw new Error('expected a draw');
    expect(result.draw).toEqual({ date: TODAY, cardId: result.draw.cardId, redrawn: false });
  });
});

describe('redrawToday', () => {
  const first = draw('rest-counts', TODAY);

  it('swaps the card once, never for the same one', () => {
    const result = redrawToday({ today: TODAY, history: [first], need: settled });
    expect(result.status).toBe('drawn');
    if (result.status !== 'drawn') return;
    expect(result.draw.redrawn).toBe(true);
    expect(result.draw.cardId).not.toBe(first.cardId);
    expect(result.draw.date).toBe(TODAY);
  });

  it('allows exactly one redraw a day', () => {
    expect(REDRAWS_PER_DAY).toBe(1);
    const result = redrawToday({ today: TODAY, history: [first], need: settled });
    if (result.status !== 'drawn') throw new Error('expected a redraw');
    const history = [first, result.draw];

    expect(canRedraw([first], TODAY)).toBe(true);
    expect(canRedraw(history, TODAY)).toBe(false);
    expect(redrawToday({ today: TODAY, history, need: settled })).toEqual({
      status: 'noRedrawsLeft',
      draw: result.draw,
    });
  });

  it('has nothing to swap before the card of the day is drawn', () => {
    expect(redrawToday({ today: TODAY, history: [], need: settled })).toEqual({
      status: 'nothingToRedraw',
    });
    expect(canRedraw([], TODAY)).toBe(false);
  });

  it('lets yesterday keep its redraw', () => {
    const yesterday = [
      draw('rest-counts', addDays(TODAY, -1)),
      draw('set-a-timer', addDays(TODAY, -1), true),
    ];
    expect(canRedraw(yesterday, TODAY)).toBe(false);
    expect(drawToday({ today: TODAY, history: yesterday, need: settled }).status).toBe('drawn');
  });
});

describe('cardOfToday', () => {
  it('prefers the redrawn card', () => {
    const history = [draw('rest-counts', TODAY), draw('set-a-timer', TODAY, true)];
    expect(cardOfToday(history, TODAY)?.cardId).toBe('set-a-timer');
  });

  it('ignores other days', () => {
    expect(cardOfToday([draw('rest-counts', addDays(TODAY, -1))], TODAY)).toBeNull();
  });
});
