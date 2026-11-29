// shot-physgame.mjs — renders Timberyard's four staged scenes in headless
// Chrome and writes 1280x960 JPEGs into screenshots/ (each <= 256 KiB).
// The game sets window.__SHOT_READY__ once a staged scene has been drawn,
// so the capture waits for that, not a timer. Run from this directory.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { statSync } from 'node:fs';

const require = createRequire('/home/hatch/workspace/makefun/tools/shots/package.json');
const puppeteer = require('puppeteer');

const ENTRY = '/home/hatch/workspace/makefun/physgame-20261129';
const DEST = ENTRY + '/screenshots';
const PORT = 8131;
const MAX = 262144;

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: ENTRY, stdio: 'pipe' });
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
await new Promise((r) => setTimeout(r, 900));
if (!serverLog.includes('localhost')) { console.error('server did not start:', serverLog); process.exit(1); }

const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 960, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

const shots = [
  ['cover', '01-cover.jpg'],
  ['bridge', '02-bridge.jpg'],
  ['tower', '03-tower.jpg'],
  ['tools', '04-tools.jpg'],
];
for (const [scene, file] of shots) {
  await page.goto(`http://localhost:${PORT}/?shot=${scene}&seed=1`, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__SHOT_READY__ === true', { timeout: 30000 });
  await new Promise((r) => setTimeout(r, 250));
  let quality = 82;
  const path = DEST + '/' + file;
  for (;;) {
    await page.screenshot({ path, type: 'jpeg', quality });
    const size = statSync(path).size;
    console.log(file, 'quality', quality, 'bytes', size);
    if (size <= MAX || quality <= 40) break;
    quality -= 12;
  }
}
await browser.close();
server.kill();
console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no console/page errors');
