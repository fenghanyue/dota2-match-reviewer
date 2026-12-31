// Compare the checks moved in d388f323 with its parent on the same player.
// The normal entry points, web bundles and assert library stay untouched.
// Only copies inside a temporary directory receive a recording wrapper.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {inspect} = require('node:util');
const {spawnSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {gzipSync, gunzipSync} = require('node:zlib');

const root = path.dirname(fs.realpathSync(path.resolve(__dirname, '../../../scripts')));
const archive = path.join(__dirname, 'results/player-assertions.json.gz');
const digest = (value) => createHash('sha256').update(value).digest('hex');
const sha = /^[0-9a-f]{64}$/;
const suites = {
  offline:
    'breakdown equipment gear-row library-ui replay-backpack replay-controls replay-cooldown report status-visibility stun-sources',
  real: 'breakdown equipment gear-row replay-backpack replay-controls replay-cooldown report status-visibility',
  special: 'stun-sources',
  combined: 'status-stacks status-visibility',
  later: 'library-ui',
  page: 'mobile-layout'
};
const fixtures = {real: '9165034472', special: '9165234123'};
const script = (name) => 'scripts/test-' + name + '.cjs';

function recorder() {
  const rows = [];
  process.once('exit', () => fs.writeFileSync(3, JSON.stringify(rows)));
  function record(name, fn, receiver, args) {
    const result = Reflect.apply(fn, receiver, args);
    const text = inspect(args, {depth: 16, maxArrayLength: null, maxStringLength: null, sorted: true});
    rows.push([name, digest(text)]);
    return result;
  }
  const methods = new Map();
  return new Proxy(assert, {
    apply: (target, receiver, args) => record('assert', target, receiver, args),
    get(target, key) {
      const fn = Reflect.get(target, key);
      if (typeof fn !== 'function' || typeof key !== 'string') return fn;
      if (!methods.has(key))
        methods.set(
          key,
          new Proxy(fn, {
            apply: (f, receiver, args) => record(key, f, receiver, args)
          })
        );
      return methods.get(key);
    }
  });
}

// The order of two newly saved bookmarks depends on Date.now(). Feed
// both sides the same two samples, covering ties and one tick apart.
function controlClipClock(source) {
  const calls = /^  review\.toggleClip\(.*$/gm;
  assert.equal(source.match(calls).length, 2);
  let position = 0;
  return source.replace(calls, (line) => {
    if (position++ === 0)
      return (
        `  ctx.savedNow = vm.runInContext("Date.now",ctx);
  vm.runInContext("Date.now = () => 1700000000000",ctx);
` + line
      );
    return (
      `  vm.runInContext("Date.now = () => " + (1700000000000 + Number(process.env.PLAYER_CLIP_INTERVAL)),ctx);
` +
      line +
      `
  vm.runInContext('Date.now = savedNow',ctx);
  delete ctx.savedNow;`
    );
  });
}

function verifyClipTrace(observed, tests) {
  const proof = JSON.parse(fs.readFileSync(path.join(__dirname, 'results/player-clip-clock.json'), 'utf8'));
  for (const stage of ['offline', 'later']) {
    assert.equal(observed[stage].length, 2);
    assert.match(observed[stage][0], sha);
    assert.equal(observed[stage][0], observed[stage][1], stage);
  }
  assert.deepEqual([observed.later[0], observed.offline[1]], proof.firstRun);
  const byTime = (stage) => new Map(tests[stage + '/library-ui'].map(([m, h, n]) => [m + '/' + h, n]));
  const before = byTime('later'),
    after = byTime('offline');
  for (const {original, updated} of proof.changedInputs) {
    const a = original.join('/'),
      b = updated.join('/');
    assert.ok(before.get(a) > 0 && after.get(b) > 0);
    before.set(a, before.get(a) - 1);
    after.set(b, after.get(b) - 1);
  }
  for (const key of new Set([...before.keys(), ...after.keys()]))
    assert.equal(before.get(key) || 0, after.get(key) || 0, key);
  assert.equal(proof.changedInputs.length, 4);
}

function instrumentPage(source) {
  const check = '  const check = (ok, message) => {';
  const done = "  result.id = 'passed';";
  for (const pattern of [check, done]) assert.equal(source.split(pattern).length, 2);
  return source
    .replace(check, '  const auditMessages=[];\n' + check + '\n    auditMessages.push(String(message));')
    .replace(
      done,
      `  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(auditMessages)));
  result.textContent += ' checks=' + auditMessages.length + ' sha=' + Array.from(new Uint8Array(hash), x=>x.toString(16).padStart(2,'0')).join('');
` + done
    );
}

function prepare(source, output) {
  const copy = (name) => {
    const file = path.join(output, name);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    let text = fs.readFileSync(path.join(source, name), 'utf8');
    if (name === script('mobile-layout')) text = instrumentPage(text);
    if (name === script('library-ui')) text = controlClipClock(text);
    // Route the assertion calls of copied files only. Each wrapper invokes
    // the real assert method before recording a successful check.
    fs.writeFileSync(
      file,
      text.replaceAll("require('node:assert/strict')", () => 'require(' + JSON.stringify(__filename) + ')')
    );
  };
  for (const key of ['data', 'status', 'controls', 'review'])
    copy('scripts/battle-tests/modules/player-' + key + '.json');
  copy('scripts/player-cases.cjs');
  for (const key of new Set(Object.values(suites).flatMap((s) => s.split(' ')))) copy(script(key));
  for (const group of ['heroes', 'items', 'units', 'events']) {
    const folder = 'battle/' + group;
    for (const id of fs.readdirSync(path.join(source, folder))) {
      const file = folder + '/' + id + '/player.cjs';
      if (fs.existsSync(path.join(source, file))) copy(file);
    }
  }
  for (const name of [
    'web',
    'samples',
    'scripts/build-player.cjs',
    'scripts/player-source.cjs',
    'scripts/catalog-7.42.json',
    'scripts/test-map-tiles.cjs'
  ]) {
    fs.symlinkSync(path.join(root, name), path.join(output, name));
  }
}

function observe(folder, name, inputs, stage) {
  const file = path.join(folder, script(name));
  const env = {
    ...process.env,
    PLAYER_ASSERTIONS_PROBE: __filename,
    PLAYER_CLIP_INTERVAL: stage === 'later' ? '1' : '0'
  };
  delete env.PLAYER_TEST_OWNERS;
  const result = spawnSync(process.execPath, [file, ...inputs], {
    cwd: folder,
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe', 'pipe'],
    maxBuffer: 4 * 1024 * 1024
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(name + '\n' + result.stdout + '\n' + result.stderr);
  if (name === 'mobile-layout') {
    const match = / checks=(\d+) sha=([0-9a-f]{64})/.exec(result.stdout);
    assert.ok(match, result.stdout);
    return {checks: Number(match[1]), sha256: match[2]};
  }
  const rows = JSON.parse(result.output[3]);
  assert.ok(rows.length, file);
  return rows;
}

function pair(a, b) {
  const rows = new Map();
  for (const [i, records] of [a, b].entries()) {
    for (const [method, hash] of records) {
      const key = method + ' ' + hash;
      if (!rows.has(key)) rows.set(key, [method, hash, 0, 0]);
      rows.get(key)[i + 2]++;
    }
  }
  return [...rows.keys()].sort().map((k) => rows.get(k));
}

function collect(old, regular, special) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'player-checks-'));
  try {
    const sides = [path.join(work, 'old'), path.join(work, 'new')];
    prepare(old, sides[0]);
    prepare(root, sides[1]);
    const inputs = {
      offline: [],
      later: [],
      real: [regular],
      special: [special],
      combined: [regular, special],
      page: [regular]
    };
    const hashes = {};
    for (const [k, id] of Object.entries(fixtures)) hashes[id] = digest(fs.readFileSync(inputs[k][0]));
    const tests = {},
      clipTrace = {};
    for (const [stage, group] of Object.entries(suites)) {
      for (const name of group.split(' ')) {
        const key = stage + '/' + name;
        console.error(key);
        const [a, b] = sides.map((dir) => observe(dir, name, inputs[stage], stage));
        if (name === 'library-ui') clipTrace[stage] = [a, b].map((rows) => digest(JSON.stringify(rows)));
        tests[key] = stage === 'page' ? [a, b] : pair(a, b);
      }
    }
    return {hashes, tests, clipTrace};
  } finally {
    fs.rmSync(work, {recursive: true, force: true});
  }
}

function verifyAssertions(value = JSON.parse(gunzipSync(fs.readFileSync(archive)))) {
  const expected = {
    9165034472: '774ff3b67333245b1d56b4eee0db0be546b1d0d7c16463bc7b0465a60469d2f9',
    9165234123: '9a863a2df6c7634fb836d2d3bc0ef4a4f01b8fd339662a1ff389b7d3438d26ff'
  };
  assert.deepEqual(value.hashes, expected);
  const pending = new Set(Object.keys(value.tests)),
    result = {};
  for (const [stage, group] of Object.entries(suites)) {
    const summary = (result[stage] = {runs: 0, before: 0, after: 0, added: 0});
    for (const name of group.split(' ')) {
      const key = stage + '/' + name;
      assert.ok(pending.delete(key), key);
      const checks = value.tests[key];
      assert.ok(checks.length, key);
      summary.runs++;
      if (stage === 'page') {
        assert.equal(checks.length, 2, key);
        assert.deepEqual(checks[0], checks[1], key);
        assert.match(checks[0].sha256, sha);
        assert.ok(Number.isSafeInteger(checks[0].checks) && checks[0].checks > 0);
        summary.before += checks[0].checks;
        summary.after += checks[1].checks;
        continue;
      }
      const seen = new Set();
      let retained = 0;
      for (const [method, hash, old, current] of checks) {
        assert.match(method, /^[a-zA-Z]+$/);
        assert.match(hash, sha);
        assert.ok(!seen.has(method + ' ' + hash), key);
        seen.add(method + ' ' + hash);
        assert.ok(Number.isSafeInteger(old) && Number.isSafeInteger(current));
        assert.ok(old >= 0 && current >= old && current > 0, key + ' ' + method + ' ' + hash);
        retained += old;
        summary.before += old;
        summary.after += current;
        summary.added += current - old;
      }
      assert.ok(retained > 0, key);
    }
  }
  assert.equal(pending.size, 0);
  verifyClipTrace(value.clipTrace, value.tests);
  return result;
}

function main() {
  const [old, regular, special, output] = process.argv.slice(2);
  if (!old) return console.log(verifyAssertions());
  assert.equal(process.argv.length, 6, 'Use old checkout, main sample, supplementary sample and output.gz');
  const value = collect(...[old, regular, special].map((x) => path.resolve(x)));
  console.log(verifyAssertions(value));
  fs.writeFileSync(output, gzipSync(JSON.stringify(value) + '\n', {level: 9}), {flag: 'wx'});
}

if (process.env.PLAYER_ASSERTIONS_PROBE === __filename) module.exports = recorder();
else if (require.main === module) main();
else module.exports = {verifyAssertions};
