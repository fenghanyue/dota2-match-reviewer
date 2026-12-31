// Retain three raw pairs from a second run of the production-page comparison.
// Both versions must reproduce every archived observation for this match.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {createRequire} = require('node:module');
const {compileFunction} = require('node:vm');
const {PNG} = require('pngjs');

const source = fs.realpathSync(path.resolve(__dirname, '../../../scripts/compare-player-pixels.cjs'));
const project = path.resolve(path.dirname(source), '..');
const driver = require(source);
const record = path.resolve(__dirname, 'results/player-pixels.jsonl');
const scene = driver.scenes().find((s) => s.id === '9167618065');
const selected = [
  {mode: 'default', scale: 2, side: 'all'},
  {mode: 'all', scale: 4, side: 'rad'},
  {mode: 'all', scale: 8, side: 'dire'}
];
const name = (s) => [s.id, Math.round(s.time * 1000), s.mode, s.scale, s.side].join('-');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const keys = selected.map((row) => name({...scene, ...row}));

function observations() {
  const rows = fs
    .readFileSync(record, 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((s) => JSON.parse(s))
    .filter((s) => s.spec.id === scene.id);
  driver.summarize(rows, [scene]);
  return new Map(rows.map((row) => [name(row.spec), row]));
}

function inspect(dir, rows) {
  const result = [];
  for (const key of keys) {
    const row = rows.get(key);
    const pair = {spec: row.spec, browser: row.browser};
    for (const side of ['before', 'after']) {
      const file = key + '-' + side + '.png';
      const bytes = fs.readFileSync(path.join(dir, file));
      const {width, height, data} = PNG.sync.read(bytes);
      assert.equal(width, 786);
      assert.equal(height, 1704);
      const rgba = digest(data);
      assert.equal(rgba, row.screen[side], file);
      pair[side] = {file, width, height, bytes: bytes.length, png: digest(bytes), rgba};
    }
    result.push(pair);
  }
  return result;
}

async function collect(base, before, after, dir, rows) {
  // Use the very same local capture and compare functions without changing
  // the ordinary script's exports, schedules, timing or comparison options.
  const factory = compileFunction(
    fs.readFileSync(source, 'utf8') + '\nreturn {capture,compare};',
    ['__dirname', 'require', 'module'],
    {filename: source}
  );
  const {capture, compare} = factory(path.dirname(source), createRequire(source), {exports: {}});
  const previous = fs.realpathSync(base);
  assert.notEqual(previous, fs.realpathSync(project));
  const a = path.resolve(before, scene.id + '.json'),
    b = path.resolve(after, scene.id + '.json');
  const oldFile = digest(fs.readFileSync(a)),
    newFile = digest(fs.readFileSync(b));
  require('../../../scripts/build-player.cjs').ensure();
  const {chromium} = require('playwright');
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
    headless: true,
    args: ['--disable-dev-shm-usage']
  });
  const shots = [],
    pairs = new Map(),
    seen = new Set();
  try {
    console.error('Baseline', scene.id);
    await capture(browser, path.join(previous, 'web'), a, scene, (s) => shots.push(s));
    console.error('Branch', scene.id);
    await capture(browser, path.join(project, 'web'), b, scene, (current) => {
      const original = shots.shift();
      const result = {
        browser: browser.version(),
        oldFile,
        newFile,
        ...compare(original, current, (bytes) => PNG.sync.read(bytes))
      };
      driver.validate(result);
      const key = name(result.spec);
      assert.ok(!seen.has(key), key);
      seen.add(key);
      assert.deepEqual(result, rows.get(key), key);
      if (keys.includes(key)) pairs.set(key, [original.screen, current.screen]);
    });
    assert.equal(shots.length, 0);
    assert.equal(seen.size, 24);
    assert.equal(pairs.size, keys.length);
  } finally {
    await browser.close();
  }
  fs.mkdirSync(dir, {recursive: true});
  for (const [key, [a, b]] of pairs) {
    const left = path.join(dir, key + '-before.png');
    const right = path.join(dir, key + '-after.png');
    fs.writeFileSync(left, a, {flag: 'wx'});
    if (a.equals(b)) fs.linkSync(left, right);
    else fs.writeFileSync(right, b, {flag: 'wx'});
  }
  fs.writeFileSync(path.join(dir, 'pairs.json'), JSON.stringify(inspect(dir, rows), null, 2) + '\n', {flag: 'wx'});
}

async function main(args) {
  const rows = observations();
  if (args[0] === '--check') {
    const dir = path.resolve(args[1] || path.join(__dirname, 'results/player-images'));
    const result = inspect(dir, rows);
    assert.deepEqual(result, JSON.parse(fs.readFileSync(path.join(dir, 'pairs.json'), 'utf8')));
    console.log('Verified', result.length, 'PNG pairs and the recorded RGBA digests.');
    return;
  }
  assert.equal(args.length, 4, 'BASELINE BEFORE_DIR AFTER_DIR NEW_OUTPUT_DIR, or --check [DIR]');
  await collect(...args, rows);
}
main(process.argv.slice(2)).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
