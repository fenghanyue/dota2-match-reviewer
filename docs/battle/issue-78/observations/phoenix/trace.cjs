// Verify the map draw for each early Sun Ray and all observed fog transitions.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const expected = [
  {row:86, from:1077867, end:1083867, cast:999,
   digest:'3f40f0a09023295fd0f92635a3701f938395b94ba322de89fb28f253bf62a836',
   views:[[1077866,0,0,0],[1077867,1,0,1],[1077899,1,0,1],[1077900,1,0,1],[1083866,1,0,1],[1083867,0,0,0]]},
  {row:110, from:1335467, end:1341467, cast:1318,
   digest:'8fd9ac060c5102546c3fdf70c714051e036a1ce1c6cd29ea21b5bfa0b2565146',
   views:[[1335466,0,0,0],[1335467,1,0,1],[1335499,1,0,1],[1335500,1,0,1],[1337732,1,0,1],[1337733,1,1,1],[1337866,1,1,1],[1337867,1,0,1],[1338266,1,0,1],[1338267,1,1,1],[1338866,1,1,1],[1338867,1,0,1],[1338999,1,0,1],[1339000,1,1,1],[1339132,1,1,1],[1339133,1,0,1],[1340466,1,0,1],[1340467,1,1,1],[1340732,1,1,1],[1340733,1,0,1],[1341466,1,0,1],[1341467,0,0,0]]},
  {row:118, from:1389000, end:1395000, cast:1375,
   digest:'61f5a7a7964afe3a060f81b15c321c324def3308bc2c2fb636b914c97993a64e',
   views:[[1388999,0,0,0],[1389000,1,1,1],[1389032,1,1,1],[1389033,1,1,1],[1394532,1,1,1],[1394533,1,0,1],[1394999,1,0,1],[1395000,0,0,0]]},
  {row:163, from:2010067, end:2010800, cast:2113,
   digest:'e2f0d0b135b73d6575cf2f32f0f8cedb255a2060863fd03b4eadc99f03bd853a',
   views:[[2010066,0,0,0],[2010067,1,1,1],[2010099,1,1,1],[2010100,1,1,1],[2010799,1,1,1],[2010800,0,0,0]]},
  {row:201, from:2243934, end:2249934, cast:2375,
   digest:'a31f543b47f0e38e0d668c7887f3ebd79f7013bbb01dfcc94dd694a51eca7f02',
   views:[[2243933,0,0,0],[2243934,1,1,1],[2243966,1,1,1],[2243967,1,1,1],[2249933,1,1,1],[2249934,0,0,0]]},
  {row:210, from:2285400, end:2288334, cast:2413,
   digest:'b8851cf24c8dbd586f9acfdb6625f552ef74c96f4856c588c174f5baac4d4c12',
   views:[[2285399,0,0,0],[2285400,1,0,1],[2285432,1,0,1],[2285433,1,0,1],[2285466,1,0,1],[2285467,1,1,1],[2285599,1,1,1],[2285600,1,0,1],[2285666,1,0,1],[2285667,1,1,1],[2285733,1,1,1],[2285734,1,0,1],[2285933,1,0,1],[2285934,1,1,1],[2288333,1,1,1],[2288334,0,0,0]]},
  {row:239, from:2717700, end:2718767, cast:2883,
   digest:'6156e311d0311c42dbf7b4083e82a1e2c4b5297387d12fdbd8bb79bc73678d3c',
   views:[[2717699,0,0,0],[2717700,1,1,1],[2717732,1,1,1],[2717733,1,1,1],[2718766,1,1,1],[2718767,0,0,0]]},
];
const key = 'phoenix_sun_ray';
const probes = [];
for (const {row, from, end, views} of expected) {
  const points = new Map(views.map(([ms, ...counts]) => [ms, counts]));
  for (let ms = from; ms <= from + 34; ms++) {
    if (!points.has(ms)) points.set(ms, points.get(ms - 1));
  }
  points.set(end + 1, [0, 0, 0]);
  const ordered = [...points].sort(([a],[b]) => a - b);
  for (const [ms, counts] of [...ordered, ...ordered.slice().reverse()]) {
    for (const [index, side] of ['all', 'rad', 'dire'].entries()) {
      probes.push({row, from, ms, side, count:counts[index]});
    }
  }
}
const steps = probes.map(({ms, side}) => [ms, side]);
function inspect({battle:b}) {
  assert.equal(b.phoenixCues.length, 243);
  const recording = new Map();
  for (const {row, from, end, cast, digest} of expected) {
    const raw = b.phoenixCues[row - 1], late = b.casts[cast];
    assert.deepEqual(raw.slice(0,5), [from, end, 1, -1, 6]);
    assert.equal(b.names[late[1]], key);
    assert.equal(late[0] - from, 33);
    assert.equal(late[5], raw[5]);
    const original = raw.slice();
    original[3] = cast;
    assert.equal(createHash('sha256').update(JSON.stringify(original)).digest('hex'), digest);
    recording.set(row, raw);
  }
  return recording;
}
function check({at}, {evidence}) {
  const unbound = cue => assert.equal(cue.cast, -1);
  for (const {row, from, ms, side, count} of probes) {
    const raw = evidence.get(row), track = raw[10];
    let i = 0;
    while (i + 6 < track.length && track[i + 6] <= ms) i += 6;
    const shown = at(ms / 1000, side).phoenixCues.filter(q => q.kind === 1 && q.from === from);
    assert.equal(shown.length, count, [row, ms, side].join(' '));
    for (const cue of shown) {
      unbound(cue);
      assert.equal(cue.actor, 6);
      assert.equal(cue.handle, raw[5]);
      assert.deepEqual(Array.from(cue.point), track.slice(i + 1, i + 3));
      assert.deepEqual(Array.from(cue.tip), track.slice(i + 4, i + 6));
    }
  }
  for (const {cast} of expected) assert.throws(() => unbound({cast}), assert.AssertionError);
}
module.exports = {inspect, cases:{'9165190982':[[key, 'phoenixCues', {steps}, check]]}};
