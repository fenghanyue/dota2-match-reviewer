// Lil' Shredder is displayed once at activation. The game still reports the
// volleys as individual tracking attacks, each with its own creep target.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const expected = require('./shots.json');
const key = 'snapfire_lil_shredder';
const handle = n => Number.isInteger(n) && n > 0 && n < 16777215;

function noShot(scene, flight, b, ms) {
  const shown = new Set();
  for (const q of scene.casts) {
    if (q.key !== key) continue;
    const c = b.casts[q.cast];
    assert.ok(c && b.names[c[1]] === key && c[0] === q.at && c[2] === q.actor,
      'a projectile cannot create a cast');
    assert.ok(q.at <= ms && ms < q.at + 760);
    assert.ok(!shown.has(q.cast), 'duplicate activation');
    shown.add(q.cast);
  }
  assert.equal(scene.flights.filter(q => q.key === key ||
    (q.handle === flight[9] && q.from === flight[0])).length, 0, 'unexpected individual bullet');
  assert.equal(scene.hits.filter(q => q.key === key).length, 0, 'unexpected bullet impact');
  assert.equal(scene.actions.filter(q => q.key === key).length, 0, 'unexpected attack prompt');
}

function activation(model, cast, row) {
  const [start, , actor] = row;
  const read = ms => model.at(ms / 1000, 'all').casts.filter(c => c.cast === cast);
  const entries = read(start);
  assert.equal(entries.length, 1, 'one activation per cast');
  const origin = row.slice(13, 15);
  const point = model.index.hero(actor, start, 'all') || origin;
  assert.deepEqual(structuredClone(entries[0]), {
    key, item: false, actor, point: structuredClone(point), aim: null, origin,
    at: start, cast, bearer: '', toggle: 0, stat: undefined, charges: undefined,
    trigger: false, switchWard: false
  });
  assert.equal(read(start + 760).length, 0);
  assert.equal(read(start + 759).length, 1);
  assert.equal(read(start - 1).length, 0);
}

function project(d, model, f, mid, scene) {
  const b = d.battle;
  if (b.names[f[2]] !== key || f[5] !== 0) return false;
  assert.equal(mid, Math.floor((f[0] + f[1]) / 2));
  assert.ok(f[0] <= mid && mid < f[1]);
  assert.ok(handle(f[7]) && handle(f[8]) && f[7] !== f[8]);
  assert.ok(Number.isInteger(f[3]) && d.heroNames[f[3]], 'missing caster');
  assert.deepEqual([f[4], f[6], f[12], f[15], f[16]], [-1, -1, 1800, 1, 16777215]);
  const incoming = b.flights.filter(q => q[9] === f[9] && q[0] === f[0]);
  assert.equal(incoming.length, 1);
  assert.deepEqual(f, incoming[0]);
  assert.ok(d.creeps.tracks.some(r => r[0] === f[8] && r[5] <= f[0] && f[0] < r[4]));

  // The attack has no cast id. Keep it that way. The nearby activation is
  // evidence for the single prompt, never a substitute for the target.
  const id = b.casts.findLastIndex(c => c[0] <= f[0] && c[1] === f[2] &&
    c[2] === f[3] && c[5] === f[7]);
  assert.ok(id >= 0, 'missing Shredder activation');
  activation(model, id, b.casts[id]);
  noShot(scene, f, b, mid);
  for (const side of ['dire', 'rad', 'all']) {
    for (const ms of [f[1], f[1] - 1, mid, f[0], f[0] - 1, mid]) noShot(model.at(ms / 1000, side), f, b, ms);
  }
  return {incoming: {key, from: f[0], handle: f[9], cast: f[6], targetHandle: f[8]}};
}
// Check the entire input sequence as well. A missing bullet would otherwise
// remove the very callback that is supposed to verify its projection.
function inventory({d}) {
  const b = d.battle, rows = [], casts = new Set();
  for (const f of b.flights) {
    if (b.names[f[2]] !== key || f[0] >= f[1]) continue;
    if (!d.creeps.tracks.some(r => r[0] === f[8] && r[5] <= f[0] && f[0] < r[4])) continue;
    const i = b.casts.findLastIndex(c => c[0] <= f[0] && c[1] === f[2] && c[2] === f[3] && c[5] === f[7]);
    assert.ok(i >= 0);
    rows.push([f, i, f[0] - b.casts[i][0]]);
    casts.add(i);
  }
  const hash = createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  assert.deepEqual([rows.length, casts.size, hash], expected[d.id], d.id + ' Shredder sequence');
  return rows.map(r => r[0]);
}

const samples = Object.fromEntries(Object.keys(expected).map(id => [id, inventory]));
module.exports = {key, project, samples};
