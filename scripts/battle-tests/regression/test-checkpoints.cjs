'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const {write} = require('../parts/store.cjs');
const {run, fields} = require('./checkpoints.cjs');

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'replay-check-'));
try {
  const pair = {id:'1', group:'units', hash:'export'};
  for (const side of ['left','right']) {
    pair[side] = {path:path.join(folder, side), source:side};
    fs.mkdirSync(pair[side].path);
  }
  const data = Object.fromEntries(fields.map(name => [name,new Map()]));
  Object.assign(data, {views:[['1', 'build', 4]], samples:[['1']], errors:[]});
  const key = {schema:1, id:'1', group:'units', full:false, boundary:true, export:'export'};
  function save(side) {
    write(pair[side].path, {...key, source:side}, data, {});
  }
  data.rows.set('x', {count:2});
  data.rows.set('y', {count:1});
  save('left');
  save('right');
  assert.deepEqual(run([pair]).matches[0].differences, []);
  assert.throws(() => run([pair,pair]), /duplicate match/);
  // Identical grand total, two different attributions.
  data.rows.set('x', {count:1});
  data.rows.set('y', {count:2});
  save('right');
  assert.deepEqual(run([pair]).matches[0].differences, ['rows']);
  delete data.proofs;
  save('right');
  assert.throws(() => run([pair]), /missing accumulator/);
} finally {
  fs.rmSync(folder, {recursive:true, force:true});
}
console.log('PASS per-game evidence, balanced changes, dropped category and duplicate input');

const {compare} = require('./compare-example.cjs');
const input = Buffer.from('{"id":"123","n":2}');
const verify = (record, read) => ({id:record.id, n:read(record)});
const a = record => ++record.n;
const b = record => record.n + 1;
const proof = compare('fixture', input, input, verify, a, b);
assert.equal(proof.baselineHash, proof.exportedHash);
assert.equal(proof.observations.n, 3);
assert.throws(() => compare('fixture', input, Buffer.from('other'), verify, a, b), /inputs differ/);
assert.throws(() => compare('fixture', input, input, verify, a, () => 4), /discrepancy/);
assert.throws(() => compare('fixture', input, input, () => ({id:'321'}), a, b), /incorrect match/);
console.log('PASS independent player inputs and source-only evidence comparison');
