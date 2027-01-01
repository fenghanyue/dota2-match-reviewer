// Transmission between carriers uses a single, evidence-backed dashed line.
// A geometric tracking packet is never a second ordinary poison projectile.
'use strict';
const assert = require('node:assert/strict');
const key = 'venomancer_noxious_plague';
const byReplay = new WeakMap();

function states(d) {
  const b = d.battle;
  return b.venomancerStates.filter(r => {
    if (r[2] === 3) return false; // Gale
    if (r[3] < 0) return true;
    return d.teams[r[3]] !== d.teams[r[4]] && (!r[10] || d.heroNames[r[3]] === 'meepo');
  });
}

function routes(d) {
  const b = d.battle, raw = states(d), groups = new Map(), facts = new Map();
  for (const f of b.flights) {
    if (b.names[f[2]] !== key || f[5] !== 1 || f[4] >= 0 || f[6] !== -1 || f[7] === f[8]) continue;
    const state = {f, reason:'recipient'};
    facts.set(f, state);
    if (![1,4].includes(f[15])) continue;
    // A propagation needs an actual infection on the receiving unit, with
    // the very same ability handle. Do not assume its geometrical end is a hit.
    const candidates = raw.filter(r => r[5] === f[8] && r[12] === f[16] && r[0] >= f[0] &&
      r[0] - f[1] >= -135 && r[0] - f[1] <= 70);
    if (new Set(candidates.map(r => r[0])).size !== 1) continue;
    const dest = candidates.find(r => r[2] === 0) ?? candidates[0];
    const onset = [f[8], dest[0]].join('/');
    if (!groups.has(onset)) groups.set(onset, []);
    groups.get(onset).push({state, dest});
  }
  const lines = new Map();
  for (const contenders of groups.values()) {
    const ambiguous = new Set(contenders.map(r => r.state.f[7])).size > 1;
    for (const {state, dest} of contenders) {
      state.dest = dest;
      state.reason = ambiguous ? 'ambiguous' : 'duplicate';
    }
    if (ambiguous) continue;
    const [{state, dest}] = contenders;
    const {f} = state;
    const source = raw.find(r => r[5] === f[7] && r[4] === dest[4] && r[12] === dest[12] &&
      r[1] - f[0] >= -400 && r[1] - f[0] <= 35);
    if (!source) { state.reason = 'carrier'; continue; }
    state.reason = 'line';
    if (!lines.has(f[8])) lines.set(f[8], []);
    lines.get(f[8]).push(state);
  }
  return {facts, lines};
}

// Derive the expected arrowhead from the individual delta samples. A marked
// discontinuity starts a new segment; it must not be interpolated across.
function head(f, ms) {
  let time = 0, x = 0, y = 0;
  for (let i = 0; i < f[13].length; i += 3) {
    const dt = f[13][i], dx = f[13][i+1], dy = f[13][i+2];
    const next = time + (dt < 0 ? -dt - 1 : dt);
    if (next > ms) {
      if (i === 0) return null;
      if (dt < 0) break;
      const ratio = (ms - time) / dt;
      return [x + dx * ratio, y + dy * ratio];
    }
    time = next;
    x += dx;
    y += dy;
  }
  return [x, y];
}

function expected(lines, ms, side) {
  const rows = [];
  for (const {f, dest} of lines) {
    if (ms < f[0] || ms >= Math.min(dest[1], dest[0] + 240)) continue;
    // These non-hero recipients have entity coordinates and no player slot.
    // Neither team owns both endpoints or has continuous carrier vision.
    assert.equal(dest[3], -1);
    assert.equal(dest[10], 1);
    assert.equal(dest[11][0], dest[0]);
    if (side !== 'all') continue;
    const arrived = ms >= dest[0];
    const point = arrived ? dest[11].slice(1, 3) : head(f, ms);
    assert.ok(point);
    rows.push({key, source:f[7], handle:dest[5], from:f[0], origin:f.slice(10,12), head:point, arrived});
  }
  return rows;
}

function verify(scene, f, lines, time, side) {
  assert.ok(!scene.flights.some(r => r.handle === f[9] && r.from === f[0]), 'ordinary secondary projectile');
  const actual = scene.plagueLines.filter(r => r.handle === f[8]);
  assert.deepEqual(structuredClone(actual), expected(lines, time, side), 'carrier line at ' + time + ' ' + side);
}

function project(d, model, f, mid, scene) {
  if (!Array.isArray(d.battle.venomancerStates)) return false;
  if (!byReplay.has(d)) byReplay.set(d, routes(d));
  const {facts, lines} = byReplay.get(d);
  const item = facts.get(f);
  if (!item) return false;
  assert.equal(d.battle.names[f[2]], key);
  assert.equal(f[4], -1);
  assert.ok(f[7] > 0 && f[8] > 0 && f[16] > 0);
  const active = lines.get(f[8]) || [];
  verify(scene, f, active, mid, 'all');
  const times = new Set([f[0] - 1, f[0], f[1] - 1, f[1], mid]);
  if (item.dest) {
    const impact = item.dest[0], until = Math.min(item.dest[1], impact + 240);
    for (const time of [impact - 1, impact, until - 1, until]) times.add(time);
  }
  for (const time of [...times].sort((a,b) => b - a)) {
    for (const side of ['dire','rad','all']) verify(model.at(time / 1000, side), f, active, time, side);
  }
  return {incoming:{key, from:f[0], handle:f[9], cast:f[6], targetHandle:f[8]}};
}

function fixture(d, model) {
  const f = d.battle.flights.find(r => r[8] === 17 && r[0] === 9400);
  const active = routes(d).lines.get(17);
  const scene = model.at(9.475);
  assert.deepEqual(project(d, model, f, 9475, scene), {
    incoming:{key, from:9400, handle:f[9], cast:-1, targetHandle:17}
  });
  const [line] = structuredClone(scene.plagueLines);
  assert.deepEqual(line.head, [12150,13000]);
  const deny = (bad, t = 9475, side = 'all') =>
    assert.throws(() => verify({...scene, ...bad}, f, active, t, side), assert.AssertionError);
  deny({plagueLines:[]});
  deny({plagueLines:[line,line]});
  deny({flights:[{handle:f[9], from:f[0]}]});
  for (const patch of [{from:9401}, {source:12}, {handle:18}, {arrived:true}, {head:[12151,13000]}]) {
    deny({plagueLines:[{...line, ...patch}]});
  }
  for (const t of [9399, 9474, 9550, 9700]) deny({}, t);
  for (const side of ['rad', 'dire']) deny({}, 9475, side);
}
module.exports = {key, project, fixture, samples:require('./transmissions.cjs')(routes)};
