/**
 * Copy check. Product rules, enforced on the strings we ship:
 *
 *   - zh-TW never says 目標, 達成, KPI, 任務, 打卡 or 卡住. The words we use
 *     instead are 願望/顯化, 實現, 小行動, 記下今天, 足跡, 今天沒做到.
 *   - English never says goal, target, KPI or achieve, and avoids
 *     "manifestation", which reads as law of attraction.
 *   - Every key exists in every locale. A missing key is a bug, not a fallback.
 *   - The same word rules hold for content/: the practice cards and the
 *     小行動 examples are copy we ship, and they are meant to be edited
 *     without touching code, so the check has to reach them.
 *
 * Code and database names are exempt by design (CLAUDE.md: "Code and database
 * may use plain technical names"), so only messages/ and the Chinese words in
 * src/ are checked — a banned English word in a variable name is fine.
 *
 * Run: pnpm check:copy
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MESSAGES_DIR = 'messages';
const SOURCE_DIR = 'src';
const CONTENT_DIR = 'content';

/** Banned in every locale's copy and anywhere in src/. */
const BANNED_ZH = ['目標', '達成', 'KPI', '任務', '打卡', '卡住'];

/** Banned in English copy. Word boundaries, so "goalkeeper" is not a hit. */
const BANNED_EN = [
  /\bgoals?\b/i,
  /\btargets?\b/i,
  /\bKPIs?\b/,
  /\bachieve(s|d|ment|ments)?\b/i,
  /\bmanifestations?\b/i,
];

const problems = [];

const locales = readdirSync(MESSAGES_DIR)
  .filter((name) => name.endsWith('.json'))
  .map((name) => name.replace(/\.json$/, ''));

const loaded = new Map(
  locales.map((locale) => [
    locale,
    JSON.parse(readFileSync(join(MESSAGES_DIR, `${locale}.json`), 'utf8')),
  ]),
);

/** Every leaf as [dotted.key, string]. */
function entries(value, prefix = '') {
  if (typeof value === 'string') return [[prefix, value]];
  if (Array.isArray(value)) return value.flatMap((item, i) => entries(item, `${prefix}.${i}`));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) =>
      entries(child, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [];
}

// 1. Banned words in shipped copy.
for (const [locale, messages] of loaded) {
  for (const [key, text] of entries(messages)) {
    for (const word of BANNED_ZH) {
      if (text.includes(word)) {
        problems.push(`${MESSAGES_DIR}/${locale}.json  ${key}: "${word}" is not a word we use`);
      }
    }
    if (locale.startsWith('en')) {
      for (const pattern of BANNED_EN) {
        const hit = text.match(pattern);
        if (hit) {
          problems.push(
            `${MESSAGES_DIR}/${locale}.json  ${key}: "${hit[0]}" is not a word we use in English`,
          );
        }
      }
    }
  }
}

// 2. The same words, in the content files. A file is named
//    <name>.<locale>.json, and the English rules apply only to an English one
//    — a paper's title in a zh-TW card's `source` is a citation, not copy.
function contentFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return contentFiles(path);
    return name.endsWith('.json') ? [path] : [];
  });
}

/** `cards.zh-TW.json` -> `zh-TW`. */
function localeOf(path) {
  const match = /\.([a-z]{2}(?:-[A-Za-z]{2,4})?)\.json$/.exec(path);
  return match ? match[1] : null;
}

for (const path of contentFiles(CONTENT_DIR)) {
  const locale = localeOf(path);
  const parsed = JSON.parse(readFileSync(path, 'utf8'));
  for (const [key, text] of entries(parsed)) {
    // `source` and `link` carry a paper's own title and DOI, which we quote
    // rather than write; everything a reader sees is checked.
    if (/(^|\.)(source|link)$/.test(key)) continue;
    for (const word of BANNED_ZH) {
      if (text.includes(word)) {
        problems.push(`${path}  ${key}: "${word}" is not a word we use`);
      }
    }
    if (locale && locale.startsWith('en')) {
      for (const pattern of BANNED_EN) {
        const hit = text.match(pattern);
        if (hit) {
          problems.push(`${path}  ${key}: "${hit[0]}" is not a word we use in English`);
        }
      }
    }
  }
}

// 3. Key parity. Adding a key means adding it to every locale in the same change.
const keysByLocale = new Map(
  [...loaded].map(([locale, messages]) => [locale, new Set(entries(messages).map(([k]) => k))]),
);
const everyKey = new Set([...keysByLocale.values()].flatMap((keys) => [...keys]));

for (const [locale, keys] of keysByLocale) {
  for (const key of everyKey) {
    if (!keys.has(key)) problems.push(`${MESSAGES_DIR}/${locale}.json  missing key: ${key}`);
  }
}

// 4. The Chinese banned words anywhere in src/, in case a string is hardcoded
//    rather than translated.
function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

for (const path of sourceFiles(SOURCE_DIR)) {
  const lines = readFileSync(path, 'utf8').split('\n');
  lines.forEach((line, index) => {
    for (const word of BANNED_ZH) {
      if (word !== 'KPI' && line.includes(word)) {
        problems.push(`${path}:${index + 1}  "${word}" is not a word we use`);
      }
    }
  });
}

if (problems.length > 0) {
  console.error(`Copy check failed (${problems.length}):\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error('\nSee CLAUDE.md, "Language".');
  process.exit(1);
}

const contentCount = contentFiles(CONTENT_DIR).length;
console.log(
  `Copy check passed: ${locales.join(', ')} (${everyKey.size} keys, ${contentCount} content files).`,
);
