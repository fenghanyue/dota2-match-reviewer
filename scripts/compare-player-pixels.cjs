// Use two real, locally served replay pages and the same dense fights as the
// playback benchmark. Node + Playwright + pngjs. No image or replay is saved
// to a successful report. A changed pixel, label or rectangle fails the run.
'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {once} = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {parseArgs} = require('node:util');
const root = path.resolve(__dirname, '..');
const viewport = {width: 393, height: 852};
const dpr = 2;
const digest = data => crypto.createHash('sha256').update(data).digest('hex');

function scenes() {
  const text = fs.readFileSync(path.join(__dirname, 'benchmark-battle-suite.sh'), 'utf8');
  const rows = Array.from(text.matchAll(/^(\d{10}) ([\d.]+) (\d+) (\d+)$/gm), m => ({
    id: m[1],
    time: Number(m[2]),
    focus: [Number(m[3]), Number(m[4])]
  }));
  assert.equal(rows.length, 5, 'Review the benchmark scenes before changing the pixel suite');
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
  for (const row of rows) {
    assert.ok(Number.isFinite(row.time) && row.time >= 0 && row.focus.every(n => n >= 0 && n <= 32768));
  }
  return rows;
}

function schedule(scene) {
  const rows = [];
  for (const mode of ['default', 'all']) {
    for (const scale of [1, 2, 4, 8]) {
      for (const side of ['all', 'rad', 'dire']) rows.push({...scene, mode, scale, side});
    }
  }
  return rows;
}

function difference(before, after) {
  if (before === null && after === null) return {pixels: 0, changed: 0, before: '', after: ''};
  assert.ok(before && after, 'Layer missing from one side');
  const {width, height} = before;
  assert.ok(Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0);
  assert.equal(width, after.width);
  assert.equal(height, after.height);
  const pixels = width * height;
  const a = before.data,
    b = after.data;
  assert.equal(a.length, pixels * 4);
  assert.equal(b.length, a.length);
  let changed = 0;
  for (let p = 0; p < a.length; p += 4) {
    if (a[p] !== b[p] || a[p + 1] !== b[p + 1] || a[p + 2] !== b[p + 2] || a[p + 3] !== b[p + 3]) changed++;
  }
  return {pixels, changed, before: digest(a), after: digest(b)};
}

function layoutDifference(a, b) {
  const before = a.map(r => JSON.stringify(r));
  const after = b.map(r => JSON.stringify(r));
  let changed = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (before[i] !== after[i]) changed++;
  return {elements: a.length, changed, before: digest(before.join('\n')), after: digest(after.join('\n'))};
}

function serve(web, file) {
  const mime = {
    js: 'text/javascript',
    html: 'text/html',
    css: 'text/css',
    json: 'application/json',
    svg: 'image/svg+xml'
  };
  return http.createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1').pathname;
    const target = url === '/data/replay.json' ? file : path.resolve(web, '.' + url);
    if (
      (target !== file && !target.startsWith(web + path.sep)) ||
      !fs.statSync(target, {throwIfNoEntry: false})?.isFile()
    ) {
      response.writeHead(404);
      response.end();
      return;
    }
    const ext = path.extname(target).slice(1);
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', mime[ext] || 'image/' + ext);
    const stream = fs.createReadStream(target);
    response.on('close', () => stream.destroy());
    stream.on('error', () => response.destroy());
    stream.pipe(response);
  });
}

// This function executes on the replay page with the public playback
// operations used by the existing WebView and desktop benchmarks.
function position({id, time, focus, mode, scale, side}) {
  if (String(data.id) !== id || !battle?.enhanced) throw Error('Unexpected replay ' + data.id);
  stop();
  if (mode === 'all') {
    for (const key of Object.keys(BattleIndex.groupKeys)) BattleIndex.select(battle.p, key, 'all');
    battle.p.layers.attacks = true;
  }
  setView(side);
  seek(time);
  if (zoom !== scale) setZoom(scale);
  if (scale > 1) {
    const [x, y] = pos(...focus);
    manualCamera = true;
    follow = false;
    panX = 0.5 - (x / 100) * zoom;
    panY = 0.5 - (y / 100) * zoom;
    renderMap();
  }
  if (detail || view !== side || zoom !== scale || seekTime !== time) throw Error('Camera or cursor drift');
  if (
    mode === 'all' &&
    (!battle.p.layers.attacks || Object.keys(BattleIndex.groupKeys).some(k => battle.p[k + 'Mode'] !== 'all'))
  ) {
    throw Error('Missing layer selection');
  }
}

// A fully opaque canvas can still hold smaller bitmaps from the previous
// zoom. Observe only the terrain's own context. Keep every draw and return
// value intact, and require each planned cell to have its new resolution.
function observeTiles() {
  const map = document.querySelector('#mapTiles');
  const ctx = map.getContext('2d');
  const clear = ctx.clearRect, draw = ctx.drawImage, widths = [];
  ctx.clearRect = function (...args) {
    const result = clear.apply(this, args);
    widths.length = 0;
    return result;
  };
  ctx.drawImage = function (...args) {
    const result = draw.apply(this, args);
    widths.push(args[0].width);
    return result;
  };
  Object.defineProperty(map, 'tileResolution', {
    value(scale) {
      const {cells, size} = MapTiles.plan(map.width, map.height, scale, panX, panY);
      if (!cells.length || widths.length !== cells.length || widths.some(width => width !== size)) return null;
      return {count: cells.length, width: size};
    }
  });
}

function ready(scale) {
  if (document.querySelectorAll('#roster button').length !== 10) return false;
  for (const img of document.images) if (img.src && (!img.complete || !img.naturalWidth)) return false;
  const map = document.querySelector('#mapTiles');
  if (scale === 1) return map.hidden;
  if (map.hidden || !map.width || !map.height || !map.tileResolution(scale)) return false;
  // The source tiles are opaque. A transparent hole is an outstanding tile,
  // even if the low-resolution background already looks complete.
  const colors = map.getContext('2d').getImageData(0, 0, map.width, map.height).data;
  for (let i = 3; i < colors.length; i += 4) if (colors[i] !== 255) return false;
  return true;
}

async function inspect() {
  await document.fonts.ready;
  await Promise.all(Array.from(document.images, img => (img.src ? img.decode() : null)));
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const boxes = [];
  for (const el of document.querySelectorAll('#phone, #phone *')) {
    const {x, y, width, height} = el.getBoundingClientRect();
    if (!width || !height || getComputedStyle(el).visibility === 'hidden') continue;
    const texts = Array.from(el.childNodes)
      .filter(n => n.nodeType === 3)
      .map(n => n.textContent);
    boxes.push([
      el.tagName,
      el.id,
      el.getAttribute('class'),
      el.getAttribute('data-pick'),
      el.getAttribute('aria-label'),
      el.getAttribute('src'),
      x,
      y,
      width,
      height,
      texts
    ]);
  }
  const terrain = document.querySelector('#mapTiles');
  return {
    boxes,
    labels: document.querySelectorAll('#battleLabels > *').length,
    pins: document.querySelectorAll('#dots button').length,
    raster: terrain.hidden ? null : terrain.tileResolution(zoom),
    combat: document.querySelector('#battleCanvas').toDataURL(),
    tiles: terrain.hidden ? null : terrain.toDataURL()
  };
}

function png(url) {
  if (url === null) return null;
  assert.ok(url.startsWith('data:image/png;base64,'));
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}

async function capture(browser, web, file, scene, receive) {
  const server = serve(web, file);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let page;
  try {
    page = await browser.newPage({viewport, deviceScaleFactor: dpr, isMobile: true, hasTouch: true});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(120000);
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/replay.html?t=' + scene.time, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => {
      const map = document.querySelector('.map-bg');
      return typeof data !== 'undefined' && data && map?.naturalWidth && document.querySelector('#roster button');
    });
    await page.evaluate(observeTiles);
    for (const spec of schedule(scene)) {
      await page.evaluate(position, spec);
      await page.waitForLoadState('networkidle');
      await page.waitForFunction(ready, spec.scale, {polling: 100});
      const {boxes, labels, pins, combat, tiles, raster} = await page.evaluate(inspect);
      const screen = await page.screenshot({type: 'png', scale: 'device'});
      assert.deepEqual(errors, []);
      assert.ok(boxes.length > 0 && Boolean(tiles) === spec.scale > 1);
      receive({spec, boxes, labels, pins, raster, screen, combat: png(combat), tiles: png(tiles)});
    }
  } finally {
    try {
      if (page) await page.close();
    } finally {
      server.close();
    }
  }
}

function compare(before, after, read) {
  assert.deepEqual(before.spec, after.spec);
  assert.deepEqual(before.raster, after.raster);
  const layout = layoutDifference(before.boxes, after.boxes);
  const layers = {};
  for (const name of ['screen', 'combat', 'tiles']) {
    const a = before[name] && read(before[name]);
    const b = after[name] && read(after[name]);
    if (name === 'screen') {
      assert.equal(a.width, viewport.width * dpr);
      assert.equal(a.height, viewport.height * dpr);
    }
    layers[name] = difference(a, b);
  }
  return {spec: before.spec, raster: before.raster, layout, labels: [before.labels, after.labels], pins: [before.pins, after.pins], ...layers};
}

function validate(row) {
  const {spec, screen, combat, tiles, layout, labels, pins} = row;
  const where = [spec.id, spec.mode, spec.scale, spec.side].join(' ');
  assert.equal(screen.pixels, viewport.width * viewport.height * dpr * dpr, where);
  assert.ok(layout.elements > 0 && combat.pixels > 0, where);
  assert.equal(tiles.pixels > 0, spec.scale > 1, where);
  if (spec.scale === 1) assert.equal(row.raster, null, where);
  else {
    for (const k of ['count', 'width']) {
      assert.ok(Number.isSafeInteger(row.raster?.[k]) && row.raster[k] > 0, where + ' missing tile ' + k);
    }
  }
  for (const [layer, data] of Object.entries({layout, screen, combat, tiles})) {
    if (layer === 'tiles' && spec.scale === 1) assert.equal(data.before, '');
    else assert.match(data.before, /^[a-f0-9]{64}$/, where);
    assert.equal(data.changed, 0, where + ' changed ' + layer);
    assert.equal(data.before, data.after, where + ' ' + layer);
  }
  for (const pair of [labels, pins]) {
    assert.equal(pair.length, 2, where);
    assert.ok(Number.isSafeInteger(pair[0]) && pair[0] >= 0, where);
    assert.equal(pair[0], pair[1], where);
  }
}

// Re-read any set of disjoint, completed shards. A game, camera, side, or
// settings mode omitted from the five-match suite makes verification fail.
function summarize(rows, selected = scenes()) {
  const keys = new Map(selected.flatMap(s => schedule(s)).map(s => [JSON.stringify(s), s]));
  const sums = new Map();
  const inputs = new Map();
  for (const row of rows) {
    const {spec} = row;
    assert.ok(keys.delete(JSON.stringify(spec)), 'Unexpected or duplicate camera ' + JSON.stringify(spec));
    assert.equal(row.browser, rows[0].browser);
    for (const sha of [row.oldFile, row.newFile]) assert.match(sha, /^[a-f0-9]{64}$/);
    const input = row.oldFile + row.newFile;
    if (!inputs.has(spec.id)) inputs.set(spec.id, input);
    assert.equal(inputs.get(spec.id), input, spec.id + ' input changed');
    validate(row);
    const key = spec.mode + '/' + spec.scale;
    if (!sums.has(key)) sums.set(key, {shots: 0, screen: 0, combat: 0, tiles: 0, boxes: 0, labels: 0, pins: 0});
    const total = sums.get(key);
    total.shots++;
    for (const layer of ['screen', 'combat', 'tiles']) total[layer] += row[layer].pixels;
    total.boxes += row.layout.elements;
    total.labels += row.labels[0];
    total.pins += row.pins[0];
  }
  assert.equal(keys.size, 0, 'Missing camera observations');
  return Object.fromEntries(sums);
}

function saveDifference(folder, a, b) {
  if (!folder) return;
  const {id, mode, scale, side} = a.spec;
  const out = path.join(folder, [id, mode, scale, side].join('-'));
  fs.mkdirSync(out, {recursive: true});
  for (const [version, shot] of [
    ['before', a],
    ['after', b]
  ]) {
    for (const name of ['screen', 'combat', 'tiles']) {
      if (shot[name]) fs.writeFileSync(path.join(out, version + '-' + name + '.png'), shot[name], {flag: 'wx'});
    }
    fs.writeFileSync(path.join(out, version + '-boxes.json'), JSON.stringify(shot.boxes), {flag: 'wx'});
  }
}

async function main(args) {
  const {positionals, values} = parseArgs({
    args,
    allowPositionals: true,
    options: {after: {type: 'string'}, match: {type: 'string'}, evidence: {type: 'string'}, read: {type: 'boolean'}}
  });
  if (values.read) {
    const rows = positionals.flatMap(p =>
      fs
        .readFileSync(p, 'utf8')
        .trim()
        .split('\n')
        .map(t => JSON.parse(t))
    );
    console.table(summarize(rows));
    return;
  }
  assert.equal(positionals.length, 3, 'BASELINE BEFORE_JSON_DIR OUT.jsonl [--after DIR] [--match ID] [--evidence DIR]');
  const [base, before, out] = positionals;
  const selected = scenes().filter(s => !values.match || s.id === values.match);
  assert.ok(selected.length > 0, 'Unknown match ID');
  assert.notEqual(fs.realpathSync(base), fs.realpathSync(root), 'Use the baseline checkout');
  require('./build-player.cjs').ensure();
  const {chromium} = require('playwright');
  const {PNG} = require('pngjs');
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
    headless: true,
    args: ['--disable-dev-shm-usage']
  });
  const rows = [];
  try {
    fs.writeFileSync(out, '', {flag: 'wx'});
    for (const scene of selected) {
      const name = scene.id + '.json';
      const a = path.resolve(before, name);
      const b = path.resolve(values.after || before, name);
      const meta = {
        browser: browser.version(),
        oldFile: digest(fs.readFileSync(a)),
        newFile: digest(fs.readFileSync(b))
      };
      const shots = [];
      console.log('Baseline', scene.id);
      await capture(browser, path.resolve(base, 'web'), a, scene, shot => shots.push(shot));
      console.log('Branch', scene.id);
      await capture(browser, path.resolve(root, 'web'), b, scene, shot => {
        const original = shots.shift();
        try {
          const row = {...meta, ...compare(original, shot, data => PNG.sync.read(data))};
          fs.appendFileSync(out, JSON.stringify(row) + '\n');
          rows.push(row);
          validate(row);
        } catch (error) {
          saveDifference(values.evidence, original, shot);
          throw error;
        }
      });
      assert.equal(shots.length, 0);
      console.log('MATCH', scene.id, schedule(scene).length, 'paired screenshots');
    }
    console.table(summarize(rows, selected));
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
module.exports = {difference, layoutDifference, observeTiles, scenes, schedule, summarize, validate};
