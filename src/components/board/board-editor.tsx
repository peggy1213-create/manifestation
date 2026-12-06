'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Button, Chip, EmptyState, GraphPaper, Highlight } from '@/components/ui';
import {
  addTile,
  canAddTile,
  CURRENT_MANIFESTATION_ID,
  defaultTileColour,
  emptyBoard,
  latestMarbles,
  moveTile,
  removeTile,
  setOutOfMyHands,
  suggestProcessTiles,
  tilesIn,
  updateTile,
  WHY_MAX_TILES,
  type Board,
  type BoardTile,
  type Marble,
  type Zone,
} from '@/core/board';
import type { ExampleAction } from '@/core/examples';
import { browserTimeZone, todayIn } from '@/core/today';
import { emptyWoop, type Woop } from '@/core/woop';
import type { Locale } from '@/i18n/routing';
import { browserStorage, createLocalStore } from '@/storage/local';
import { LOCAL_USER_ID } from '@/storage/local-user';
import { createMemoryStore } from '@/storage/memory';
import type { Manifestation } from '@/storage/types';
import { BlockingZone } from './blocking-zone';
import { ExamplesSheet } from './examples-sheet';
import { BoardTileCard } from './process-tile';
import { TileSheet, type TileSheetValue } from './tile-sheet';

/** How many of the latest footprints the 足跡 zone shows. */
const MARBLES_SHOWN = 8;

/**
 * The 顯化板 for one 顯化.
 *
 * Everything written here stays in this browser (CLAUDE.md, "MVP shape"):
 * there is no server on this deploy to send it to. The whole board is one
 * client component because it is one editing surface — a zone cannot validate
 * against the board's guardrails without seeing the rest of the board.
 */
export function BoardEditor({
  locale,
  manifestationId,
}: {
  locale: Locale;
  /** The route's id, or the sentinel for "the one I am working on". */
  manifestationId: string;
}) {
  const t = useTranslations('board');
  const store = useMemo(() => {
    const storage = browserStorage();
    // No localStorage (a private window, or the prerender) still gets a
    // working board for this visit; it just has nowhere to keep it.
    return storage ? createLocalStore(storage) : createMemoryStore();
  }, []);

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [examplesOpen, setExamplesOpen] = useState(false);

  useEffect(() => {
    let live = true;

    void (async () => {
      const records = await store.listManifestations(LOCAL_USER_ID);
      const record =
        (manifestationId === CURRENT_MANIFESTATION_ID
          ? records[0]
          : records.find((candidate) => candidate.id === manifestationId)) ?? null;
      const id = record?.id ?? newId();
      const [board, checkins] = await Promise.all([
        store.getBoard(LOCAL_USER_ID, id),
        record ? store.listCheckins(LOCAL_USER_ID, id) : Promise.resolve([]),
      ]);

      if (!live) return;
      setLoaded({
        record,
        boardId: id,
        board: board ?? emptyBoard(LOCAL_USER_ID, id),
        marbles: latestMarbles(checkins, MARBLES_SHOWN),
      });
    })();

    return () => {
      live = false;
    };
  }, [store, manifestationId]);

  /**
   * Writes the board, and the 顯化 it belongs to, in one go. The 顯化 may not
   * exist yet: someone can land on a blank board before they have written a
   * 願望, and the first tile they put down is what brings the record into being.
   */
  const commit = useCallback(
    (change: { board?: Board; woop?: Woop }) => {
      setLoaded((current) => {
        if (!current) return current;
        const record: Manifestation = current.record ?? {
          id: current.boardId,
          userId: LOCAL_USER_ID,
          woop: emptyWoop,
          // The viewer's own calendar day, read here rather than at build time:
          // the page is prerendered once for the whole world.
          startDate: todayIn(browserTimeZone()),
          createdAt: new Date().toISOString(),
        };
        const nextRecord: Manifestation = change.woop ? { ...record, woop: change.woop } : record;
        const nextBoard = change.board ?? current.board;
        void store.saveManifestation(nextRecord);
        void store.saveBoard(nextBoard);
        return { ...current, record: nextRecord, board: nextBoard };
      });
    },
    [store],
  );

  if (!loaded) {
    return <p className="text-ink/70">{t('loading')}</p>;
  }

  const { board, record, marbles } = loaded;
  const woop = record?.woop ?? emptyWoop;
  const process = tilesIn(board, 'process');
  const why = tilesIn(board, 'why');
  const suggestions = suggestProcessTiles(board, woop);

  const openSheet = (zone: Zone, tile?: { id: string; value: TileSheetValue }) =>
    setSheet({
      zone,
      editingId: tile?.id,
      initial: tile?.value ?? { text: '', when: '', colour: defaultTileColour },
    });

  const saveFromSheet = (value: TileSheetValue) => {
    if (!sheet) return;
    commit({
      board: sheet.editingId
        ? updateTile(board, sheet.editingId, value)
        : addTile(board, newId(), { zone: sheet.zone, ...value }),
    });
    setSheet(null);
  };

  const addExample = (action: ExampleAction) => {
    commit({
      board: addTile(board, newId(), {
        zone: 'process',
        text: action.text,
        when: action.when,
        colour: defaultTileColour,
      }),
    });
    setExamplesOpen(false);
  };

  /** One zone's tiles as a list, each with its own edit, move and remove. */
  const tileList = (zone: Zone, tiles: readonly BoardTile[]) => (
    <ul className="grid gap-3 sm:grid-cols-2">
      {tiles.map((tile, index) => (
        <li key={tile.id} className="flex">
          <BoardTileCard
            tile={tile}
            index={zone === 'process' ? index + 1 : undefined}
            canMoveUp={index > 0}
            canMoveDown={index < tiles.length - 1}
            onEdit={() =>
              openSheet(zone, {
                id: tile.id,
                value: { text: tile.text, when: tile.when, colour: tile.colour },
              })
            }
            onMove={(direction) => commit({ board: moveTile(board, tile.id, direction) })}
            onRemove={() => commit({ board: removeTile(board, tile.id) })}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-10">
      {/* 過程 — the largest zone, and the one that gets the graph paper. */}
      <Zone
        title={t('zones.process')}
        lead={t.rich('zones.processLead', { mark: (chunks) => <Highlight>{chunks}</Highlight> })}
      >
        <GraphPaper className="border-kraft/40 rounded-2xl border p-3">
          {process.length === 0 ? (
            <p className="text-ink/70 px-2 py-6 text-center text-sm">{t('zones.processEmpty')}</p>
          ) : (
            tileList('process', process)
          )}
        </GraphPaper>

        <div className="mt-4 flex flex-col gap-3">
          <Button onClick={() => openSheet('process')}>{t('tile.addProcess')}</Button>

          {suggestions.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-ink/70 text-sm">{t('suggest.fromWoop')}</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <Chip
                    key={suggestion.key}
                    onClick={() =>
                      commit({
                        board: addTile(board, newId(), {
                          zone: 'process',
                          text: suggestion.text,
                          when: suggestion.when,
                        }),
                      })
                    }
                  >
                    ＋ {suggestion.text}
                  </Chip>
                ))}
              </div>
            </div>
          ) : null}

          <Button variant="ghost" onClick={() => setExamplesOpen(true)}>
            {t('suggest.examples')}
          </Button>
        </div>
      </Zone>

      {/* 為什麼 — at most three, and the cap is shown before it is hit. */}
      <Zone title={t('zones.why')} lead={t('zones.whyLead')}>
        {why.length === 0 ? (
          <p className="text-ink/70 text-sm">{t('zones.whyEmpty')}</p>
        ) : (
          tileList('why', why)
        )}
        <div className="mt-4">
          {canAddTile(board, 'why') ? (
            <Button variant="secondary" onClick={() => openSheet('why')}>
              {t('tile.addWhy')}
            </Button>
          ) : (
            <p className="text-ink/70 text-sm">{t('zones.whyFull', { max: WHY_MAX_TILES })}</p>
          )}
        </div>
      </Zone>

      {/* 擋住我的 — obstacle, if-then, and what is not mine to carry. */}
      <Zone title={t('zones.blocking')} lead={t('zones.blockingLead')}>
        <BlockingZone
          woop={woop}
          outOfMyHands={board.outOfMyHands}
          onWoopChange={(next) => commit({ woop: next })}
          onOutOfMyHandsChange={(line) => commit({ board: setOutOfMyHands(board, line) })}
        />
      </Zone>

      {/* 足跡 — always here, empty or not, and never counting anything down. */}
      <Zone title={t('zones.footprints')} lead={t('zones.footprintsLead')}>
        {marbles.length === 0 ? (
          <EmptyState title={t('footprints.emptyTitle')} body={t('footprints.emptyBody')} />
        ) : (
          <ul className="flex flex-col gap-2">
            {marbles.map((marble) => (
              <MarbleRow key={marble.id} marble={marble} noNote={t('footprints.noNote')} />
            ))}
          </ul>
        )}
      </Zone>

      <TileSheet
        open={sheet !== null}
        zone={sheet?.zone ?? 'process'}
        initial={sheet?.initial ?? { text: '', when: '', colour: defaultTileColour }}
        editing={sheet?.editingId !== undefined}
        onClose={() => setSheet(null)}
        onSave={saveFromSheet}
      />

      <ExamplesSheet
        open={examplesOpen}
        locale={locale}
        onClose={() => setExamplesOpen(false)}
        onPick={addExample}
      />
    </div>
  );
}

function Zone({ title, lead, children }: { title: string; lead: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-terracotta text-2xl font-bold">{title}</h2>
      <p className="text-ink/70 mt-1 mb-4 text-sm leading-relaxed">{lead}</p>
      {children}
    </section>
  );
}

/** One footprint: the marble, and what was written with it. No date. */
function MarbleRow({ marble, noNote }: { marble: Marble; noNote: string }) {
  return (
    <li className="border-kraft/50 bg-paper-2 flex items-start gap-3 rounded-2xl border px-4 py-3">
      <span aria-hidden className="bg-terracotta mt-2 size-3 shrink-0 rounded-full" />
      <p className={marble.note ? '' : 'text-ink/70 text-sm'}>{marble.note || noNote}</p>
    </li>
  );
}

interface Loaded {
  record: Manifestation | null;
  /** The id the board is saved under, whether or not the 顯化 exists yet. */
  boardId: string;
  board: Board;
  marbles: Marble[];
}

interface SheetState {
  zone: Zone;
  editingId?: string;
  initial: TileSheetValue;
}

function newId(): string {
  return crypto.randomUUID();
}
