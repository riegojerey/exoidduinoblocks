// Browser UI test: drives the page with real mouse and keyboard input in
// headless Chromium. Usage: node tests/ui.test.mjs (CHROME_PATH optional).
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shotDir = path.join(root, 'tests', 'out');
fs.mkdirSync(shotDir, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.cur': 'image/x-icon', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(`page error: ${e.message}`));
page.on('console', m => { if (m.type() === 'error') errors.push(`console error: ${m.text().slice(0, 200)}`); });
page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(`HTTP ${r.status()} ${r.url()}`); });

const results = [];
const check = (name, ok, detail = '') => { const line = `${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`; results.push(line); console.log(line); };
const code = () => page.evaluate(() => document.getElementById('codeDiv').textContent);
const blockTypes = () => page.evaluate(() => Blockly.getMainWorkspace().getAllBlocks(false).map(b => b.type));
const ready = () => page.waitForFunction(() => document.getElementById('codeDiv').textContent.includes('void loop'));
const blockCenter = (type, source = 'workspace') => page.evaluate(({ type, source }) => {
  const ws = source === 'flyout' ? Blockly.getMainWorkspace().getToolbox().getFlyout().getWorkspace() : Blockly.getMainWorkspace();
  const b = ws.getTopBlocks(false).find(x => x.type === type) || ws.getAllBlocks(false).find(x => x.type === type);
  const r = b.getSvgRoot().getBoundingClientRect();
  return { x: r.left + 30, y: r.top + 18 };
}, { type, source });
async function drag(from, to) {
  await page.mouse.move(from.x, from.y); await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + 20, { steps: 5 }); await page.mouse.move(to.x, to.y, { steps: 10 }); await page.mouse.up();
  await page.waitForTimeout(300);
}

await page.goto(`${origin}/index.html`);
await ready();
check('starts with setup, loop and a delay', (await code()).includes('delay(1000);'));
check('code is syntax highlighted', await page.evaluate(() => document.querySelectorAll('#codeDiv .token').length > 5));
check('browser version hides upload controls', await page.evaluate(() => getComputedStyle(document.getElementById('uploadButton')).display === 'none'));
check('undo is disabled before any change', await page.isDisabled('#undoButton'));

// Drag a block from a toolbox category
await page.locator('.blocklyToolboxCategory', { hasText: 'Math' }).first().click();
await page.waitForTimeout(300);
await drag(await blockCenter('math_map', 'flyout'), { x: 650, y: 700 });
check('drag math_map from the toolbox', (await blockTypes()).includes('math_map'));

// Undo / redo buttons
await page.click('#undoButton'); await page.waitForTimeout(200);
check('Undo removes the dragged block', !(await blockTypes()).includes('math_map'));
await page.click('#redoButton'); await page.waitForTimeout(200);
check('Redo brings it back', (await blockTypes()).includes('math_map'));

// Block search
await page.fill('#blockSearch', 'servo');
await page.waitForTimeout(400);
const found = await page.evaluate(() => Blockly.getMainWorkspace().getToolbox().getFlyout().getWorkspace().getTopBlocks(false).map(b => b.type));
check('search "servo" lists the servo blocks', found.length >= 3 && found.every(t => t.startsWith('servo_')), JSON.stringify(found));
await drag(await blockCenter('servo_write', 'flyout'), { x: 700, y: 560 });
check('drag a block out of the search results', (await blockTypes()).includes('servo_write'));
await page.fill('#blockSearch', 'qqqq'); await page.waitForTimeout(400);
check('search with no match shows a message', await page.evaluate(() => [...document.querySelectorAll('.blocklyFlyoutLabelText')].some(t => t.textContent.includes('No blocks match'))));
await page.fill('#blockSearch', 'temperature'); await page.waitForTimeout(400);
const tempBlocks = await page.evaluate(() => Blockly.getMainWorkspace().getToolbox().getFlyout().getWorkspace().getTopBlocks(false).map(b => b.type));
check('search "temperature" finds DHT, DS18B20 and LM35 blocks', ['sensor_dht', 'sensor_ds18b20', 'sensor_temperature_analog'].every(t => tempBlocks.includes(t)), JSON.stringify(tempBlocks));
await page.press('#blockSearch', 'Escape');

// New starter-kit sensor: drag "button is pressed" into an if block and check the code
await page.locator('.blocklyToolboxCategory', { hasText: 'Sensors' }).first().click();
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(shotDir, 'ui-sensors.png') });
await drag(await blockCenter('sensor_pir', 'flyout'), { x: 820, y: 640 });
check('drag the PIR motion sensor block', (await blockTypes()).includes('sensor_pir'));

// Create a variable with the (custom) dialog
await page.locator('.blocklyToolboxCategory', { hasText: 'Variables' }).first().click();
await page.waitForTimeout(300);
const button = await page.locator('.blocklyFlyoutButton').first().boundingBox();
await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
await page.waitForSelector('#customPromptDialog input');
await page.keyboard.type('motorSpeed');
await page.keyboard.press('Enter');
await page.waitForTimeout(200);
check('create a variable', await page.evaluate(() => Blockly.getMainWorkspace().getVariableMap().getAllVariables().some(v => v.getName() === 'motorSpeed')));
await page.keyboard.press('Escape');

// Board change keeps pins valid and uses the new board's pins
await page.evaluate(() => { const ws = Blockly.getMainWorkspace(); const b = ws.newBlock('sensor_light_value'); b.initSvg(); b.render(); b.moveBy(400, 80); b.setFieldValue('A5', 'PIN'); });
await page.selectOption('#boardSelector', 'mega');
const megaOptions = await page.evaluate(() => Blockly.getMainWorkspace().getAllBlocks(false).find(b => b.type === 'sensor_light_value').getField('PIN').getOptions(false).length);
check('board Mega offers 16 analog pins', megaOptions === 16, `(${megaOptions})`);
await page.evaluate(() => Blockly.getMainWorkspace().getAllBlocks(false).find(b => b.type === 'sensor_light_value').setFieldValue('A12', 'PIN'));
await page.selectOption('#boardSelector', 'uno');
const unoPin = await page.evaluate(() => Blockly.getMainWorkspace().getAllBlocks(false).find(b => b.type === 'sensor_light_value').getFieldValue('PIN'));
check('switching back to Uno replaces a Mega-only pin', unoPin === 'A0', unoPin);

// New servo blocks default to pin 9, not 0 (USB serial RX)
await page.evaluate(() => {
  const ws = Blockly.getMainWorkspace();
  const b = ws.newBlock('servo_attach'); b.initSvg(); b.render();
  ws.getTopBlocks(false).find(x => x.type === 'arduino_setup').getInput('SETUP').connection.connect(b.previousConnection);
});
const servoOk = await page.waitForFunction(() => document.getElementById('codeDiv').textContent.includes('.attach('), null, { timeout: 3000 }).then(() => true, () => false);
check('servo_attach defaults to pin 9', servoOk && (await code()).includes('.attach(9);'), (await code()).match(/\.attach\(\w*\)/)?.[0] || '');

// Delete key
await page.mouse.click(...Object.values(await blockCenter('math_map')));
await page.keyboard.press('Delete'); await page.waitForTimeout(200);
check('Delete key removes the selected block', !(await blockTypes()).includes('math_map'));

// Copy code
await page.click('#copyButton');
const clip = await page.evaluate(() => navigator.clipboard.readText());
check('Copy puts the code on the clipboard', clip === (await code()));

// Export .ino
await page.click('#exportButton');
await page.waitForSelector('#customPromptDialog input');
await page.fill('#customPromptDialog input', 'my robot');
const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
check('Export downloads my_robot.ino', download.suggestedFilename() === 'my_robot.ino' && fs.readFileSync(await download.path(), 'utf8').includes('void loop'), download.suggestedFilename());

// Save project (Ctrl+S)
await page.mouse.click(700, 300);
await page.keyboard.press('Control+s');
await page.waitForSelector('#customPromptDialog input');
const [saved] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
const savedJson = JSON.parse(fs.readFileSync(await saved.path(), 'utf8'));
check('Ctrl+S saves the project as JSON', saved.suggestedFilename() === 'my_project.json' && !!savedJson.blocks);

// Examples (asks before replacing)
await page.selectOption('#exampleSelector', 'obstacle_robot');
await page.waitForSelector('#customPromptDialog');
await page.click('#customPromptDialog .btn-primary');
await page.waitForTimeout(300);
const robotCode = await code();
check('Examples menu loads the obstacle robot', robotCode.includes('NewPing eyes(10, 11') && robotCode.includes('readUltrasonicDistance_eyes'));
check('Examples menu resets to its label', (await page.inputValue('#exampleSelector')) === '');

// Reload restores the last program
await page.reload();
await ready();
check('reload restores the last program', (await code()).includes('NewPing eyes'));
// The robot's long comment lines must scroll inside the code panel, not widen the page.
const widths = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, view: window.innerWidth, panelRight: document.querySelector('.side-panel').getBoundingClientRect().right }));
check('long code lines do not widen the page', widths.page <= widths.view && widths.panelRight <= widths.view + 1, JSON.stringify(widths));

// New asks first, Cancel keeps the program
await page.click('#newButton');
await page.waitForSelector('#customPromptDialog');
await page.click('#customPromptDialog .btn:not(.btn-primary)');
check('New > Cancel keeps the program', (await code()).includes('NewPing eyes'));
await page.click('#newButton');
await page.click('#customPromptDialog .btn-primary');
await page.waitForTimeout(200);
check('New > Start new resets the workspace', !(await code()).includes('NewPing') && (await code()).includes('delay(1000);'));

// Side panel: splitter and Serial Monitor tab
const before = await page.evaluate(() => document.querySelector('.side-panel').getBoundingClientRect().width);
const split = await page.locator('#splitter').boundingBox();
await page.mouse.move(split.x + 3, split.y + 200); await page.mouse.down();
await page.mouse.move(split.x - 200, split.y + 200, { steps: 8 }); await page.mouse.up();
const after = await page.evaluate(() => document.querySelector('.side-panel').getBoundingClientRect().width);
check('dragging the splitter widens the code panel', after > before + 150, `(${Math.round(before)} -> ${Math.round(after)}px)`);
await page.click('#serialTab');
check('Serial Monitor tab opens', await page.isVisible('#serialOutput') && !(await page.isVisible('#codeDiv')));
check('Serial Monitor can connect through Web Serial in Chromium', !(await page.isDisabled('#serialConnectButton')));
await page.screenshot({ path: path.join(shotDir, 'ui-serial.png') });
await page.click('#codeTab');
await page.screenshot({ path: path.join(shotDir, 'ui.png') });

// Narrow screen: panels stack and nothing overflows horizontally
await page.setViewportSize({ width: 800, height: 900 });
await page.waitForTimeout(300);
check('narrow window stacks the panels', await page.evaluate(() => getComputedStyle(document.querySelector('.workbench')).flexDirection === 'column' && document.documentElement.scrollWidth <= 800));
await page.screenshot({ path: path.join(shotDir, 'ui-narrow.png'), fullPage: true });

check('no page errors or missing files', errors.length === 0, errors.slice(0, 4).join(' | '));
await browser.close();
server.close();
process.exit(results.some(r => r.startsWith('FAIL')) ? 1 : 0);
