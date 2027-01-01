// Unit-targeted packets preserved from the 13d3fb0 exports. A valid line
// requires one receiving onset and one transmitting carrier. Resolve
// ambiguity first, including a carrier with a missing infection history.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');

// Recorded lines, no unique onset, conflicting sources, no sending state,
// and the SHA-256 of every original packet ordered by time and handle.
const recorded = {
  9165559999: [10, 14, 0, 0, 'a373175337a9968c44b2630c0b7b1a2b5240fe488448454d90640eb28378cdac'],
  9165658871: [29, 11, 5, 3, 'feeaf58133bbcab2f5afe910b6ca4450919b25e1f03dd7c9f9e7d8fe3d596658'],
  9165679289: [21, 77, 22, 1, 'be1c378f84f44cb0f9aaca56b2b1c3d6739a735a474bc1f99e54eae212ad49a1'],
  9168289928: [2, 1, 0, 0, 'a35536f76c9092f900654721f5d3a3c354703a64632901d2be8dab8546de58c4'],
  9169499895: [12, 14, 3, 0, '4f5aea9619b6b0aca7d746461eef4b5b20c8b22aa7446f8767abf773d9607d8e'],
  9169591966: [6, 6, 0, 1, 'ab410979d2967980ef4892d83b6fd9ec897549093f279447f96b9db16a8af378'],
  9169789860: [33, 62, 3, 1, 'c2a131867dd04ff1df6c702b47a30fb42f15950a135392a6f95d89caafbfc68b'],
  9169949906: [38, 40, 11, 0, '104e4fa32e6b555aab5a4a3f534e444b4641f4c28c20a37f4268baece3653d01'],
};

function measure(d, routes) {
  const {facts} = routes(d);
  const totals = {line:0, recipient:0, ambiguous:0, carrier:0};
  const rows = [];
  for (const [row, fact] of facts) {
    if (row[0] >= row[1]) continue;
    const target = d.creeps.tracks.find(r => r[0] === row[8] && r[5] <= row[0] && row[0] < r[4]);
    if (!target) continue;
    assert(Object.hasOwn(totals, fact.reason));
    totals[fact.reason]++;
    rows.push(row);
  }
  rows.sort((a,b) => a[0] - b[0] || a[9] - b[9]);
  const hash = createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  return [totals.line, totals.recipient, totals.ambiguous, totals.carrier, hash];
}

module.exports = routes => Object.fromEntries(Object.entries(recorded).map(([id, expected]) => [
  id, ({d}) => assert.deepEqual(measure(d, routes), expected, 'transmissions in ' + id)
]));
