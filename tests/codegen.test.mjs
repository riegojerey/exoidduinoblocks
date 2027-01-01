// Code generation test for the browser app.
//
// Loads index.html in headless Chromium and checks that:
//   - every block in the toolbox generates code without errors,
//   - the sample programs in tests/fixtures/programs.json generate code,
//   - the page makes no requests outside the repo (offline Electron build),
//   - there are no page errors.
// The generated sample sketches are written to tests/out/<name>/<name>.ino so
// CI can compile them with arduino-cli.
//
// Usage: npm test            (CHROME_PATH=/path/to/chrome to use a local browser)
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(here, 'out');
const programs = JSON.parse(fs.readFileSync(path.join(here, 'fixtures', 'programs.json'), 'utf8'));

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.gif': 'image/gif', '.ico': 'image/x-icon', '.cur': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); return res.end();
  }
  res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
const pageErrors = [];
const external = [];
const notFound = [];
page.on('pageerror', e => pageErrors.push(e.message));
const consoleWarnings = [];
page.on('console', m => { if (m.type() === 'warning' && /deprecated|Ignoring non-existent|unknown/i.test(m.text())) consoleWarnings.push(m.text().split('\n')[0]); });
page.on('request', r => { const u = r.url(); if (!u.startsWith(origin) && !/^(data|blob):/.test(u)) external.push(u); });
page.on('response', r => { if (r.status() >= 400) notFound.push(`${r.status()} ${r.url()}`); });

await page.goto(`${origin}/index.html`);
await page.waitForFunction(() => document.getElementById('codeDiv').textContent.includes('void loop'), null, { timeout: 30000 });

const result = await page.evaluate((programs) => {
  const ws = Blockly.getMainWorkspace();
  const gen = () => Blockly.Arduino.workspaceToCode(ws);
  const out = { blocks: {}, programs: {}, errors: [] };

  // Every toolbox block: put it into loop() (Setup category: into setup()).
  for (const cat of document.querySelectorAll('#toolbox category')) {
    const catName = cat.getAttribute('name');
    for (const [i, el] of [...cat.children].filter(c => c.tagName.toLowerCase() === "block").entries()) {
      const type = el.getAttribute('type');
      const key = `${catName} #${i + 1} ${type}`;
      try {
        ws.clear();
        const setup = ws.newBlock('arduino_setup'); setup.initSvg(); setup.render();
        const loop = ws.newBlock('arduino_loop'); loop.initSvg(); loop.render();
        const block = Blockly.Xml.domToBlock(el.cloneNode(true), ws);
        if (block.outputConnection) {
          const print = ws.newBlock('serial_print'); print.initSvg(); print.render();
          print.getInput('CONTENT').connection.connect(block.outputConnection);
          loop.getInput('LOOP').connection.connect(print.previousConnection);
        } else if (block.previousConnection) {
          (catName === 'Setup' ? setup.getInput('SETUP') : loop.getInput('LOOP')).connection.connect(block.previousConnection);
        }
        out.blocks[key] = gen();
      } catch (e) {
        out.errors.push(`${key}: ${e.message}`);
      }
    }
  }

  // Every example in the Examples menu.
  for (const example of window.EXOBLOCKS_EXAMPLES || []) {
    try {
      ws.clear();
      Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(example.xml), ws);
      out.programs[`example_${example.id}`] = gen();
      out.exampleCount = (out.exampleCount || 0) + 1;
    } catch (e) {
      out.errors.push(`example ${example.id}: ${e.message}`);
    }
  }

  for (const [name, state] of Object.entries(programs)) {
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(state, ws);
      out.programs[name] = gen();
    } catch (e) {
      out.errors.push(`program ${name}: ${e.message}`);
    }
  }
  return out;
}, programs);

await browser.close();
server.close();

const failures = [...result.errors];
for (const [key, code] of Object.entries({ ...result.blocks, ...result.programs })) {
  if (code.includes('FATAL ERROR')) failures.push(`${key}: ${code.split('\n')[0]}`);
  if (!code.includes('void setup()') || !code.includes('void loop()')) failures.push(`${key}: no setup()/loop() in generated code`);
}
for (const [name, code] of Object.entries(result.programs)) {
  if (code.includes('// ERROR')) failures.push(`program ${name}: generator reported an error`);
}
if (!result.exampleCount) failures.push('no examples found (examples.js not loaded?)');
if (Object.keys(result.programs).length !== Object.keys(programs).length + (result.exampleCount || 0)) failures.push('not every sample program generated code');
failures.push(...pageErrors.map(e => `page error: ${e}`));
failures.push(...[...new Set(consoleWarnings)].map(w => `Blockly warning: ${w}`));
failures.push(...external.map(u => `request outside the app (breaks offline use): ${u}`));
failures.push(...notFound.filter(u => !u.endsWith('/favicon.ico')).map(u => `missing file: ${u}`));

fs.rmSync(outDir, { recursive: true, force: true });
for (const [name, code] of Object.entries(result.programs)) {
  fs.mkdirSync(path.join(outDir, name), { recursive: true });
  fs.writeFileSync(path.join(outDir, name, `${name}.ino`), code);
}
// One sketch per toolbox block (tests/out-blocks), so CI can compile each block's code.
const blocksDir = path.join(here, 'out-blocks');
fs.rmSync(blocksDir, { recursive: true, force: true });
for (const [key, code] of Object.entries(result.blocks)) {
  const name = 'b_' + key.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
  fs.mkdirSync(path.join(blocksDir, name), { recursive: true });
  fs.writeFileSync(path.join(blocksDir, name, `${name}.ino`), code);
}

console.log(`Toolbox blocks generated: ${Object.keys(result.blocks).length} (one sketch each in tests/out-blocks/)`);
console.log(`Sample programs and examples generated: ${Object.keys(result.programs).length} (written to tests/out/)`);
if (failures.length) {
  console.error(`\n${failures.length} failure(s):\n  ` + failures.join('\n  '));
  process.exit(1);
}
console.log('OK');
