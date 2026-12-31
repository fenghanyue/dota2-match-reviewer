// Rebound replaces its tracking projectile with distinct approach and leap
// legs. The unit being carried can have a separate handle and landing time.
'use strict';
const assert = require('node:assert/strict');
const key = 'marci_companion_run';
const handle = value => Number.isInteger(value) && value > 0 && value < 16777215;
const world = point => point.length === 2 && point.every(n => Number.isFinite(n) && n > 0 && n < 32768);

function verify(scene, {d, index, c, f, legs}, ms, side) {
  const mask = side === 'rad' ? 5 : 10;
  const visible = bits => side === 'all' || (bits & mask) === mask;
  const own = actor => side === 'all' || d.teams[actor] === (side === 'rad' ? 2 : 3);
  const known = (actor, t) => index.known(actor, t, side);
  const caster = own(c[2]) || visible(c[4]) && known(c[2], c[0]) && known(c[2], ms);
  assert.ok(!scene.flights.some(row => row.cast === f[6] || (row.handle === f[9] && row.from === f[0])),
    'Rebound flight and replacement legs drawn together');
  const shown = scene.moves.filter(row => row.cast === f[6] && row.key === key);
  let expected = 0;
  for (const {r, track} of legs) {
    const actor = r[3], arc = r[10], tail = arc === 2 ? 580 : 430;
    if (!caster || !known(c[2], r[0]) || ms < r[0] || ms >= r[1] + tail) continue;
    const ended = ms >= r[1];
    let dest;
    if (actor >= 0) {
      if (!known(actor, r[0]) || !known(actor, ms)) continue;
      if (ended && (!known(actor, r[1]) || (!own(actor) && !visible(r[8])))) continue;
      dest = ended ? r.slice(6, 8) : index.hero(actor, ms, side);
    } else {
      if (!own(c[2])) continue;
      const path = track[11];
      let i = path.length - 4;
      while (i >= 0 && path[i] > ms) i -= 4;
      dest = ended ? r.slice(6, 8) : i < 0 ? r.slice(4, 6) : path.slice(i + 1, i + 3);
    }
    if (!dest || !world(dest)) continue;
    const matches = shown.filter(row => row.arc === arc && row.handle === r[9]);
    assert.equal(matches.length, 1, 'one Rebound leg ' + arc + ' at ' + ms + ' ' + side);
    expected++;
    assert.deepEqual(structuredClone(matches[0]), structuredClone({
      key, cast: r[2], actor, handle: r[9], origin: r.slice(4, 6), dest, ended, arc,
      ally: d.teams[c[2]] === d.teams[actor], fade: ended ? (ms - r[1]) / tail : 0
    }));
  }
  assert.equal(shown.length, expected, 'early, duplicate or hidden Rebound at ' + ms + ' ' + side);
}

function project(d, model, f, mid, scene) {
  const {battle: b} = d, c = b.casts[f[6]];
  if (f[5] !== 1 || !c || c[10] & 33 || d.heroNames[c[2]] !== 'marci') return false;
  const legs = [];
  for (const r of b.moves) {
    if (r[2] !== f[6] || r[0] < c[0] || r[1] <= r[0] || r[1] - r[0] > 3000) continue;
    if (![2, 3, 4].includes(r[10]) || !handle(r[9]) || !(r[11] > 0) ||
        !world(r.slice(4, 6)) || !world(r.slice(6, 8))) continue;
    if (r[10] === 4 ? r[9] === c[5] || r[9] !== c[7] || c[3] !== r[3] : r[3] !== c[2] || r[9] !== c[5]) continue;
    const track = b.regions.find(z => z[2] === r[2] && z[13] === 3 && z[6] === 0 && (z[9] & 9) === 9 &&
      z[15] === r[11] && z[3] === r[9] && z[0] === r[0] && z[1] === r[1]);
    if (r[3] < 0 && !track) continue;
    legs.push({r, track});
  }
  if (!legs.length) return false;
  assert.equal(b.names[c[1]], key);
  assert.equal(b.names[f[2]], key);
  assert.equal(f[3], c[2]);
  assert.equal(f[7], c[5]);
  assert.equal(f[4], -1);
  assert.equal(c[3], -1);
  assert.ok(handle(f[8]));
  assert.equal(f[8], c[7]);
  const facts = {d, index: model.index, c, f, legs};
  verify(scene, facts, mid, 'all');
  const times = new Set([mid]);
  for (const {r} of legs) {
    const tail = r[10] === 2 ? 580 : 430;
    for (const t of [r[0], r[1], r[1] + tail]) { times.add(t - 1); times.add(t); }
  }
  for (const ms of [...times].sort((a, b) => b - a)) {
    for (const side of ['all', 'rad', 'dire']) verify(model.at(ms / 1000, side), facts, ms, side);
  }
  return true;
}
module.exports = {key, project};
