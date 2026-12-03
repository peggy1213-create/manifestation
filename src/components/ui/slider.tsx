'use client';

import { useId, useState, type InputHTMLAttributes } from 'react';

/**
 * Used for how vivid a rehearsal felt, or how likely a plan looks. The number
 * is read back in words where words are given, so nobody has to read a scale
 * in their head.
 */
export function Slider({
  label,
  min = 0,
  max = 10,
  step = 1,
  defaultValue = 5,
  scaleWords,
  className = '',
  onChange,
  ...rest
}: {
  label: string;
  /**
   * Words for the scale, low to high, read back beside the number. Words rather
   * than a formatter: this renders in the browser, and a server page cannot
   * hand a function across that boundary.
   */
  scaleWords?: readonly string[];
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'defaultValue'> & {
    defaultValue?: number;
  }) {
  const id = useId();
  const [value, setValue] = useState(Number(defaultValue));
  const text = wordFor(value, Number(min), Number(max), scaleWords);

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-bold">
          {label}
        </label>
        <output htmlFor={id} className="font-numeric text-ink/70 text-sm tabular-nums">
          {text ?? value}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(event) => {
          setValue(Number(event.target.value));
          onChange?.(event);
        }}
        className="slider-notebook"
        {...rest}
      />
    </div>
  );
}

/** `value` as "7 · 還算清楚", or just the number when no words are given. */
function wordFor(
  value: number,
  min: number,
  max: number,
  words?: readonly string[],
): string | undefined {
  if (!words || words.length === 0) return undefined;
  const span = max - min || 1;
  const index = Math.min(words.length - 1, Math.floor(((value - min) / span) * words.length));
  return `${value} · ${words[index]}`;
}
