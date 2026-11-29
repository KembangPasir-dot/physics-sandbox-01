// Headless play-test + screenshot capture for GRAVITY YARD.
// Usage: node test-shots.mjs [baseUrl]
// Uses the playwright package installed at /home/hatch/workspace/make-fun/node_modules.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:4173/';
const SHOTS = [
  { name: '1-collapse.jpg', query: '?shot=collapse&seed=1' },
  { name: '2-motion.jpg', query: '?shot=motion&seed=1' },
  { name: '3-build.jpg', query: '?shot=build&seed=1' },
  { name: '4-vehicle.jpg', query: '?shot=vehicle&seed=1' },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
const failedReqs = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => failedReqs.push(r.url() + ' :: ' + (r.failure()?.errorText || '')));

// 1. Plain load, no shot param.
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForFunction(() => window.GY_READY === true, null, { timeout: 10000 });
await page.waitForTimeout(1500);
const plain = await page.evaluate(() => ({
  ready: window.GY_READY,
  bodies: window.GY_WORLD ? window.GY_WORLD.countBodies(window.GY_STATE) : -1,
  status: document.getElementById('status')?.textContent,
  toolbarButtons: document.querySelectorAll('#toolbar .tool-btn').length,
  sceneButtons: document.querySelectorAll('#scenes .scene-btn').length,
}));
console.log('PLAIN LOAD:', JSON.stringify(plain));

// 2. Click a preset scene button (Domino Run) and a toolbar spawn button.
await page.click('[data-scene="domino"]');
await page.waitForTimeout(800);
await page.click('[data-tool="steel"]');
await page.mouse.click(640, 300);
await page.waitForTimeout(800);
const afterClick = await page.evaluate(() => ({
  bodies: window.GY_WORLD.countBodies(window.GY_STATE),
  status: document.getElementById('status')?.textContent,
}));
console.log('AFTER CLICKS:', JSON.stringify(afterClick));

// 3. Screenshots, one page per shot (fresh load each time).
for (const s of SHOTS) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('console', (m) => { if (m.type() === 'error') errors.push(s.name + ' console: ' + m.text()); });
  p.on('pageerror', (e) => errors.push(s.name + ' pageerror: ' + e.message));
  p.on('requestfailed', (r) => failedReqs.push(s.name + ' ' + r.url()));
  await p.goto(BASE + s.query, { waitUntil: 'load' });
  await p.waitForFunction(() => window.GY_READY === true, null, { timeout: 10000 });
  await p.waitForTimeout(700);
  const info = await p.evaluate(() => ({
    bodies: window.GY_WORLD.countBodies(window.GY_STATE),
    status: document.getElementById('status')?.textContent,
  }));
  console.log('SHOT', s.name, JSON.stringify(info));
  await p.screenshot({ path: 'screenshots/' + s.name, type: 'jpeg', quality: 80 });
  await p.close();
}

await browser.close();
console.log('CONSOLE ERRORS:', errors.length);
for (const e of errors) console.log('  ERR:', e);
console.log('FAILED REQUESTS:', failedReqs.length);
for (const f of failedReqs) console.log('  FAIL:', f);
