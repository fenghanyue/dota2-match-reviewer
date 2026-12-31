// 9165559999. Six copied casts, including the final three without recorded hit rows.
// The skill belongs to Mars. The acting entity is Morphling in slot 3,
// m_iPlayerID is 6, and the damage owner in hits[11] is slot 3.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const spear = 'mars_spear';
const expected = {
  casts: [
    [1442233, spear, 3, -1, 15, 8914336, 8553274, 0, 49692, 4, 0, 5, 6, 18862, 8117, 49682, 0, 0, 0, 1442233],
    [1669367, spear, 3, -1, 15, 8914336, 8210677, 0, 56506, 4, 0, 5, 6, 13951, 12902, 56496, 0, 0, 0, 1669367],
    [1682300, spear, 3, -1, 5, 8914336, 15304719, 0, 56894, 4, 0, 5, 6, 13992, 12042, 56888, 0, 0, 0, 1682300],
    [1904767, spear, 3, -1, 15, 8914336, 5736640, 0, 63568, 4, 0, 5, 6, 14580, 14453, 63558, 0, 0, 0, 1904767],
    [2741734, spear, 3, -1, 15, 8914336, 6325852, 0, 88774, 4, 4, 5, 6, 11638, 10114, 88768, 0, 0, 0, 2741734],
    [2765434, spear, 3, -1, 5, 8914336, 5245414, 0, 89486, 4, 4, 5, 6, 12097, 10285, 89478, 0, 0, 0, 2765434],
  ],
  hits: [
    [1442233, spear, 3, 8, 15, 18907, 8145, 49692, 11125125, 223, 0, 3, 512, -1],
    [1442733, spear, 3, 5, 15, 19348, 8780, 49706, 11535846, 219, 0, 3, 512, -1],
    [1669667, spear, 3, 9, 15, 14520, 12808, 56514, 10453415, 188, 0, 3, 512, -1],
    [1682867, spear, 3, 5, 15, 14883, 12250, 56910, 11535846, 211, 0, 3, 512, -1],
    [1682967, spear, 3, 7, 15, 14969, 12499, 56914, 10453347, 214, 0, 3, 512, -1],
  ]
};

function read(data) {
  assert.equal(data.id, '9165559999');
  assert.equal(data.heroNames[3], 'morphling');
  assert.equal(data.heroNames[8], 'mars');
  const {names, casts, hits} = data.battle;
  const copied = rows => rows.filter(r => r[2] !== 8 && names[r[1]] === spear)
    .map(r => [r[0], names[r[1]], ...r.slice(2)]);
  return {casts:copied(casts), hits:copied(hits)};
}

function check(data, prior) {
  const verify = rows => assert.deepEqual(rows, expected);
  const current = read(data);
  verify(current);
  verify(read(prior));
  for (const [field, column, wrong] of [
    ['casts', 2, 8], ['casts', 4, 5], ['casts', 5, 8553274], ['casts', 6, 8210677],
    ['casts', 12, 3], ['hits', 0, 1442234], ['hits', 2, 8], ['hits', 3, 3],
    ['hits', 8, 8914336], ['hits', 9, 0], ['hits', 11, 8], ['hits', 13, 0]
  ]) {
    const bad = structuredClone(current);
    bad[field][0][column] = wrong;
    assert.throws(() => verify(bad), assert.AssertionError);
  }
  assert.throws(() => verify({...current, casts:current.casts.slice(0,-1)}), assert.AssertionError);
  assert.throws(() => verify({...current, hits:[...current.hits, current.hits[0]]}), assert.AssertionError);
}

if (require.main === module) {
  const [file, prior] = process.argv.slice(2);
  assert(file && prior, 'pass the new and old 9165559999 JSON files');
  check(JSON.parse(fs.readFileSync(file)), JSON.parse(fs.readFileSync(prior)));
  console.log('PASS 9165559999 six Morphling casts, five spear hits and 14 rejected changes');
}
module.exports = {check};
