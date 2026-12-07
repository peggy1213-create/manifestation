import { jarLayout } from '@/core/jar-layout';
import type { MarbleKind } from '@/core/jar';

/**
 * The shared picture, drawn on a canvas at 1080×1350.
 *
 * Fixed warm-paper colours rather than the CSS tokens: the picture leaves the
 * app and lands in someone's camera roll, where there is no dark mode to
 * follow. These are the light-mode values from globals.css.
 */
const colour = {
  paper: '#FBF4EA',
  paper2: '#F3E6D3',
  ink: '#2E2219',
  inkSoft: '#6A5A4C',
  terracotta: '#D9683C',
  honey: '#F6C85F',
  kraft: '#C9A27A',
};

const marbleColour: Record<MarbleKind, string> = {
  step: colour.terracotta,
  rehearsal: colour.honey,
  adjust: colour.kraft,
};

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export interface JarCard {
  /** The marbles in the jar being filled now, oldest first. */
  kinds: readonly MarbleKind[];
  capacity: number;
  /** Copy, all of it from messages/<locale>.json. */
  brand: string;
  headline: string;
  countLine: string;
  weekLine: string;
  footer: string;
  /**
   * The 願望, only when the person ticked the box. Undefined is the default,
   * and there is no parameter for a 足跡 at all: notes are never in a picture
   * that leaves the device.
   */
  wish?: string;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  // roundRect is everywhere we ship, but a WebView without it should still get
  // a jar rather than an exception.
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    return;
  }
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

/** Wraps `text` to `maxWidth`, returning the lines. CJK breaks per character. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';

  // Latin wraps on spaces; Chinese has none, so every character is a chance to
  // break. Splitting on the space boundary keeps both working in one pass.
  const pieces = text.match(/[A-Za-z0-9'’\-]+[\s]*|\S|\s/g) ?? [];

  for (const piece of pieces) {
    const candidate = line + piece;
    if (ctx.measureText(candidate.trimEnd()).width > maxWidth && line !== '') {
      lines.push(line.trimEnd());
      line = piece.trimStart();
    } else {
      line = candidate;
    }
  }
  if (line.trim() !== '') lines.push(line.trimEnd());
  return lines;
}

const sans = '"Noto Sans TC UI", "PingFang TC", "Noto Sans CJK TC", system-ui, sans-serif';

/** Draws the whole card. Pure: same card in, same pixels out. */
export function drawJarCard(ctx: CanvasRenderingContext2D, card: JarCard): void {
  ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.fillStyle = colour.paper;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // The graph-paper motif, faint.
  ctx.strokeStyle = colour.kraft;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 2;
  for (let x = 0; x <= CARD_WIDTH; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CARD_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= CARD_HEIGHT; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CARD_WIDTH, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // The notebook margin line.
  ctx.strokeStyle = colour.kraft;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(110, 0);
  ctx.lineTo(110, CARD_HEIGHT);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  ctx.fillStyle = colour.terracotta;
  ctx.font = `700 40px ${sans}`;
  ctx.fillText(card.brand, 150, 130);

  ctx.fillStyle = colour.ink;
  ctx.font = `700 64px ${sans}`;
  let y = 230;
  for (const line of wrap(ctx, card.headline, CARD_WIDTH - 300)) {
    ctx.fillText(line, 150, y);
    y += 84;
  }

  // The jar.
  const jar = { x: 340, y: 360, width: 400, height: 560 };
  ctx.fillStyle = colour.paper2;
  ctx.strokeStyle = colour.kraft;
  ctx.lineWidth = 6;

  const rimWidth = jar.width * 0.62;
  roundRect(ctx, jar.x + (jar.width - rimWidth) / 2, jar.y, rimWidth, 46, 18);
  ctx.fill();
  ctx.stroke();

  roundRect(ctx, jar.x, jar.y + 44, jar.width, jar.height - 44, 48);
  ctx.fill();
  ctx.stroke();

  const inside = {
    x: jar.x + 34,
    y: jar.y + 96,
    width: jar.width - 68,
    height: jar.height - 150,
  };

  for (const spot of jarLayout(card.kinds, card.capacity)) {
    ctx.beginPath();
    ctx.arc(
      inside.x + spot.x * inside.width,
      inside.y + spot.y * inside.height,
      spot.r * inside.width,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = marbleColour[spot.kind];
    ctx.fill();
    ctx.strokeStyle = colour.ink;
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // The counts, centred under the jar.
  ctx.textAlign = 'center';
  const middle = jar.x + jar.width / 2;

  ctx.fillStyle = colour.ink;
  ctx.font = `700 56px ${sans}`;
  ctx.fillText(card.countLine, middle, jar.y + jar.height + 100);

  ctx.fillStyle = colour.inkSoft;
  ctx.font = `400 40px ${sans}`;
  ctx.fillText(card.weekLine, middle, jar.y + jar.height + 162);

  // The 願望, only if it was ticked.
  let bottom = CARD_HEIGHT - 110;
  if (card.wish) {
    ctx.fillStyle = colour.ink;
    ctx.font = `400 40px ${sans}`;
    const lines = wrap(ctx, card.wish, CARD_WIDTH - 320).slice(0, 3);
    let wishY = jar.y + jar.height + 250;
    for (const line of lines) {
      ctx.fillText(line, CARD_WIDTH / 2, wishY);
      wishY += 56;
    }
    bottom = Math.max(bottom, wishY + 20);
  }

  ctx.fillStyle = colour.inkSoft;
  ctx.font = `400 32px ${sans}`;
  ctx.fillText(card.footer, CARD_WIDTH / 2, Math.min(bottom, CARD_HEIGHT - 60));
}
