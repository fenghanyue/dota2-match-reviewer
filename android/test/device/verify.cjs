// The historical ledger pins each archived instrumentation case and the
// order observed by a single replay, including checks run for every match.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {build, registrations} = require('./build.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const fixture = require('../../../scripts/fixtures/battle/scenes.json')[0];

function exercise(dir) {
  const rules = registrations();
  const plan = build(dir, rules);
  const bundled = JSON.parse(fs.readFileSync(path.join(dir, 'device-checks.json')));
  assert.deepEqual(JSON.parse(JSON.stringify(plan)), bundled);
  // Any expanded plan must retain the previously covered samples and order.
  const ledger = require('./baseline-13d3fb0.json');
  for (const phase of ['before', 'after']) {
    const checks = bundled[phase];
    let cursor = 0;
    for (const {match, label, file, sources} of ledger[phase]) {
      const equal = check => check.match === match && check.label === label && check.file === file;
      while (cursor < checks.length && !equal(checks[cursor])) cursor++;
      assert.ok(cursor < checks.length, JSON.stringify({phase, match, label}));
      const owners = checks[cursor++].owners;
      let i = 0;
      for (const owner of owners) if (sources[i] === owner) i++;
      assert.equal(i, sources.length, label);
    }
  }
  assert.ok(bundled.initial.length);
  const {run} = load(fixture);
  let count = 0;
  for (const check of [...bundled.before, ...bundled.after]) {
    if (!check.file) continue;
    const raw = fs.readFileSync(path.join(dir, check.file), 'utf8');
    const result = run(check.script + JSON.stringify(raw) + ')');
    assert.ok(result.startsWith('PASS ' + check.label), result);
    count++;
    if (Array.isArray(JSON.parse(raw))) {
      const truncated = JSON.stringify(JSON.parse(raw).slice(1));
      assert.match(run(check.script + JSON.stringify(truncated) + ')'), /^FAIL /);
    }
  }
  assert.ok(count >= 4);
  console.log('PASS', rules.length, 'device checks,', count, 'WebView fixture groups, archived order and truncation controls');
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'battle-device-'));
try {
  exercise(dir);
} finally {
  fs.rmSync(dir, {recursive: true, force: true});
}
