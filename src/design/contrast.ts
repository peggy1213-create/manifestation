/**
 * WCAG contrast maths, so "passes AA" is a test rather than a claim.
 *
 * Pure functions on hex colours; the tokens themselves live in
 * src/app/globals.css and are read from there by the test, so the two cannot
 * drift apart.
 */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function parseHex(hex: string): Rgb {
  const value = hex.trim().replace('#', '');
  const full =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error(`not a hex colour: ${hex}`);
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const [lighter, darker] = a > b ? [a, b] : [b, a];
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * `foreground` at `alpha` over `background`, the way Tailwind's `text-ink/70`
 * and `border-ink/55` actually land on screen.
 */
export function mix(foreground: string, background: string, alpha: number): string {
  const a = parseHex(foreground);
  const b = parseHex(background);
  const blend = (x: number, y: number) => Math.round(x * alpha + y * (1 - alpha));
  return `#${[blend(a.r, b.r), blend(a.g, b.g), blend(a.b, b.b)]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

/** AA thresholds: 4.5 for body text, 3 for large text and for UI boundaries. */
export const AA_TEXT = 4.5;
export const AA_LARGE = 3;
export const AA_NON_TEXT = 3;
