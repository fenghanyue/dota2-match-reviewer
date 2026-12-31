// The 7.42 Gyrocopter fixtures predate several other sources' event exports.
// Keep the historical comparison outcome AND pin both ordered event tables.
// Every Gyrocopter row must still agree after resolving its dictionary keys.
'use strict';
const assert = require('node:assert/strict');
const {isDeepStrictEqual} = require('node:util');
const {createHash} = require('node:crypto');
const expected = require('./history.json');
const skills = new Set(require('./manifest.json').skills);

function fingerprint(pack) {
  return createHash('sha256').update(JSON.stringify([pack.names, pack.casts, pack.hits])).digest('hex');
}

function difference(first, second) {
  const remaining = new Map(), result = new Map();
  for (const row of second) {
    const key = JSON.stringify(row);
    remaining.set(key, (remaining.get(key) || 0) + 1);
  }
  for (const row of first) {
    const key = JSON.stringify(row);
    const count = remaining.get(key);
    if (count) remaining.set(key, count - 1);
    else result.set(row[1], (result.get(row[1]) || 0) + 1);
  }
  return Object.fromEntries([...result].sort(([a], [b]) => a.localeCompare(b)));
}

function actorNames(rows, names) {
  return rows.map(row => {
    if (row.length !== 25) return row;
    // casts[23] is the acting unit name. casts[20] remains the item stat.
    const result = row.slice();
    assert.equal(typeof names[row[23]], 'string');
    result[23] = names[row[23]];
    return result;
  });
}

function checkHistory(id, current, old) {
  const source = expected[id];
  const pinned = source && source.tables.e56506a6 === fingerprint(old);
  // Preserve the original one-column projection and its exact equality check.
  const n = (rows, dict, col) => rows?.map(r => r.map((v,i) => i === col ? dict[v] : v));
  for (const key of ['casts', 'hits']) {
    const original = n(old[key], old.names, 1);
    const actual = n(current[key], current.names, 1);
    if (!pinned || source[key].originalComparison) {
      assert.deepEqual(actual, original, id + ' original ' + key);
    }
    const left = key === 'casts' ? actorNames(original, old.names) : original;
    const right = key === 'casts' ? actorNames(actual, current.names) : actual;
    if (!pinned) {
      assert.deepEqual(right, left, id + ' named ' + key);
      continue;
    }
    const historic = left.filter(row => skills.has(row[1]));
    const latest = right.filter(row => skills.has(row[1]));
    assert(historic.length > 0);
    assert.deepEqual(latest, historic, id + ' Gyrocopter ' + key);
    assert.deepEqual({
      e56506a6:left.length,
      '13d3fb0':right.length,
      gyrocopter:historic.length,
      originalComparison:isDeepStrictEqual(actual, original),
      actorNamesResolved:isDeepStrictEqual(right, left),
      onlyHistorical:difference(left, right),
      only13d3fb0:difference(right, left)
    }, source[key], id + ' complete historical ' + key);
  }
  if (pinned) {
    // The counts above identify the historical changes. This final digest
    // also checks the order, every numeric cell, and both reference columns.
    assert.equal(fingerprint(current), source.tables['13d3fb0'], id + ' event tables');
  }
}

module.exports = {checkHistory};
