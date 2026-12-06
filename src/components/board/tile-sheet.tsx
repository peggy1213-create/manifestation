'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BottomSheet, Button, Chip, TextArea, TextField } from '@/components/ui';
import {
  tileColours,
  TILE_TEXT_MAX_LENGTH,
  TILE_WHEN_MAX_LENGTH,
  validateTile,
  type TileColour,
  type Zone,
} from '@/core/board';

export interface TileSheetValue {
  text: string;
  when: string;
  colour: TileColour;
}

/**
 * Writing one tile: the words, where in the day it happens, and a colour from
 * the tokens. A sensory tile has no when — only a step hangs on a cue.
 */
export function TileSheet({
  open,
  zone,
  initial,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  zone: Zone;
  initial: TileSheetValue;
  /** An existing tile rather than a new one: changes the title and the button. */
  editing: boolean;
  onClose: () => void;
  onSave: (value: TileSheetValue) => void;
}) {
  const t = useTranslations('board.tile');
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);

  // The sheet is kept mounted between opens, so each open starts from the tile
  // it was opened for rather than from the last one edited.
  useEffect(() => {
    if (open) {
      setValue(initial);
      setTouched(false);
    }
  }, [open, initial]);

  const problems = validateTile(value);
  const textProblem = problems.find((problem) => problem.field === 'text');
  const error =
    touched && textProblem
      ? textProblem.reason === 'empty'
        ? t('emptyError')
        : t('tooLongError', { max: TILE_TEXT_MAX_LENGTH })
      : undefined;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editing ? t('editTitle') : zone === 'process' ? t('addProcess') : t('addWhy')}
      footer={
        <>
          <Button
            block
            onClick={() => {
              setTouched(true);
              if (problems.length === 0) onSave(value);
            }}
          >
            {editing ? t('saveEdit') : t('save')}
          </Button>
          <Button block variant="secondary" onClick={onClose}>
            {t('cancel')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <TextArea
          label={t('textLabel')}
          hint={zone === 'process' ? t('textHintProcess') : t('textHintWhy')}
          placeholder={zone === 'process' ? t('textPlaceholderProcess') : t('textPlaceholderWhy')}
          rows={2}
          maxLength={TILE_TEXT_MAX_LENGTH}
          value={value.text}
          error={error}
          onChange={(event) => setValue({ ...value, text: event.target.value })}
        />

        {zone === 'process' ? (
          <TextField
            label={t('whenLabel')}
            hint={t('whenHint')}
            placeholder={t('whenPlaceholder')}
            maxLength={TILE_WHEN_MAX_LENGTH}
            value={value.when}
            onChange={(event) => setValue({ ...value, when: event.target.value })}
          />
        ) : null}

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-bold">{t('colourLabel')}</legend>
          <div className="flex flex-wrap gap-2">
            {tileColours.map((colour) => (
              <Chip
                key={colour}
                selected={value.colour === colour}
                onClick={() => setValue({ ...value, colour })}
              >
                <span
                  aria-hidden
                  className={`me-2 inline-block size-3 rounded-full border ${swatches[colour]}`}
                />
                {t(`colours.${colour}`)}
              </Chip>
            ))}
          </div>
        </fieldset>
      </div>
    </BottomSheet>
  );
}

const swatches: Record<TileColour, string> = {
  terracotta: 'bg-terracotta border-terracotta',
  honey: 'bg-honey border-honey',
  kraft: 'bg-kraft border-kraft',
  paper: 'bg-paper-2 border-kraft',
};
