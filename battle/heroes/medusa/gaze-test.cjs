// Run without arguments for corruption tests or pass an individual replay.
// The caller can supply the original loader to reproduce the frozen scenes.
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {gaze, cold, self, stone, parse, reconcile, observation} = require('./audit/evidence.cjs');

function synthetic() {
  const base = 'modifier_medusa_stone_gaze';
  const unit = 'CDOTA_Unit_Hero_Medusa CDOTA_Ability_Medusa_StoneGaze';
  const text = [
    'test 100 + 0 3 ' + base + ' 1 101 101 99 5000 3 ' + unit,
    'test 160 + 2000 1 ' + stone + ' 2 102 101 99 2000 3 ' + unit,
    'test 190 hp 3000 2 102 0',
    'test 192 - 3067 1 ' + stone + ' 2 102 101 99 2000 3 ' + unit,
    'test 250 - 5000 3 ' + base + ' 1 101 101 99 5000 3 ' + unit
  ].join('\n');
  const raw = parse(text, 'test');
  const d = {id:'test', heroNames:['axe', 'lion', 'pudge', 'medusa'], battle:{
    names:[gaze, cold], casts:[[0, 0, 3, -1, 0, 101, 99]], flights:[],
    medusaGaze:[
      [0, 5000, 0, 3, 3, 101, 101, 1, 0, 5000, 15, 15, 1200, []],
      [2000, 3000, 1, 1, 3, 102, 101, 2, 0, 2000, 7, 15, 0, []]
    ]
  }};
  const pending = reconcile(d, raw);
  assert.equal(pending.size, 2);
  assert.equal(pending.get(2).end, 3000);
  assert.equal(pending.get(2).removed, 3067);
  for (const [index, changed] of [[0,2001], [1,3067], [1,2999], [2,2], [3,0], [4,1],
    [5,103], [6,102], [7,1], [7,3], [8,1], [9,3000], [12,1200]]) {
    const wrong = structuredClone(d);
    wrong.battle.medusaGaze[1][index] = changed;
    assert.throws(() => reconcile(wrong, raw), assert.AssertionError);
  }
  for (const wrong of [text.replace('hp 3000 2 102 0', 'hp 3000 2 102 1'),
    text.replace('192 -', '160 -'), text.replace('2 102 101', '2 103 101'),
    text + '\n' + text, text.split('\n').slice(0, -1).join('\n')]) {
    assert.throws(() => parse(wrong, 'test'), assert.AssertionError);
  }
  d.battle.medusaGaze.pop();
  assert.throws(() => reconcile(d, raw), assert.AssertionError);
  console.log('PASS Gaze independent serials, HP before removal and 19 mutations');
}

function receipt(d, open) {
  const observed = observation(d.id);
  const pending = reconcile(d, observed);
  const model = open(d);
  const states = Array.from(model.run('statuses.flat()')).filter(s =>
    s.actor === 'medusa' && (s.kind === self || s.kind === stone));
  assert.equal(states.length, pending.size);
  for (const s of states) {
    const r = pending.get(s.auraSerial);
    assert.ok(r);
    assert.deepEqual([s.target, s.kind, s.skill, s.from, s.end, s.mask, s.benefit],
      [r.slot, r.kind, r.key, r.from / 1000, r.end / 1000, r.mask, r.kind === self]);
    pending.delete(r.serial);
  }
  const hash = createHash('sha256');
  let probes = 0, copies = 0, counters = 0, shortened = 0;
  for (const g of d.battle.medusaGaze) {
    const [from, end, kind, target, , handle, , serial, key, duration] = g;
    if (kind === 2) copies++;
    if (d.battle.names[key] === cold) counters++;
    if (observed.get(serial).death != null) shortened++;
    const mid = Math.floor((from + end - 1) / 2);
    for (const side of ['all', 'rad', 'dire']) {
      for (const t of [from - 1, from, mid, end - 1, end, end + 1, mid, from]) {
        const scene = model.at(t / 1000, side);
        const marks = Array.from(scene.medusaStates.values()).filter(r => r.handle === handle && r.from === from);
        const areas = scene.areas.filter(r => r.key === gaze && r.from === from);
        if (t < from || t >= end) assert.equal(marks.length, 0);
        assert.ok(marks.length <= 1);
        for (const r of marks) {
          assert.deepEqual([r.target, r.copy, r.state, r.remaining], [target, kind === 2,
            kind === 0 ? self : stone, Math.max(0, duration - (t - from))]);
        }
        hash.update(JSON.stringify([serial, side, t, marks, areas]) + '\n');
        probes++;
      }
    }
  }
  return {id:d.id, serials:observed.size, copies, counters, shortened, probes, sha256:hash.digest('hex')};
}

if (require.main === module) {
  if (!process.argv[2]) synthetic();
  for (const file of process.argv.slice(2)) {
    const row = receipt(JSON.parse(fs.readFileSync(file)), require('../../../scripts/battle-tests/player.cjs').load);
    assert.deepEqual(row, require('./audit/scenes.json')[row.id]);
    console.log('PASS', JSON.stringify(row));
    global.gc?.();
  }
}
module.exports = {receipt};
