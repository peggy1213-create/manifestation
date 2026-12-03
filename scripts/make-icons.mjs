/**
 * Renders public/icons/*.svg to the PNGs a Home Screen needs.
 *
 * iOS ignores SVG for apple-touch-icon and older Android launchers want PNG,
 * so the sources stay SVG and the PNGs are generated and committed. Run after
 * changing an icon:
 *
 *   node scripts/make-icons.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const targets = [
  { source: 'icon.svg', out: 'icon-192.png', size: 192 },
  { source: 'icon.svg', out: 'icon-512.png', size: 512 },
  { source: 'icon.svg', out: 'apple-touch-icon.png', size: 180 },
  { source: 'icon-maskable.svg', out: 'icon-maskable-512.png', size: 512 },
];

const browser = await chromium.launch({ args: ['--no-sandbox'] });

for (const target of targets) {
  const svg = readFileSync(`public/icons/${target.source}`, 'utf8');
  const page = await browser.newPage({
    viewport: { width: target.size, height: target.size },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<!doctype html><style>html,body{margin:0;padding:0}svg{display:block;width:${target.size}px;height:${target.size}px}</style>${svg}`,
  );
  const png = await page.screenshot({ omitBackground: true });
  writeFileSync(`public/icons/${target.out}`, png);
  await page.close();
  console.log(`public/icons/${target.out}  ${target.size}×${target.size}`);
}

await browser.close();
