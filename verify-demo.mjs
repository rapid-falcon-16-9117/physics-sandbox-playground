// verify-demo.mjs — loads the interactive game (no ?shot=), lets it run
// for a few seconds, reports console/page errors and the HUD state, and
// saves a screenshot of the opening scene. Run from this directory.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';

const require = createRequire('/home/hatch/workspace/makefun/tools/shots/package.json');
const puppeteer = require('puppeteer');

const ENTRY = '/home/hatch/workspace/makefun/physgame-20261129';
const PORT = 8132;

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
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 2500));
// Simulate a player: drag a wood beam across the gap's left bank.
await page.mouse.move(400, 700);
await page.mouse.down();
await page.mouse.move(520, 640, { steps: 8 });
await page.mouse.up();
await new Promise((r) => setTimeout(r, 1200));
const state = await page.evaluate(() => ({
  score: document.getElementById('score').textContent,
  status: document.getElementById('status').textContent,
  missions: document.getElementById('mission-list').innerText.replace(/\n/g, ' | '),
}));
console.log('HUD:', JSON.stringify(state, null, 2));
await page.screenshot({ path: ENTRY + '/demo-check.jpg', type: 'jpeg', quality: 80 });
await browser.close();
server.kill();
console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no console/page errors');
