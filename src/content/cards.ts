import raw from '../../content/cards.zh-TW.json';
import type { DrawableCard } from '@/core/draw';
import type { Locale } from '@/i18n/routing';

/**
 * 今天抽一張 — the practice deck, read from content/cards.<locale>.json.
 *
 * The deck is content, not code: adding a card, rewording one or marking a
 * source checked is an edit to that file and nothing else. `parseDeck` is what
 * keeps that safe — it is run over the shipped file by deck.test.ts, so a
 * malformed edit fails the test run rather than rendering a blank card.
 */

/** Where a card wants to take someone. `null` when the card only needs doing. */
export type CardAction =
  | 'edit-if-then'
  | 'open-board'
  | 'start-rehearsal'
  | 'write-today'
  | 'open-jars';

const ACTIONS: readonly CardAction[] = [
  'edit-if-then',
  'open-board',
  'start-rehearsal',
  'write-today',
  'open-jars',
];

/**
 * The route each action leads to, once that part of the app exists.
 *
 * Every entry is null today: the if-then editor, the board's contents and the
 * rehearsal are not built, and a card must not offer an action that has
 * nowhere to go. Filling one in here is all it takes for the card to grow its
 * button — the content file already carries the target.
 */
export const DESTINATIONS: Readonly<Record<CardAction, string | null>> = {
  'edit-if-then': null,
  'open-board': null,
  'start-rehearsal': null,
  'write-today': null,
  'open-jars': null,
};

export interface PracticeCard extends DrawableCard {
  id: string;
  group: string;
  /** 卡名 — what the card asks for, in a few words. */
  title: string;
  /** 做什麼 — one to three minutes of it. */
  do: string;
  /** 為什麼 — one line, naming the study it rests on. */
  why: string;
  source: string;
  link: string;
  /** False until a person has checked the source against the paper. */
  verified: boolean;
  action: CardAction | null;
}

export interface CardGroup {
  id: string;
  title: string;
}

export interface Deck {
  locale: string;
  groups: readonly CardGroup[];
  cards: readonly PracticeCard[];
}

function text(value: unknown, where: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`cards: ${where} must be a non-empty string`);
  }
  return value;
}

function action(value: unknown, where: string): CardAction | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string' || !ACTIONS.includes(value as CardAction)) {
    throw new Error(`cards: ${where} is not an action we know: ${String(value)}`);
  }
  return value as CardAction;
}

/** Validates one deck's worth of JSON, naming the card that is wrong. */
export function parseDeck(input: unknown): Deck {
  if (!input || typeof input !== 'object') throw new Error('cards: not an object');
  const { locale, groups, cards } = input as Record<string, unknown>;

  if (!Array.isArray(groups) || groups.length === 0) throw new Error('cards: groups is empty');
  if (!Array.isArray(cards) || cards.length === 0) throw new Error('cards: cards is empty');

  const parsedGroups = groups.map((group, index): CardGroup => {
    const record = group as Record<string, unknown>;
    return {
      id: text(record.id, `groups[${index}].id`),
      title: text(record.title, `groups[${index}].title`),
    };
  });
  const groupIds = new Set(parsedGroups.map((group) => group.id));

  const seen = new Set<string>();
  const parsedCards = cards.map((card): PracticeCard => {
    const record = card as Record<string, unknown>;
    const id = text(record.id, 'a card id');
    if (seen.has(id)) throw new Error(`cards: ${id} appears twice`);
    seen.add(id);

    const group = text(record.group, `${id}.group`);
    if (!groupIds.has(group)) throw new Error(`cards: ${id} is in unknown group ${group}`);
    if (typeof record.verified !== 'boolean') {
      throw new Error(`cards: ${id}.verified must be true or false`);
    }

    return {
      id,
      group,
      title: text(record.title, `${id}.title`),
      do: text(record.do, `${id}.do`),
      why: text(record.why, `${id}.why`),
      source: text(record.source, `${id}.source`),
      link: text(record.link, `${id}.link`),
      verified: record.verified,
      action: action(record.action, `${id}.action`),
    };
  });

  return {
    locale: text(locale, 'locale'),
    groups: parsedGroups,
    cards: parsedCards,
  };
}

/**
 * The shipped deck. zh-TW only for now: the English deck is a second content
 * file, not a translation of this one, and it is not written yet.
 */
export const deck: Deck = parseDeck(raw);

/** The decks we have, by locale. An absent locale has no deck yet. */
const decks: Partial<Record<Locale, Deck>> = { 'zh-TW': deck };

/**
 * The deck for a locale, or null where it is not written.
 *
 * Neither locale is a translation of the other (CLAUDE.md, "Language"), so an
 * English reader gets an English deck or no deck — never the zh-TW copy.
 */
export function deckFor(locale: Locale): Deck | null {
  return decks[locale] ?? null;
}

export function cardById(id: string, from: Deck = deck): PracticeCard | null {
  return from.cards.find((card) => card.id === id) ?? null;
}

export function groupTitle(card: PracticeCard, from: Deck = deck): string {
  return from.groups.find((group) => group.id === card.group)?.title ?? card.group;
}

/** The route for a card, or null while that part of the app is not built. */
export function destinationFor(card: PracticeCard): string | null {
  return card.action ? DESTINATIONS[card.action] : null;
}
