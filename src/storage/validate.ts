import { isBoardColour, isBoardZone } from '@/core/board';
import { cardById } from '@/core/cards';
import { isIsoDate } from '@/core/date';
import { MANIFESTATION_STATUSES, type ManifestationStatus } from '@/core/manifestation';
import { MARBLE_KINDS, type Marble, type MarbleKind } from '@/core/marble';
import {
  SCHEMA_VERSION,
  emptyDocument,
  type ClearPathDocument,
  type Preferences,
  type StoredBoardItem,
  type StoredCardDraw,
  type StoredJar,
} from './schema';

/**
 * Structural checks on a document, used when reading storage and when
 * importing a backup. Business rules (board caps, one marble a kind a day)
 * belong to src/core and are *not* enforced here: a document written by an
 * older build must still open, even if it would not pass today's rules.
 * What is rejected is data the app could not render at all.
 */
export type ParseResult =
  | { ok: true; document: ClearPathDocument; problems: string[] }
  | { ok: false; problems: string[] };

type Row = Record<string, unknown>;

function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(row: Row, key: string, fallback = ''): string {
  const value = row[key];
  return typeof value === 'string' ? value : fallback;
}

function strOrNull(row: Row, key: string): string | null {
  const value = row[key];
  return typeof value === 'string' ? value : null;
}

function num(row: Row, key: string, fallback: number): number {
  const value = row[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter(isRow) : [];
}

function status(value: unknown): ManifestationStatus {
  return MANIFESTATION_STATUSES.includes(value as ManifestationStatus)
    ? (value as ManifestationStatus)
    : 'active';
}

function marbleKind(value: unknown): MarbleKind | null {
  return MARBLE_KINDS.includes(value as MarbleKind) ? (value as MarbleKind) : null;
}

/**
 * Reads a document, collecting a note for anything dropped. A row without an
 * id, or with a date the app cannot place, is dropped rather than shown as a
 * blank: the note tells the person it happened.
 */
export function parseDocument(value: unknown): ParseResult {
  if (!isRow(value)) return { ok: false, problems: ['not an object'] };

  const version = num(value, 'version', 0);
  if (version > SCHEMA_VERSION) {
    return { ok: false, problems: [`written by a newer version (${version})`] };
  }

  const problems: string[] = [];
  const document = emptyDocument();

  const ids = new Set<string>();
  for (const row of rows(value['manifestations'])) {
    const id = str(row, 'id');
    if (!id || ids.has(id)) {
      problems.push('a 顯化 without a usable id was left out');
      continue;
    }
    if (!isIsoDate(str(row, 'startDate'))) {
      problems.push(`a 顯化 with an unreadable start date was left out (${id})`);
      continue;
    }
    ids.add(id);
    document.manifestations.push({
      id,
      wish: str(row, 'wish'),
      why: str(row, 'why'),
      outcome: str(row, 'outcome'),
      obstacle: str(row, 'obstacle'),
      ifCue: str(row, 'ifCue'),
      thenAction: str(row, 'thenAction'),
      steps: strings(row['steps']),
      likelihood: num(row, 'likelihood', 3),
      status: status(row['status']),
      startDate: str(row, 'startDate'),
      createdAt: str(row, 'createdAt'),
      updatedAt: str(row, 'updatedAt', str(row, 'createdAt')),
    });
  }

  const belongs = (row: Row, what: string): string | null => {
    const manifestationId = str(row, 'manifestationId');
    if (ids.has(manifestationId)) return manifestationId;
    problems.push(`${what} belonging to no 顯化 was left out`);
    return null;
  };

  for (const row of rows(value['jars'])) {
    const manifestationId = belongs(row, 'a jar');
    const id = str(row, 'id');
    if (!manifestationId || !id) continue;
    const jar: StoredJar = {
      id,
      manifestationId,
      label: strOrNull(row, 'label'),
      sealedAt: strOrNull(row, 'sealedAt'),
      marbles: parseMarbles(row['marbles'], problems),
    };
    document.jars.push(jar);
  }

  for (const row of rows(value['board'])) {
    const manifestationId = belongs(row, 'a board tile');
    const id = str(row, 'id');
    const zone = str(row, 'zone');
    if (!manifestationId || !id) continue;
    if (!isBoardZone(zone)) {
      problems.push(`a board tile in an unknown zone was left out (${id})`);
      continue;
    }
    const colour = str(row, 'colour', 'kraft');
    const position = isRow(row['position']) ? row['position'] : {};
    const item: StoredBoardItem = {
      id,
      manifestationId,
      zone,
      text: str(row, 'text'),
      colour: isBoardColour(colour) ? colour : 'kraft',
      whenWhere: str(row, 'whenWhere'),
      position: { x: clamp01(num(position, 'x', 0.5)), y: clamp01(num(position, 'y', 0.5)) },
    };
    document.board.push(item);
  }

  for (const row of rows(value['draws'])) {
    const manifestationId = belongs(row, 'a card draw');
    const date = str(row, 'date');
    const cardId = str(row, 'cardId');
    if (!manifestationId) continue;
    if (!isIsoDate(date) || !cardId) {
      problems.push('a card draw with no readable day was left out');
      continue;
    }
    if (!cardById(cardId)) {
      // A card that has since left the deck: the day still happened.
      problems.push(`a card that is no longer in the deck was kept as a draw (${cardId})`);
    }
    const draw: StoredCardDraw = {
      manifestationId,
      date,
      cardId,
      redrawn: row['redrawn'] === true,
    };
    document.draws.push(draw);
  }

  document.preferences = parsePreferences(value['preferences']);
  document.savedAt = strOrNull(value, 'savedAt');
  document.version = SCHEMA_VERSION;

  return { ok: true, document, problems };
}

function parseMarbles(value: unknown, problems: string[]): Marble[] {
  const marbles: Marble[] = [];
  for (const row of rows(value)) {
    const id = str(row, 'id');
    const date = str(row, 'date');
    const kind = marbleKind(row['kind']);
    if (!id || !kind || !isIsoDate(date)) {
      problems.push('a marble the app could not place was left out');
      continue;
    }
    const stepIndex = row['stepIndex'];
    marbles.push({
      id,
      date,
      kind,
      note: str(row, 'note'),
      stepIndex: typeof stepIndex === 'number' && Number.isInteger(stepIndex) ? stepIndex : null,
      cardId: strOrNull(row, 'cardId'),
    });
  }
  return marbles;
}

function parsePreferences(value: unknown): Preferences {
  const row = isRow(value) ? value : {};
  return {
    homeScreenGuideSeenAt: strOrNull(row, 'homeScreenGuideSeenAt'),
    persistenceAskedAt: strOrNull(row, 'persistenceAskedAt'),
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
