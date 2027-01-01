// In the reviewed Wyvern design the Flight status timer replaces both the
// on/off cast glyphs and the persistent toggle. Keep auditing all three.
'use strict';
const assert = require('node:assert/strict');
const cases = require('./flight-switches.json');
const key = 'winter_wyvern_arctic_burn';
const sides = ['all', 'rad', 'dire'];

function draw(scene, target, from, present) {
  const same = r => r.key === key && r.actor === target;
  assert.equal(scene.casts.filter(same).length, 0, 'unexpected Arctic Burn cast glyph');
  assert.equal(scene.toggles.filter(same).length, 0, 'unexpected Arctic Burn toggle');
  const marks = Array.from(scene.skillTimers.values(), r => ({...r})).filter(r =>
    r.key === key && r.target === target && r.from === from);
  assert.deepEqual(marks, present ?
    [{key, label:'飞行', target, from, remaining:0, caption:true}] : []);
}

function verifyStart(d, model, s, raw, start, end) {
  const i = s.switchCast, b = d.battle, c = b.casts[i], actor = c[2];
  const off = b.casts.findIndex(r => r[0] === end && r[1] === c[1] && r[2] === actor &&
    r[5] === c[5] && r[6] === c[6] && (r[10] & 24) === 16);
  const observed = [i, off < 0 ? null : off, actor, c[5], c[6], raw.tick, raw.serial,
    raw.from, raw.end, start, end, s.mask];
  const row = cases[d.id]?.find(r => r[0] === i);
  if (cases[d.id]) assert.deepEqual(observed, row?.slice(0, 12), d.id + ' Arctic Burn ' + i);
  assert.equal(raw.button, c[6]);
  assert.equal(s.benefit, true);
  assert.equal(s.expectedEnd, null);
  const times = [start - 1, start, start + 759, start + 760, end - 1, end,
    Math.floor((start + end) / 2), start];
  const identity = actor + ':' + s.kind;
  const visibility = [];
  for (const side of sides) {
    let bits = '';
    for (const t of times) {
      const scene = model.at(t / 1000, side);
      const mask = side === 'rad' ? 5 : 10;
      const friendly = side === 'all' || (d.teams[actor] === 2 ? 'rad' : 'dire') === side;
      const visible = start <= t && t < end && model.index.alive(actor, t) &&
        model.index.known(actor, t, side) &&
        (friendly || ((s.mask & mask) === mask && model.index.known(actor, start, side)));
      draw(scene, actor, start, visible);
      const mark = scene.skillTimers.get(identity);
      if (visible) assert.equal(mark?.from, start, 'wrong Flight identity');
      bits += visible ? '1' : '0';
    }
    visibility.push(bits);
  }
  if (row) assert.deepEqual(visibility, row.slice(12), d.id + ' visibility ' + i);
}

function verifyStop(d, model, i, c) {
  const actor = c[2];
  const row = cases[d.id]?.find(r => r[1] === i);
  if (cases[d.id]) {
    assert.ok(row, 'unexpected Arctic Burn shutdown ' + i);
    assert.deepEqual([actor, c[5], c[6], c[0]], [row[2], row[3], row[4], row[10]]);
  }
  for (const side of sides) {
    const scene = model.at(c[0] / 1000, side);
    assert(!scene.casts.some(r => r.cast === i), 'shutdown cast was drawn');
    assert(!scene.toggles.some(r => d.battle.casts[r.cast]?.[6] === c[6]), 'stale Flight toggle');
    assert(!Array.from(scene.skillTimers.values()).some(r =>
      r.key === key && r.target === actor && r.from < c[0]), 'stale Flight timer');
  }
}

function finish(d, starts, stops, changes) {
  if (!cases[d.id]) return;
  assert.deepEqual([...starts].sort((a, b) => a - b), cases[d.id].map(r => r[0]).sort((a, b) => a - b));
  assert.deepEqual(stops, cases[d.id].flatMap(r => r[1] == null ? [] : [r[1]]).sort((a, b) => a - b));
  const button = cases[d.id][0][4];
  const observed = [...changes].filter(c => c.endsWith('/' + button) && !c.includes('/lost/'));
  const expected = cases[d.id].map(r => r[5] + '/on/' + button);
  for (const i of stops) expected.push(d.battle.casts[i][8] + '/off/' + button);
  // These property changes have no corresponding shutdown cast.
  if (d.id === '9166189909') {
    for (const tick of [60200, 67786, 83854]) expected.push(tick + '/off/' + button);
  }
  assert.deepEqual(observed.sort(), expected.sort(), 'unexpected switch packet');
}

function mutations() {
  const mark = {key, label:'飞行', target:4, from:1562167, remaining:0, caption:true};
  const scene = {casts:[], toggles:[], skillTimers:new Map([[1, mark]])};
  const run = (frame, present = true) => draw(frame, 4, 1562167, present);
  run(scene);
  assert.throws(() => run(scene, false), assert.AssertionError);
  const icon = {key, actor:4};
  for (const wrong of [{casts:[icon]}, {toggles:[icon]}, {skillTimers:new Map()},
    {skillTimers:new Map([[1, mark], [2, mark]])},
    ...[{remaining:1}, {target:5}, {from:1562168}, {label:'开'}].map(patch =>
      ({skillTimers:new Map([[1, {...mark, ...patch}]])}))]) {
    assert.throws(() => run({...scene, ...wrong}), assert.AssertionError);
  }
  const d = {id:'9166189909'};
  const rows = cases[d.id], starts = new Set(rows.map(r => r[0])), stops = rows.flatMap(r => r[1] ?? []);
  const casts = [];
  const changes = new Set(rows.map(r => r[5] + '/on/' + r[4]));
  for (const i of stops) {
    casts[i] = {8:100000 + i};
    changes.add((100000 + i) + '/off/8078787');
  }
  for (const tick of [60200, 67786, 83854]) changes.add(tick + '/off/8078787');
  d.battle = {casts};
  finish(d, starts, stops, changes);
  const broken = new Set(changes);
  broken.delete('60200/off/8078787');
  assert.throws(() => finish(d, starts, stops, broken), assert.AssertionError);
  assert.throws(() => finish(d, starts, stops.slice(1), changes), assert.AssertionError);
  starts.delete(rows[0][0]);
  assert.throws(() => finish(d, starts, stops, changes), assert.AssertionError);
}
module.exports = {verifyStart, verifyStop, finish, mutations};
