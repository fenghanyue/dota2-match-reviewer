// Measure the overhead of the optional profiler on the real replay page.
// Each invocation writes all raw timings. Compare on/off in alternating order
// in fresh Chromium documents, leaving the ordinary playback benchmark alone.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {once} = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');
const web = path.resolve(__dirname, '..', 'web');
const mime = {js: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', svg: 'image/svg+xml'};
const viewport = {width: 393, height: 852};
const samples = 180;
const digest = data => createHash('sha256').update(data).digest('hex');

function serve(file) {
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

// Run in the page, without Playwright IPC inside the timed segment.
// Force layout on each step. Match benchmark-battle.cjs's 80 warmup seeks
// and six seconds of fixed 30 Hz samples so neither side can skip work.
async function inspect({enabled, base, focus, scale, samples}) {
  const settled = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await settled();
  const readyMs = performance.now();
  if (ReplayProfile.enabled !== enabled) throw Error('Profiler startup switch mismatch');
  const startup = ReplayProfile.stop();
  const groups = Object.keys(BattleIndex.groupKeys);
  for (const key of groups) BattleIndex.select(battle.p, key, 'all');
  battle.p.layers.attacks = true;
  if (enabled) ReplayProfile.start();
  setView('all');
  selectHero(0);
  selectHero(null);
  for (const group of groups) {
    mapUI.settings(group);
    if (!document.querySelector('.mapChoices')) throw Error('Missing layer menu ' + group);
    Review.closeSheet();
  }
  const controls = ReplayProfile.stop();
  if (base < 0 || base + 6 > endTime()) throw Error('Choose a six-second interval in this replay');
  for (let i = 1; i <= 80; i++) {
    seek((i * 767.28) % endTime());
    void document.body.offsetWidth;
  }
  seek(base);
  setZoom(scale);
  const [x, y] = pos(...focus);
  manualCamera = true;
  follow = false;
  panX = 0.5 - (x / 100) * zoom;
  panY = 0.5 - (y / 100) * zoom;
  renderMap();
  await settled();
  if (
    zoom !== scale ||
    view !== 'all' ||
    detail ||
    !battle.p.layers.attacks ||
    groups.some(k => !battle.p[k] || battle.p[k + 'Mode'] !== 'all')
  ) {
    throw Error('The frame loop requires a fixed full-vision camera and all layers');
  }
  const frames = [];
  if (enabled) ReplayProfile.start();
  const start = performance.now();
  for (let i = 0; i < samples; i++) {
    const at = performance.now();
    seek(base + i / 30);
    void document.body.offsetWidth;
    frames.push(performance.now() - at);
  }
  const elapsedMs = performance.now() - start;
  const trace = ReplayProfile.stop();
  const output = ['#clock', '#decimal', '#rs', '#ds', '#roster', '#dots', '#battleLabels'].map(
    key => document.querySelector(key).textContent
  );
  return {
    id: String(data.id),
    readyMs,
    elapsedMs,
    frames,
    startup,
    controls,
    trace,
    output,
    roster: document.querySelectorAll('#roster button').length,
    layers: groups.length,
    active: [...battle.modules].sort()
  };
}
function catalog(report) {
  return report.active.concat(report.inactive).sort();
}
function validate(stats, enabled) {
  const {startup, controls, trace, frames} = stats;
  assert.equal(stats.roster, 10);
  assert.equal(stats.layers, 4);
  assert.equal(frames.length, samples);
  assert.ok(frames.every(n => Number.isFinite(n) && n >= 0) && stats.elapsedMs > 0);
  for (const report of [startup, controls, trace]) {
    assert.equal(new Set(report.modules.map(s => s.name)).size, report.modules.length);
    assert.equal(new Set(report.active.concat(report.inactive)).size, report.active.length + report.inactive.length);
    assert.deepEqual(catalog(report), catalog(startup), 'Source catalog changed during playback');
    if (!enabled) {
      assert.deepEqual(report.modules, []);
      assert.deepEqual(report.active, []);
      assert.equal(report.elapsedMs, 0);
      continue;
    }
    assert.ok(report.active.length && report.inactive.length && report.profiledMs > 0);
    assert.ok(Math.abs(report.modules.reduce((n, m) => n + m.share, 0) - 1) < 1e-9);
    const active = new Set(report.active);
    for (const {name, calls, events, selfMs, totalMs} of report.modules) {
      const owner = /^(?:hero|item|unit|event)\.([a-z0-9_]+)\./.exec(name);
      if (owner) assert.ok(active.has(owner[1]), name + ' missing from active sources');
      assert.ok(Number.isSafeInteger(calls) && calls > 0 && Number.isSafeInteger(events) && events >= 0, name);
      assert.ok(Number.isFinite(totalMs) && selfMs >= -1e-6 && selfMs <= totalMs + 1e-6, name);
    }
  }
  if (enabled) {
    const calls = (span, name, n) => assert.equal(span.modules.find(x => x.name === name)?.calls, n, name);
    for (const name of ['player.initialize', 'player.prepare', 'player.statuses', 'player.visibility', 'player.roster'])
      calls(startup, name, 1);
    calls(controls, 'view.layers', 4);
    calls(controls, 'view.selectHero', 2);
    for (const name of [
      'player.seek',
      'view.page',
      'view.timeline',
      'view.roster',
      'view.map',
      'view.camera',
      'view.canvas',
      'view.portraits',
      'view.pins',
      'view.buildings'
    ]) {
      calls(trace, name, samples);
    }
  }
}

function percentile(values, q) {
  return [...values].sort((a, b) => a - b)[Math.floor(q * values.length)];
}
function median(values) {
  const ordered = [...values].sort((a, b) => a - b);
  const mid = Math.floor(ordered.length / 2);
  return ordered.length % 2 ? ordered[mid] : (ordered[mid - 1] + ordered[mid]) / 2;
}
function summarize(rows) {
  const metrics = r => ({
    readyMs: r.readyMs,
    elapsedMs: r.elapsedMs,
    medianFrameMs: percentile(r.frames, 0.5),
    p95FrameMs: percentile(r.frames, 0.95)
  });
  const out = {};
  for (const on of [false, true]) {
    const trials = rows.filter(r => r.enabled === on).map(metrics);
    out[on ? 'on' : 'off'] = Object.fromEntries(Object.keys(trials[0]).map(k => [k, median(trials.map(t => t[k]))]));
  }
  out.percent = Object.fromEntries(Object.keys(out.off).map(k => [k, (out.on[k] / out.off[k] - 1) * 100]));
  return out;
}

// Group only exclusive time. A hero's nested view operation may run during
// another timed scope. Summing inclusive totals would count that time twice.
function byOwner(report) {
  const groups = {hero: 0, item: 0, unit: 0, event: 0, shared: 0};
  const owners = new Map();
  for (const {name, calls, events, selfMs, share} of report.modules) {
    const key = /^(hero|item|unit|event)\.([a-z0-9_]+)\./.exec(name);
    if (!key) {
      groups.shared += selfMs;
      continue;
    }
    const [, type, id] = key;
    groups[type] += selfMs;
    if (!owners.has(id)) owners.set(id, {type, id, calls: 0, events: 0, selfMs: 0, share: 0});
    const row = owners.get(id);
    row.calls += calls;
    row.events += events;
    row.selfMs += selfMs;
    row.share += share;
  }
  return {selfMs: groups, owners: [...owners.values()].sort((a, b) => b.selfMs - a.selfMs)};
}
function audit(rows) {
  assert.ok(rows.length >= 6 && rows.length % 2 === 0, 'Expected at least three complete on/off pairs');
  for (const [i, row] of rows.entries()) {
    assert.equal(row.round, 1 + Math.floor(i / 2));
    assert.equal(row.enabled, i % 4 === 1 || i % 4 === 2);
    validate(row, row.enabled);
    assert.deepEqual(catalog(row.startup), catalog(rows[0].startup), 'Source catalog changed between trials');
    for (const key of [
      'id',
      'hash',
      'signature',
      'sources',
      'zoom',
      'base',
      'focus',
      'viewport',
      'dpr',
      'chromiumVersion',
      'active'
    ]) {
      assert.deepEqual(row[key], rows[0][key], key);
    }
  }
  return {
    ...summarize(rows),
    rounds: rows
      .filter(r => r.enabled)
      .map(r => ({
        round: r.round,
        indexed: r.active.length,
        startup: byOwner(r.startup),
        controls: byOwner(r.controls),
        frames: byOwner(r.trace)
      }))
  };
}

async function main() {
  const [input, output, t, x, y, z = '4', n = '3'] = process.argv.slice(2);
  if (input === '--read' && output) {
    const rows = zlib.gunzipSync(fs.readFileSync(output)).toString('utf8').trim().split('\n').map(JSON.parse);
    console.log(JSON.stringify(audit(rows), null, 2));
    return;
  }
  const base = Number(t),
    focus = [Number(x), Number(y)],
    scale = Number(z),
    rounds = Number(n);
  if (
    !input ||
    !output?.endsWith('.jsonl.gz') ||
    !Number.isFinite(base) ||
    base < 0 ||
    focus.some(v => !Number.isFinite(v) || v < 0 || v > 32768) ||
    ![2, 4, 8].includes(scale) ||
    !Number.isInteger(rounds) ||
    rounds < 3
  ) {
    throw Error(
      'node scripts/profile-player.cjs replay.json result.jsonl.gz startSeconds worldX worldY [zoom=4] [rounds=3]'
    );
  }
  if (fs.existsSync(output)) throw Error('Choose a new output file');
  require('./build-player.cjs').ensure();
  const file = fs.realpathSync(input);
  const hash = digest(fs.readFileSync(file));
  const html = fs.readFileSync(path.join(web, 'replay.html'), 'utf8');
  const names = ['replay.html', ...Array.from(html.matchAll(/<script src="([a-z0-9.-]+\.js)"><\/script>/g), m => m[1])];
  const sources = Object.fromEntries(names.map(name => [name, digest(fs.readFileSync(path.join(web, name)))]));
  const server = serve(file);
  const {chromium} = require('playwright');
  const rows = [];
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.CHROME_BIN || process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args: ['--disable-dev-shm-usage', '--enable-precise-memory-info']
    });
    const address = 'http://127.0.0.1:' + server.address().port + '/replay.html?t=' + base;
    const chromiumVersion = browser.version();
    for (let i = 0; i < rounds; i++) {
      for (const enabled of i % 2 ? [true, false] : [false, true]) {
        const page = await browser.newPage({viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        try {
          await page.goto(address + (enabled ? '&profile=1' : ''), {waitUntil: 'domcontentloaded', timeout: 120000});
          await page.waitForFunction(
            () => typeof data !== 'undefined' && data && document.querySelector('#roster button'),
            null,
            {timeout: 120000}
          );
          const stats = await page.evaluate(inspect, {enabled, base, scale, focus, samples});
          assert.deepEqual(errors, []);
          validate(stats, enabled);
          const signature = digest(JSON.stringify(stats.output));
          delete stats.output;
          if (rows.length) {
            assert.equal(stats.id, rows[0].id);
            assert.equal(signature, rows[0].signature);
            assert.deepEqual(stats.active, rows[0].active);
          }
          const row = {
            round: i + 1,
            enabled,
            base,
            focus,
            zoom: scale,
            viewport,
            dpr: 2,
            chromiumVersion,
            hash,
            sources,
            signature,
            ...stats
          };
          rows.push(row);
          console.error(
            'round',
            row.round,
            enabled ? 'on' : 'off',
            'frames',
            samples,
            'elapsed',
            stats.elapsedMs.toFixed(1),
            'ms'
          );
        } finally {
          await page.close();
        }
      }
    }
    assert.equal(hash, digest(fs.readFileSync(file)));
    for (const name of names)
      assert.equal(sources[name], digest(fs.readFileSync(path.join(web, name))), name + ' changed during trial');
    audit(rows);
    fs.writeFileSync(output, zlib.gzipSync(rows.map(row => JSON.stringify(row) + '\n').join(''), {level: 9}), {flag: 'wx'});
    console.log(JSON.stringify(summarize(rows), null, 2));
  } finally {
    await browser?.close();
    server.close();
  }
}
if (require.main === module)
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
module.exports = {validate, summarize, byOwner, audit};
