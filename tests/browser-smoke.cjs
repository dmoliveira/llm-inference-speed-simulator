const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {createServer} = require('node:http');
const {mkdtemp, readFile, rm} = require('node:fs/promises');
const {tmpdir} = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const types = {'.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp'};
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep)) throw Error('Invalid path');
    const contents = await readFile(file);
    res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream'});
    res.end(contents);
  } catch { res.writeHead(404); res.end(); }
});
async function until(fn, label) {
  for (let i = 0; i < 100; i++) {
    try { const value = await fn(); if (value) return value; } catch {}
    await sleep(100);
  }
  throw Error('Timed out: ' + label);
}
async function main() {
  const profile = await mkdtemp(path.join(tmpdir(), 'tokenspeed-chrome-'));
  let browser, ws;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    browser = spawn(chrome, ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
      '--remote-debugging-port=0','--user-data-dir=' + profile,'about:blank'], {stdio:'ignore'});
    let spawnError;
    browser.on('error', error => { spawnError = error; });
    const port = await until(async () => {
      if (spawnError) throw spawnError;
      return (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
    }, 'Chrome startup');
    const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    ws = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    let id = 0;
    const pending = new Map();
    const errors = [];
    ws.onmessage = event => {
      const msg = JSON.parse(event.data);
      if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.text);
      if (msg.id && pending.has(msg.id)) {
        const {resolve, reject} = pending.get(msg.id); pending.delete(msg.id);
        if (msg.error) reject(Error(msg.error.message)); else resolve(msg.result);
      }
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const requestId = ++id; pending.set(requestId, {resolve,reject});
      ws.send(JSON.stringify({id:requestId, method, params}));
    });
    const evaluate = async expression => {
      const result = await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});
      if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
      return result.result.value;
    };
    await send('Runtime.enable');
    await send('Page.enable');
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    await send('Emulation.setDeviceMetricsOverride', {width:1440,height:1000,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate', {url});
    await until(() => evaluate("document.querySelectorAll('.chart-row').length === 7"), 'hardware chart');
    assert.ok(await evaluate("document.getElementById('play').getBoundingClientRect().bottom <= innerHeight"), 'Playback visible without scrolling on desktop');
    assert.equal(await evaluate("document.querySelectorAll('.lane').length"), 6);
    assert.equal(await evaluate("Array.from(document.querySelectorAll('.lane-head strong')).map(x=>x.textContent).join(',')"), '15 tok/s,30 tok/s,60 tok/s,90 tok/s,120 tok/s,240 tok/s');
    assert.equal(await evaluate("document.getElementById('calc-chip').value"), 'M5 Max');
    if (process.env.SCREENSHOT_PATH) {
      const shot = await send('Page.captureScreenshot', {format:'png'});
      await require('node:fs/promises').writeFile(process.env.SCREENSHOT_PATH, Buffer.from(shot.data, 'base64'));
    }
    await evaluate("document.getElementById('play').click()");
    await sleep(160);
    assert.equal(await evaluate("document.getElementById('sim-status').textContent"), 'Streaming');
    await evaluate("document.getElementById('play').click()");
    assert.equal(await evaluate("document.getElementById('sim-status').textContent"), 'Paused');
    await evaluate("document.getElementById('play').click()");
    await evaluate("document.getElementById('reset').click()");
    assert.equal(await evaluate("document.getElementById('sim-status').textContent"), 'Ready');
    await evaluate("document.querySelector('.remove').click()");
    assert.equal(await evaluate("document.querySelectorAll('.lane').length"), 5);
    await evaluate("document.getElementById('add-lane').click()");
    assert.equal(await evaluate("document.querySelectorAll('.lane').length"), 6);
    for (const mode of ['prose','math','code','mixed','json']) {
      await evaluate("document.getElementById('text-mode').value=" + JSON.stringify(mode) + ";document.getElementById('text-mode').dispatchEvent(new Event('change'))");
      assert.ok((await evaluate("document.querySelector('.lane-output').textContent")).length > 100);
    }
    await evaluate("document.getElementById('lane-view').value='2';document.getElementById('lane-view').dispatchEvent(new Event('change'))");
    assert.equal(await evaluate("document.querySelectorAll('.lane:not([hidden])').length"), 1);
    await evaluate("document.getElementById('lane-view').value='all';document.getElementById('lane-view').dispatchEvent(new Event('change'))");
    await evaluate("document.getElementById('text-mode').value='custom';document.getElementById('text-mode').dispatchEvent(new Event('change'));document.getElementById('custom-text').value='Hello';document.getElementById('custom-text').dispatchEvent(new Event('input'));document.getElementById('play').click()");
    await until(() => evaluate("document.getElementById('sim-status').textContent === 'Complete'"), 'custom stream completion');
    assert.equal(await evaluate("document.querySelector('.lane-output').textContent"), 'Hello');
    await evaluate("document.getElementById('all-speeds').click()");
    assert.equal(await evaluate("document.querySelectorAll('.lane').length"), 6);
    await evaluate("document.querySelector('.remove').click();document.querySelector('.remove').click();document.querySelector('.remove').click();document.querySelector('.remove').click();document.querySelector('.remove').click();document.querySelector('.speed-control input[type=number]').value=500;document.querySelector('.speed-control input[type=number]').dispatchEvent(new Event('change'));document.getElementById('custom-text').value='Scrolling test text. '.repeat(300);document.getElementById('custom-text').dispatchEvent(new Event('input'));document.getElementById('play').click()");
    await sleep(600);
    assert.equal(await evaluate("document.querySelector('.lane-output').scrollTop > 0"), true);
    await evaluate("document.getElementById('reset').click();document.getElementById('all-speeds').click()");
    await evaluate("document.getElementById('spec-enabled').click()");
    assert.equal(await evaluate("document.getElementById('spec-fields').hidden"), false);
    await evaluate("document.getElementById('chip-tier').value='Max';document.getElementById('chip-tier').dispatchEvent(new Event('input'))");
    assert.equal(await evaluate("document.querySelectorAll('.chart-row').length"), 5);
    await evaluate("Array.from(document.querySelectorAll('.chart-row')).find(x=>x.textContent.includes('M4 Max')).click()");
    assert.equal(await evaluate("document.getElementById('calc-bandwidth').value"), '546');
    await evaluate("document.getElementById('calc-memory').value=1;document.getElementById('calc-memory').dispatchEvent(new Event('input'))");
    assert.match(await evaluate("document.getElementById('calc-fit').textContent"), /Exceeds/);
    await evaluate("document.getElementById('task-tokens').value=300;document.getElementById('task-tokens').dispatchEvent(new Event('input'))");
    assert.match(await evaluate("document.getElementById('duration-list').textContent"), /10s/);
    await send('Emulation.setDeviceMetricsOverride', {width:390,height:844,deviceScaleFactor:1,mobile:true});
    await send('Page.navigate', {url:url + '?mobile'});
    await until(() => evaluate("location.search === '?mobile' && document.querySelectorAll('.chart-row').length === 7"), 'mobile startup');
    assert.equal(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), true);
    assert.ok(await evaluate("document.getElementById('play').getBoundingClientRect().bottom <= innerHeight"), 'Playback visible without scrolling on mobile');
    assert.equal(await evaluate("document.getElementById('stream-settings').open"), false);
    assert.ok(await evaluate("document.querySelectorAll('.lane')[0].offsetTop === document.querySelectorAll('.lane')[1].offsetTop"), 'Mobile streams are side by side');
    assert.deepEqual(errors, []);
    console.log('Browser smoke checks passed');
  } finally {
    if (ws) ws.close();
    if (browser) browser.kill();
    server.close();
    await sleep(250);
    await rm(profile, {recursive:true,force:true,maxRetries:5,retryDelay:100});
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
