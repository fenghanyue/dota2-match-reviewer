'use strict';
const assert = require('node:assert/strict');
const {collect, declared} = require('./battle-record-coverage.cjs');
const rows = [];
collect({
  names: ['a', 'b', 'c'], casts: [[5, 1, 7]], hits: [[7, 2]], links: [[1, 1, 0, 0, 0, 0, 0, 0, 1]],
  flights: [[2, 3, 0, 1, 0, 1, 0], [2, 3, -1, 1, 2, 1, 0], [2, 3, -1, 1, 0, 0, -1]],
  innates: [[100, 200, 3, 4, 5, 0, 2, 1, 0]],
  regions: [[2, 3, 0]], moves: [[3, 4, 0]], channels: [[3, 4, 0]],
  connections: [[3, 4, 0]], phases: [[0, 1, 2, 0]], replicas: [[0, 1, 2, 3, 4, 5, 6, 2]]
}, (key, field) => rows.push([key, field]));
assert.deepEqual(rows, [
  ['b', 'casts'], ['c', 'hits'], ['a', 'flights'], ['b', 'flights'], [undefined, 'flights'],
  ['b', 'links'], ['a', 'phases'], ['c', 'replicas'], ['a', 'innates'], ['b', 'regions'], ['b', 'moves'],
  ['b', 'channels'], ['b', 'connections']
]);

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'record-sources-'));
try {
  const shared = 'special_bonus_shared', observed = 'special_bonus_observed', unique = 'special_bonus_unique_source';
  function write(id, events) {
    const file = path.join(tmp, 'heroes', id, 'manifest.json');
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file, JSON.stringify({id, skills:[], talents:[shared, observed, ...id === 'first' ? [unique] : []],
      eventTalents: events}));
  }
  write('first', [observed, unique]);
  write('second', []);
  const ids = declared(tmp);
  assert.equal(ids.get(observed), 'first');
  assert.equal(ids.get(unique), 'first');
  assert.equal(ids.has(shared), false);
  const owners = [];
  collect({names:[observed], hits:[[0,0],[70,0]]}, key => owners.push(ids.get(key)));
  assert.deepEqual(owners, ['first','first']);
  write('second', [observed]);
  assert.throws(() => declared(tmp), /duplicate source key/);
  write('second', [shared, shared]);
  assert.throws(() => declared(tmp), /duplicate event key/);
  write('second', ['not_a_talent']);
  assert.throws(() => declared(tmp), /special_bonus/);
  const invalid = path.join(tmp, 'heroes/second/manifest.json');
  fs.writeFileSync(invalid, JSON.stringify({id:'second', skills:[], talents:[unique, unique]}));
  assert.throws(() => declared(tmp), /duplicate unique talent/);
  fs.writeFileSync(invalid, JSON.stringify({id:'second', skills:[observed]}));
  assert.throws(() => declared(tmp), /duplicate source key/);
  console.log('PASS distinct event owners, repeated hits and conflicting talent declarations');
} finally {
  fs.rmSync(tmp, {recursive:true, force:true});
}
