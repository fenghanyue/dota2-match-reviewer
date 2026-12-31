#!/usr/bin/env node
// Run independently with fresh 7.42 exports and the pinned e56506a6 exports.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {checkHistory} = require('./history.cjs');
const reference = require('./history.json');

function check(id, fresh, legacy) {
  const read = dir => {
    const data = JSON.parse(fs.readFileSync(path.join(dir, id + '.json')));
    assert.equal(data.id, id);
    const {names, casts, hits} = data.battle;
    return {names, casts, hits};
  };
  const current = read(fresh), old = read(legacy);
  checkHistory(id, current, old);
  checkHistory(id, current, current);
  if (id !== '9166249995') return;
  const damage = current.hits.findIndex(r => current.names[r[1]] === 'gyrocopter_call_down');
  const other = current.hits.findIndex(r => current.names[r[1]] === 'dazzle_shadow_wave');
  assert(damage >= 0 && other >= 0);
  const failures = [
    p => p.casts[383][23]++,             // actor reference
    p => p.names[p.casts[383][23]] += '_wrong',
    p => p.casts[383][20]++,             // item stat, never a name
    p => p.casts[383][5]++,              // source handle
    p => p.casts[383][8]++,              // server tick
    p => p.casts[383][4] ^= 1,           // visibility
    p => p.hits[damage][0]++,            // exact time
    p => p.hits[damage][1]++,            // ability reference
    p => p.hits[damage][2]++,            // actor
    p => p.hits[damage][3]++,            // target
    p => p.hits[damage][5]++,            // impact point
    p => p.hits[other][9]++,             // unrelated historical row
    p => p.hits.splice(other, 1),
    p => p.hits.push(p.hits[other]),
    p => { [p.hits[0], p.hits[1]] = [p.hits[1], p.hits[0]]; },
  ];
  for (const change of failures) {
    const altered = structuredClone(current);
    change(altered);
    assert.throws(() => checkHistory(id, altered, old), assert.AssertionError);
    assert.throws(() => checkHistory(id, altered, current), assert.AssertionError);
  }
  const altered = structuredClone(old);
  altered.casts[383][23]++;
  assert.throws(() => checkHistory(id, current, altered), assert.AssertionError);
  console.log('PASS', 2 * failures.length + 1, 'changed event tables rejected');
}

function main([fresh, legacy, id]) {
  assert(fresh && legacy, 'pass current and legacy Gyrocopter export directories');
  if (id) {
    assert(Object.hasOwn(reference, id));
    check(id, fresh, legacy);
    console.log('PASS', id);
    return;
  }
  assert.equal(Object.keys(reference).length, 7);
  for (const match of Object.keys(reference)) {
    const child = spawnSync(process.execPath, [__filename, fresh, legacy, match], {stdio:'inherit'});
    if (child.error) throw child.error;
    assert.equal(child.status, 0, match);
  }
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {check};
