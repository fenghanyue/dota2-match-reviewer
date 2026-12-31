// An anchored Claw replaces its ordinary flight with one hook. An unanchored
// cast and a stolen cast must continue through the original flight check.
'use strict';
const assert = require('node:assert/strict');
const key = 'kez_grappling_claw';
const movement = 'modifier_kez_grappling_claw_movement';
const handle = value => Number.isInteger(value) && value > 0 && value < 16777215;
const point = pair => pair.length === 2 && pair.every(n => Number.isFinite(n) && n > 0 && n < 32768);
function pull(d, actor, zone, model) {
  const b = d.battle;
  const through = Math.round(d.duration * 1000) + 1;
  const recorded = [];
  for (const r of b.links) {
    if (r[1] !== actor || r[3] !== actor || b.names[r[2]] !== movement || b.names[r[8]] !== key) continue;
    if (![r[6], r[7], r[11]].every(handle) || r[6] !== r[7]) continue;
    const stop = r[9] === -1 ? r[10] > 0 ? Math.min(through, r[0] + r[10]) : through : r[9];
    if (stop > r[0]) recorded.push([r[0], stop]);
  }
  for (const s of model.run('statuses')[actor]) {
    if (s.actor !== 'kez' || s.stolen || s.skill !== key || s.kind !== movement) continue;
    const start = Math.max(0, Math.round(s.from * 1000));
    if (recorded.some(([ms]) => Math.abs(ms - start) <= 70)) continue;
    const stop = Number.isFinite(s.end) ? Math.round(s.end * 1000) : through;
    if (stop > start) recorded.push([start, stop]);
  }
  for (const [start, stop] of recorded) {
    if (start < zone[0] || start >= zone[1] + 70 || start - zone[0] >= 1500) continue;
    const life = b.life[actor];
    for (let i = 0; i < life.length; i += 2) {
      if (life[i] > start && life[i + 1] === 0) return [start, Math.min(stop, life[i])];
    }
    return [start, stop];
  }
}

function verify(scene, {d, index, f, zone, grip, until}, ms, side) {
  const actor = f[3], cast = f[6];
  assert.ok(!scene.flights.some(row => row.cast === cast || (row.handle === f[9] && row.from === f[0])),
    'ordinary and hooked Claw must never draw together');
  const hooks = (scene.kez || []).filter(row => row.kind === 'hook' && row.cast === cast);
  const own = side === 'all' || d.teams[actor] === (side === 'rad' ? 2 : 3);
  const mask = side === 'rad' ? 5 : 10;
  const marks = zone[11];
  let pos = marks.length - 4;
  while (pos >= 0 && marks[pos] > ms) pos -= 4;
  const revealed = side === 'all' || (pos >= 0 && (zone[8] & marks[pos + 3] & mask) === mask);
  const where = index.hero(actor, ms, side);
  if (ms < zone[0] || ms >= until || !own || !revealed || !where) {
    assert.equal(hooks.length, 0, 'early, expired or hidden Claw at ' + ms + ' ' + side);
    return;
  }
  assert.equal(hooks.length, 1, 'one hooked Claw at ' + ms + ' ' + side);
  const origin = zone.slice(4, 6);
  const anchor = pos < 0 ? zone.slice(16, 18) : marks.slice(pos + 1, pos + 3);
  const latched = !!grip && ms >= grip[0];
  const distance = Math.hypot(anchor[0] - origin[0], anchor[1] - origin[1]);
  const progress = latched ? 1 : Math.min(1, (ms - zone[0]) * zone[20] / 1000 / Math.max(1, distance));
  const tip = anchor.map((v, i) => origin[i] + (v - origin[i]) * progress);
  const trail = latched ? index.hero(actor, Math.max(grip[0], ms - 150), side) : null;
  assert.deepEqual(structuredClone(hooks[0]), structuredClone({
    kind: 'hook', key, actor, cast, where, tip, latched, tree: false, target: -1, trail
  }));
}

function project(d, model, f, mid, scene) {
  const {battle: b} = d, c = b.casts[f[6]];
  if (f[5] !== 1 || !c || (c[10] & 289) || d.heroNames[c[2]] !== 'kez') return false;
  const zones = b.regions.filter(z => z[2] === f[6] && (z[9] & 520) === 520 && z[0] >= c[0] &&
    z[0] < z[1] && z[20] > 0 && z[20] < 8000 && point(z.slice(4, 6)) && point(z.slice(16, 18)));
  if (!zones.length) return false;
  assert.equal(zones.length, 1);
  const [zone] = zones;
  const grip = pull(d, c[2], zone, model);
  const until = grip && grip[1] <= zone[1] + 70 ? grip[1] : zone[1];
  if (until <= zone[0] || until - zone[0] > 4000) return false;
  assert.equal(b.names[c[1]], key);
  assert.equal(b.names[f[2]], key);
  assert.equal(f[3], c[2]);
  assert.equal(f[7], c[5]);
  assert.equal(f[4], -1);
  assert.equal(c[3], -1);
  assert.ok(handle(f[8]));
  assert.equal(f[8], c[7]);
  assert.equal(f[8], zone[3]);
  const facts = {d, index: model.index, f, zone, grip, until};
  verify(scene, facts, mid, 'all');
  const steps = new Set([zone[0] - 1, zone[0], mid, until - 1, until]);
  if (grip) { steps.add(grip[0] - 1); steps.add(grip[0]); }
  for (const ms of [...steps].sort((a, b) => b - a)) {
    for (const side of ['dire', 'rad', 'all']) verify(model.at(ms / 1000, side), facts, ms, side);
  }
  return true;
}
module.exports = {key, project};
