import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { marbleKinds, marbleOpacity } from '@/core/marbles';
import { AA_LARGE, AA_NON_TEXT, AA_TEXT, contrastRatio, mix } from './contrast';

/**
 * The Warm notebook palette has to pass AA in both modes, and a colour that
 * inverts cannot carry fixed text (CLAUDE.md, "Conventions"). These read the
 * tokens straight out of globals.css, so changing a hex there either keeps
 * passing or fails here.
 */
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  if (start < 0) throw new Error(`no ${selector} block in globals.css`);
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  const body = css.slice(open + 1, close);
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((match) => [
      match[1],
      String(match[2]).trim(),
    ]),
  );
}

const light = block(':root {');
const darkForced = block(":root[data-theme='dark'] {");
const darkSystem = block(":root:not([data-theme='light']) {");

const modes = [
  { name: 'light', tokens: light },
  { name: 'dark', tokens: { ...light, ...darkForced } },
] as const;

describe('plain terracotta', () => {
  it('is large-headings-only because of light mode, where it is 3.2:1 on paper', () => {
    expect(contrastRatio(light['--terracotta']!, light['--paper']!)).toBeLessThan(AA_TEXT);
  });

  it('cannot carry button text in light mode, which is why buttons use terracotta-strong', () => {
    // 3.5:1 on paper. The step badge on a tile takes terracotta-strong for the
    // same reason; terracotta stays on the tile's tint, border and path dots.
    expect(contrastRatio(light['--text-on-accent']!, light['--terracotta']!)).toBeLessThan(AA_TEXT);
  });
});

describe('the two dark blocks', () => {
  it('hold the same values, since a media query and a selector cannot share one rule', () => {
    expect(darkSystem).toEqual(darkForced);
  });
});

describe.each(modes)('$name mode', ({ tokens }) => {
  const ink = tokens['--ink']!;
  const paper = tokens['--paper']!;
  const paper2 = tokens['--paper-2']!;
  const accent = tokens['--terracotta-strong']!;
  const onAccent = tokens['--text-on-accent']!;
  const honey = tokens['--honey']!;
  const onHoney = tokens['--ink-on-honey']!;
  const terracotta = tokens['--terracotta']!;

  it('reads body text on both papers', () => {
    expect(contrastRatio(ink, paper)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrastRatio(ink, paper2)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('reads the quiet ink/70 captions on both papers', () => {
    expect(contrastRatio(mix(ink, paper, 0.7), paper)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrastRatio(mix(ink, paper2, 0.7), paper2)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('puts readable text on a terracotta-strong button', () => {
    expect(contrastRatio(onAccent, accent)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('reads links and ghost buttons on paper', () => {
    expect(contrastRatio(accent, paper)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('keeps ink on the honey swipe, which never inverts', () => {
    expect(honey).toBe('#f6c85f');
    expect(onHoney).toBe('#2e2219');
    expect(contrastRatio(onHoney, honey)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('carries large headings on paper', () => {
    expect(contrastRatio(terracotta, paper)).toBeGreaterThanOrEqual(AA_LARGE);
  });

  it('draws interactive boundaries at ink/55, which kraft cannot reach', () => {
    expect(contrastRatio(mix(ink, paper, 0.55), paper)).toBeGreaterThanOrEqual(AA_NON_TEXT);
    expect(contrastRatio(tokens['--kraft']!, paper)).toBeLessThan(AA_NON_TEXT);
  });

  it('shows the focus ring against paper', () => {
    expect(contrastRatio(accent, paper)).toBeGreaterThanOrEqual(AA_NON_TEXT);
  });

  describe('the marble jar', () => {
    const glass = tokens['--jar-glass']!;
    const edge = tokens['--marble-edge']!;
    // Blended the way they are drawn: a rehearsal marble is translucent, so
    // what has to pass is the colour over the glass, not the token on its own.
    const fills = marbleKinds.map((kind) =>
      mix(tokens[`--marble-${kind}`]!, glass, marbleOpacity[kind]),
    );

    it('draws the ink line round a marble in both modes, so it never inverts', () => {
      expect(edge).toBe('#2e2219');
    });

    it('keeps every marble discernible from the glass', () => {
      // Either the fill carries it, as on dark paper, or the ink line does, as
      // on paper, where honey and amber are far too light to read on their own.
      for (const fill of fills) {
        const best = Math.max(contrastRatio(fill, glass), contrastRatio(edge, glass));
        expect(best).toBeGreaterThanOrEqual(AA_NON_TEXT);
      }
    });

    it('keeps the white dot that says "this one has a note" visible on every marble', () => {
      // The dot is ringed in --marble-edge, which is what has to read: plain
      // white on honey is 1.6:1.
      for (const fill of fills) {
        expect(contrastRatio(edge, fill)).toBeGreaterThanOrEqual(AA_NON_TEXT);
      }
    });

    it('reads the counts line and the labels on the glass', () => {
      expect(contrastRatio(ink, glass)).toBeGreaterThanOrEqual(AA_TEXT);
    });
  });
});
