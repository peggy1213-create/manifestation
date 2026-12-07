/**
 * Vendors Noto Sans TC into public/fonts/ and writes src/app/fonts.css.
 *
 * Why not next/font: it self-hosts only the Latin slice of Noto Sans TC —
 * Google publishes no named CJK subset for it — so zh-TW, the product's first
 * locale, fell back to whatever sans the device happened to have.
 *
 * What gets written is one small file, cut with harfbuzz from the variable
 * face to exactly the characters our own copy uses. That is every label in the
 * app, for tens of kilobytes.
 *
 * It is deliberately not the whole face. Shipping all of Traditional Chinese,
 * even sliced by unicode-range the way Google serves it, means 4 MB in the
 * repository for characters only a reader's own writing would reach. Those
 * characters — what someone types into their 願望 or 足跡 — come from the
 * system faces at the end of the stack in globals.css instead: PingFang TC on
 * Apple, Microsoft JhengHei on Windows, Noto Sans CJK TC on Android and most
 * Linux. A reader's own words stay readable; the app's chrome is the part that
 * has to look right everywhere, and that is what we ship.
 *
 * The file is variable with the axis cut to 400-700, so headings and body come
 * from one request. The output is committed, so no build and no CI run reaches
 * Google or GitHub.
 *
 * Run `pnpm fonts:fetch` to refresh.
 */
import { mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const TTF_SOURCE =
  'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf';
const LICENCE_SOURCE = 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstc/OFL.txt';

const OUT_DIR = join('public', 'fonts', 'noto-sans-tc');
const CSS_PATH = join('src', 'app', 'fonts.css');
const SUBSET_FILE = 'noto-sans-tc-ui.woff2';
const UI_FAMILY = 'Noto Sans TC UI';
const PUNCTUATION_FAMILY = 'Noto Sans TC Punctuation';

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

/** Every character our own copy renders: the subset has to cover all of it. */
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

  // content/ is copy too: the practice cards and the 小行動 examples are
  // written by us and read by everyone, so their characters have to ship. They
  // are the one part of our copy that is edited without touching code, which
  // is exactly why the subset has to be refreshed when they change — the test
  // in src/design/fonts.test.ts says so when it is forgotten.
  //
  // Only the fields a reader sees. `note` is an editorial aside to whoever
  // edits the file and `link` is a URL, so neither buys a glyph.
  for (const path of contentFiles('content')) {
    collect(renderedText(JSON.parse(readFileSync(path, 'utf8'))));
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

/** Keys in a content file that are never rendered to a reader. */
const UNRENDERED_KEYS = new Set(['note', 'link', 'id', 'locale']);

/** Every string a content file actually puts on screen, joined. */
function renderedText(value, key = '') {
  if (UNRENDERED_KEYS.has(key)) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map((item) => renderedText(item, key)).join(' ');
  if (value && typeof value === 'object') {
    return Object.entries(value)
      .map(([childKey, child]) => renderedText(child, childKey))
      .join(' ');
  }
  return '';
}

function contentFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return contentFiles(path);
    return entry.name.endsWith('.json') ? [path] : [];
  });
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

/** Good enough for counting characters: strips // and block comments. */
function withoutComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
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

const characters = copyCharacters();
const source = Buffer.from(await (await get(TTF_SOURCE)).arrayBuffer());
const subset = await subsetFont(source, characters.join(''), {
  targetFormat: 'woff2',
  // The design uses two weights, so the axis is cut to them: a 400-700 range
  // in one variable file beats two static instances, which would both have to
  // be fetched to draw a heading over body text.
  variationAxes: { wght: { min: 400, max: 700 } },
});
writeFileSync(join(OUT_DIR, SUBSET_FILE), subset);

// Vendoring the face means shipping its licence beside it.
writeFileSync(join(OUT_DIR, 'LICENSE.txt'), await (await get(LICENCE_SOURCE)).text());

// The ellipsis is the one mark both faces carry and draw differently: Inter
// sits it on the baseline, zh-TW expects it centred. It gets a family of its
// own — the same file, so no extra bytes — that Chinese pages put ahead of
// Inter; see `body:lang(zh-TW)` in globals.css.
if (!characters.includes('…')) {
  throw new Error('the subset no longer covers U+2026; drop the punctuation face');
}

const face = (family, range) => `@font-face {
  font-family: '${family}';
  font-style: normal;
  /* One variable file covers both design weights, so a heading over body text
     is still a single request. */
  font-weight: 400 700;
  font-display: swap;
  src: url('/fonts/noto-sans-tc/${SUBSET_FILE}') format('woff2');
  unicode-range: ${range};
}`;

writeFileSync(
  CSS_PATH,
  `/*
 * Generated by scripts/fetch-fonts.mjs — do not edit by hand. Run \`pnpm fonts:fetch\`.
 *
 * '${UI_FAMILY}' is cut to the ${characters.length} characters our own copy uses, and draws
 * every label in the app. A character we do not ship — what a reader writes in
 * their own 願望 or 足跡 — comes from the system faces at the end of the stack
 * in globals.css, not from here.
 *
 * '${PUNCTUATION_FAMILY}' is the same file declared again for the one mark
 * Inter also carries but draws differently; only zh-TW pages reach for it.
 *
 * Licence: public/fonts/noto-sans-tc/LICENSE.txt (SIL OFL 1.1).
 */

${face(PUNCTUATION_FAMILY, 'U+2026')}

${face(UI_FAMILY, unicodeRange(characters))}
`,
);

console.log(`subset: ${characters.length} characters, ${Math.round(subset.length / 1024)} KB`);
console.log(`wrote ${CSS_PATH}`);
