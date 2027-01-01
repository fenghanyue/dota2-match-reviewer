// Example (paths are directories):
// node replay.cjs baseline player before after output
// The two extra controls are created inside a fresh output directory.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {check, read} = require('./verify.cjs');

const args = process.argv.slice(2);
assert.equal(args.length, 5, 'Expected baseline, player, before, after and a fresh output directory');
const [old, app, beforeDir, afterDir, target] = args.map((x) => path.resolve(x));
for (const dir of [old, app, beforeDir, afterDir]) {
  assert.ok(fs.statSync(dir).isDirectory());
  assert.ok(!target.startsWith(dir + path.sep));
}
assert.ok(!fs.existsSync(target));
fs.mkdirSync(target);
const release = path.join(target, 'release'),
  reference = path.join(target, 'reference');
require('./restore.cjs').make(app, release);
require('./reference.cjs').make(old, reference);
for (const stage of ['page', 'witness']) {
  for (const [mode, candidate] of Object.entries({repaired: app, old, current: release, reference})) {
    const source = path.join(__dirname, stage + '.cjs');
    const input = path.join(mode === 'old' ? beforeDir : afterDir, '9168709901.json');
    const execution = spawnSync(
      process.execPath,
      ['--max-old-space-size=680', '--max-semi-space-size=12', source, mode, candidate, app, input, target],
      {stdio: 'inherit', cwd: target}
    );
    if (execution.error) throw execution.error;
    assert.equal(execution.status, 0);
  }
}
console.log(JSON.stringify(check(read(target))));
