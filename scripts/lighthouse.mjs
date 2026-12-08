/**
 * Lighthouse, mobile, against the built site as Cloudflare will serve it.
 *
 * Run it after `pnpm build`, with something serving ./out:
 *
 *   pnpm build && npx wrangler dev &
 *   node scripts/lighthouse.mjs http://127.0.0.1:8787
 *
 * Every category has to reach the floor below. It is deliberately run against
 * the static export rather than the dev server: `next dev` ships unminified
 * bundles and an error overlay, so a score from it means nothing.
 */
import { writeFileSync } from 'node:fs';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';

const FLOOR = 90;

const paths = [
  '/zh-TW/',
  '/zh-TW/today/',
  '/zh-TW/new/',
  '/zh-TW/board/',
  '/zh-TW/jars/',
  '/zh-TW/privacy/',
  '/zh-TW/settings/',
  '/en/',
];

const base = (process.argv[2] ?? 'http://127.0.0.1:8787').replace(/\/$/, '');

// The browser that is already on this machine; Lighthouse would otherwise go
// looking for a Chrome install that is not here.
const chromePath =
  process.env.CHROME_PATH ?? process.env.LIGHTHOUSE_CHROMIUM ?? '/opt/pw-browsers/chromium';

const chrome = await chromeLauncher.launch({
  chromePath,
  chromeFlags: ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
});

const categories = ['performance', 'accessibility', 'best-practices', 'seo'];
const rows = [];
let failed = 0;

try {
  for (const path of paths) {
    const result = await lighthouse(
      `${base}${path}`,
      { port: chrome.port, output: 'json', logLevel: 'error' },
      // The mobile preset: a mid-range phone on a throttled connection, which
      // is the device this app is designed for.
      undefined,
    );

    if (!result?.lhr) throw new Error(`Lighthouse returned nothing for ${path}`);

    const scores = Object.fromEntries(
      categories.map((key) => [key, Math.round((result.lhr.categories[key]?.score ?? 0) * 100)]),
    );
    const worst = Math.min(...Object.values(scores));
    if (worst < FLOOR) failed += 1;

    rows.push({ path, ...scores, pass: worst >= FLOOR ? 'yes' : 'NO' });
  }
} finally {
  await chrome.kill();
}

console.table(rows);
writeFileSync('lighthouse-report.json', JSON.stringify(rows, null, 2));

if (failed > 0) {
  console.error(`\n${failed} page(s) scored under ${FLOOR}. See lighthouse-report.json.`);
  process.exit(1);
}
console.log(`\nEvery page reached ${FLOOR} or better on mobile.`);
