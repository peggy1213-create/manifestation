/**
 * Vendors Noto Sans TC into public/fonts/ and writes src/app/fonts.css.
 *
 * Why not next/font: it self-hosts only the Latin slice of Noto Sans TC —
 * Google publishes no named CJK subset for it — so zh-TW, the product's first
 * locale, fell back to whatever sans the device happened to have.
 *
 * What gets written is two things, and the split is the point:
 *
 *   1. One small subset cut to exactly the characters our own copy uses
 *      (messages/ and src/, 270-odd of them). It carries every page's chrome
 *      and costs tens of kilobytes.
 *   2. Google's own slicing of the whole face, as a fallback for characters we
 *      do not ship — above all the ones a person writes in their own 願望 or
 *      足跡. Each slice declares the `unicode-range` it covers, so a browser
 *      fetches one only when such a character actually appears.
 *
 * Without (1), a zh-TW page pulled eleven ~70 KB slices just to draw its own
 * labels. Both files are variable-weight, so 400 and 700 come from one file.
 *
 * Run `pnpm fonts:fetch` to refresh; the output is committed, so no build and
 * no CI run ever reaches Google.
 */
import { mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const CSS_SOURCE =
  'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700&display=swap';
const TTF_SOURCE =
  'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf';
const LICENCE_SOURCE = 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstc/OFL.txt';

const OUT_DIR = join('public', 'fonts', 'noto-sans-tc');
const CSS_PATH = join('src', 'app', 'fonts.css');
const UI_FAMILY = 'Noto Sans TC UI';
const PUNCTUATION_FAMILY = 'Noto Sans TC Punctuation';
const FULL_FAMILY = 'Noto Sans TC';

// Google serves woff2 and the variable face only to browsers it recognises.
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function get(url, init) {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

/** Every character our own copy renders: the UI subset has to cover all of it. */
function copyCharacters() {
  const characters = new Set();

  const collect = (text) => {
    for (const character of text) {
      // ASCII comes from Inter; everything above it is this font's job.
      if (character.codePointAt(0) > 0x00ff) characters.add(character);
    }
  };

  for (const name of readdirSync('messages')) {
    collect(readFileSync(join('messages', name), 'utf8'));
  }

  // Source files are read with their comments stripped: this repo explains
  // itself in Chinese in places, and a character that only ever appears in a
  // comment is weight nobody downloads a glyph for. What is left catches the
  // handful of strings that are not in messages/, such as the language names
  // in src/i18n/routing.ts.
  for (const path of sourceFiles('src')) {
    collect(withoutComments(readFileSync(path, 'utf8')));
  }

  return [...characters].sort();
}

/** Good enough for counting characters: strips // and block comments. */
function withoutComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    // Test fixtures are not copy: they carry characters, including Japanese
    // ones, that no reader ever sees.
    if (/\.test\.tsx?$/.test(entry.name)) return [];
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

/** `U+4e00, U+ff0c-ff0d` — the range a browser matches characters against. */
function unicodeRange(characters) {
  const points = characters.map((character) => character.codePointAt(0)).sort((a, b) => a - b);
  const runs = [];
  for (const point of points) {
    const last = runs.at(-1);
    if (last && point === last[1] + 1) last[1] = point;
    else runs.push([point, point]);
  }
  const hex = (value) => `U+${value.toString(16)}`;
  return runs.map(([from, to]) => (from === to ? hex(from) : `${hex(from)}-${hex(to)}`)).join(', ');
}

if (existsSync(OUT_DIR)) {
  for (const name of readdirSync(OUT_DIR)) {
    if (name.endsWith('.woff2')) rmSync(join(OUT_DIR, name));
  }
}
mkdirSync(OUT_DIR, { recursive: true });

// 1. The UI subset, cut from the variable face itself.
const characters = copyCharacters();
const source = Buffer.from(await (await get(TTF_SOURCE)).arrayBuffer());
const subset = await subsetFont(source, characters.join(''), {
  targetFormat: 'woff2',
  // The design uses two weights, so the axis is cut to them: a 400-700 range
  // in one variable file beats two static instances, which would both have to
  // be fetched to draw a heading over body text.
  variationAxes: { wght: { min: 400, max: 700 } },
});
writeFileSync(join(OUT_DIR, 'noto-sans-tc-ui.woff2'), subset);

// 2. Google's slicing of the whole face, for everything we do not ship.
const css = await (await get(CSS_SOURCE, { headers: { 'User-Agent': UA } })).text();

/** Kept in the order Google lists them; the local name is the position, since
 *  the Latin and Cyrillic slices at the end carry no number in their URL. */
const slices = new Map();

for (const [, body] of css.matchAll(/@font-face\s*{([^}]*)}/g)) {
  const url = body.match(/url\((\S+?)\)/)?.[1];
  const range = body.match(/unicode-range:\s*([^;]+);/)?.[1]?.trim();
  if (!url || !range) throw new Error('unexpected @font-face from Google:\n' + body);

  // Both weights point at the same variable file, so the second mention of a
  // slice is a duplicate — and must agree, or the two weights would cover
  // different characters and one declaration could not stand for both.
  const seen = slices.get(url);
  if (seen && seen.range !== range) {
    throw new Error(`${url} covers different ranges per weight; one file cannot serve both`);
  }
  if (!seen) slices.set(url, { url, range, name: String(slices.size).padStart(3, '0') });
}

if (slices.size === 0) throw new Error('Google returned no slices');

let sliceBytes = 0;
for (const slice of slices.values()) {
  const body = Buffer.from(
    await (await get(slice.url, { headers: { 'User-Agent': UA } })).arrayBuffer(),
  );
  if (body.subarray(0, 4).toString('latin1') !== 'wOF2') throw new Error(`${slice.url}: not woff2`);
  writeFileSync(join(OUT_DIR, `noto-sans-tc-${slice.name}.woff2`), body);
  sliceBytes += body.length;
}

// Vendoring the face means shipping its licence beside it.
writeFileSync(join(OUT_DIR, 'LICENSE.txt'), await (await get(LICENCE_SOURCE)).text());

const face = (family, file, range) => `@font-face {
  font-family: '${family}';
  font-style: normal;
  /* One variable file covers the range, so headings at 700 and body at 400
     cost nothing extra. */
  font-weight: 400 700;
  font-display: swap;
  src: url('/fonts/noto-sans-tc/${file}') format('woff2');
  unicode-range: ${range};
}`;

// The ellipsis is the one mark both faces carry and draw differently: Inter
// sits it on the baseline, zh-TW expects it centred. It gets a family of its
// own — the same file, so no extra bytes — that Chinese pages put ahead of
// Inter; see `body:lang(zh-TW)` in globals.css.
if (!characters.includes('\u2026')) {
  throw new Error('the subset no longer covers U+2026; drop the punctuation face');
}

const blocks = [
  face(PUNCTUATION_FAMILY, 'noto-sans-tc-ui.woff2', 'U+2026'),
  face(UI_FAMILY, 'noto-sans-tc-ui.woff2', unicodeRange(characters)),
  ...[...slices.values()].map((slice) =>
    face(FULL_FAMILY, `noto-sans-tc-${slice.name}.woff2`, slice.range),
  ),
];

writeFileSync(
  CSS_PATH,
  `/*
 * Generated by scripts/fetch-fonts.mjs — do not edit by hand. Run \`pnpm fonts:fetch\`.
 *
 * '${UI_FAMILY}' is cut to the ${characters.length} characters our own copy uses, and is
 * what draws every label in the app. '${FULL_FAMILY}' is the whole face in
 * ${slices.size} unicode-range slices, fetched only for a character we do not ship —
 * what someone writes in their own 願望 or 足跡.
 *
 * '${PUNCTUATION_FAMILY}' is the same subset file again, declared for the one mark
 * Inter also carries but draws differently; only zh-TW pages reach for it.
 *
 * Licence: public/fonts/noto-sans-tc/LICENSE.txt (SIL OFL 1.1).
 */

${blocks.join('\n\n')}
`,
);

const kb = (value) => `${Math.round(value / 1024)} KB`;
console.log(`UI subset: ${characters.length} characters, ${kb(subset.length)}`);
console.log(`fallback:  ${slices.size} slices, ${kb(sliceBytes)}`);
console.log(`wrote ${CSS_PATH}`);
