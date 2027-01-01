// node battle/heroes/weaver/history-checks.cjs v0.7.0-dir reviewed-dir
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {compare, expected} = require('../../../scripts/test-map-upgrade.cjs');

function exercise(before, after, slot, frames, changes) {
  const serialize = x => JSON.stringify(x);
  const digest = x => createHash('sha256').update(serialize(x)).digest('hex');
  const untouched = digest(before.frames), lamp = digest(before.ultChanges);
  assert.throws(() => compare(before, after), /frames content|ultChanges/);
  const projected = expected(before);
  assert.equal(untouched, digest(before.frames));
  assert.equal(lamp, digest(before.ultChanges));
  const times = compare(projected, after);
  assert.deepEqual(times, {frames:0, events:0, max:0});
  assert.equal(projected.frames.length, frames);
  const edits = [];
  for (const [f, actual] of projected.frames.entries()) {
    const original = before.frames[f];
    if (actual === original) continue;
    const changed = actual[2][slot];
    const fields = changed.flatMap((v,i) => v === original[2][slot][i] ? [] : [i]);
    assert.equal(fields.length, 1);
    const buttons = changed[fields[0]];
    const selected = buttons.filter(x => x[0].startsWith('weaver_time_lapse'));
    assert.equal(selected.length, 2);
    assert.equal(selected[0][2], selected[1][2]);
    edits.push([f,actual[0],fields[0],buttons.indexOf(selected[0]),buttons.indexOf(selected[1])]);
  }
  assert.equal(edits.length, changes);
  const [first,,field,a,b] = edits[0];
  // Use one unchanged frame and one changed frame. Corrupt each column on
  // a fresh copy so every mutation has to be caught independently.
  const excerpt = value => ({id:value.id, battle:{version:1}, creeps:{version:1}, frameDeltas:1,
    frames:[value.frames[first-1], value.frames[first]], ultChanges:value.ultChanges});
  const reference = excerpt(projected);
  const correct = excerpt(after);
  assert.deepEqual(compare(reference, correct), times);
  let negatives = 0;
  const reject = (change, pattern) => {
    const bad = structuredClone(correct);
    change(bad, bad.frames[1][2][slot][field]);
    assert.throws(() => compare(reference, bad), pattern);
    negatives++;
  };
  reject((d,x) => x[a][2] += 0.00001, /frames content 1/);
  reject((d,x) => x[b][2] -= 0.00001, /frames content 1/);
  reject((d,x) => [x[a], x[b]] = [x[b], x[a]], /frames content 1/);
  reject((d,x) => x[a][1]++, /frames content 1/);
  reject((d,x) => x[0][2] += 0.00001, /frames content 1/);
  reject(d => d.frames[1][0]++, /frames tick 1/);
  reject(d => d.frames[1][2][0] = null, /frames content 1/);
  reject(d => d.frames[0][2][slot] = null, /frames content 0/);
  reject(d => d.ultChanges[slot][0][0]++, /ultChanges/);
  if (before.id === '9169339888') {
    reject(d => d.ultChanges = before.ultChanges, /ultChanges/);
    reject(d => d.ultChanges[slot].find(x => x[0] === 71486)[0]++, /ultChanges/);
  }
  return {id:before.id, frames, changes, negatives, first:edits[0].slice(0,2),
    last:edits.at(-1).slice(0,2), digest:digest(edits), times};
}

if (require.main === module) {
  for (const [id,slot,frames,changes] of [
    ['9166909862',6,11028,308], ['9167069905',7,12446,796], ['9169339888',9,8410,581],
    ['9169799865',9,7963,56]
  ]) {
    const read = dir => JSON.parse(fs.readFileSync(path.join(dir, id + '.json')));
    console.log(JSON.stringify(exercise(read(process.argv[2]),read(process.argv[3]),slot,frames,changes)));
    global.gc?.();
  }
}
