// A private explanation may pass while the public byte comparison fails.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execute} = require('./execute.cjs');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'battle-comparison-'));
try {
  const make = name => fs.mkdtempSync(path.join(root, name));
  const options = {root, out:make('results'), baseline:make('before'), replays:make('after')};
  const id = '1234567890';
  const before = path.join(options.baseline, id + '.json');
  const after = path.join(options.replays, id + '.json');
  const record = v => JSON.stringify({id, v});
  const expected = 'expect.cjs';
  fs.writeFileSync(path.join(root, expected), `
    const [a, b] = process.argv.slice(2).map(file => JSON.parse(require('fs').readFileSync(file)));
    require('assert/strict').deepEqual([a.v,b.v], [1,2]);
    console.log('evidence');
  `);
  let serial = 0;
  const check = (script = 'byte-comparison') => execute({
    key:'task-' + serial++, script, stage:'bytes', ids:[id], old:[]
  }, options, {});
  fs.writeFileSync(before, record(1));
  assert.deepEqual(check(expected).missing, [after]);
  fs.writeFileSync(after, record(1));
  assert.equal(check().status, 'passed');
  fs.writeFileSync(after, record(2));
  const changed = check();
  assert.equal(changed.status, 'failed');
  assert.notEqual(changed.before, changed.after);
  assert.equal(check(expected).status, 'passed');
  assert.deepEqual(check(), changed);
  fs.writeFileSync(after, record(3));
  assert.equal(check(expected).status, 'failed');
  fs.writeFileSync(before, JSON.stringify({id:'9876543210',v:1}));
  assert.throws(() => check(expected), /wrong replay/);
  fs.unlinkSync(before);
  assert.deepEqual(check(expected).missing, [before]);
  console.log('PASS strict raw comparison, independent proof, malformed, missing and altered pairs');
} finally {
  fs.rmSync(root, {recursive:true, force:true});
}
