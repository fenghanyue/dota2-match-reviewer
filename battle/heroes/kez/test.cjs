// Shared dictionary indices reduced to zero. Cast, particle, motion and
// projectile times, positions and full handles are from 9166522960.
'use strict';
const assert = require('node:assert/strict');
const {checkTargets} = require('../../../scripts/test-battle-units.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {project, key} = require('./tracks.cjs');

const d = fixture(['kez'], [key]);
d.duration = 50;
const b = d.battle;
b.casts = [[32767, 0, 0, -1, 15, 296293, 8799591, 12436080, 8008, 1, 0, 6, 4, 16334, 16231, 8008, 3, 16441, 16460, 32767]];
b.regions = [[32767, 32933, 0, 12436080, 16334.023, 16231.45, 0, 0, 15, 522, 32767, [32767, 16441, 16460, 15, 32800, 16441, 16460, 15], [], 3, 32733, 0, 16440.857, 16460.152, 32767, 0, 3000.0]];
b.flights = [[32733, 32833, 0, 0, -1, 1, 0, 296293, 12436080, 1073741879, 16334, 16231, 3000, [-32734, 16334, 16231, 67, 85, 183, 33, 22, 46], 15, 1, 8799591]];
d.creeps = {version: 1, names: ['npc_dota_creep_badguys_ranged'],
  tracks: [[12436080, 0, 1, 3, 32933, 0, 16441, 16460, 100]]};
const model = load(d), [shot] = b.flights, mid = 32783;
const observed = [];
const targets = checkTargets(d, model, (ms, incoming) => observed.push([ms, incoming.handle, incoming.targetHandle]));
assert.equal(targets.spells, 1);
assert.deepEqual(observed, [[mid, 1073741879, 12436080]]);
model.run("BattleIndex.select(battle.p, 'skill', 'all')");
function reject(edit) {
  const copy = structuredClone(model.at(mid / 1000));
  edit(copy);
  assert.throws(() => project(d, model, shot, mid, copy), assert.AssertionError);
}
reject(s => { s.kez = s.kez.filter(mark => mark.kind !== 'hook'); });
reject(s => s.kez.push(s.kez.find(mark => mark.kind === 'hook')));
reject(s => { s.kez.find(mark => mark.kind === 'hook').tip[0] += 0.001; });
reject(s => { s.kez.find(mark => mark.kind === 'hook').target = 1; });
reject(s => { s.flights.push(s.kez.find(mark => mark.kind === 'hook')); });
assert.throws(() => project(d, model, shot, mid, model.at((mid - 1) / 1000)), assert.AssertionError);
const wrong = shot.slice();
wrong[8] += 1;
assert.throws(() => project(d, model, wrong, mid, model.at(mid / 1000)), assert.AssertionError);
const plain = structuredClone(d);
plain.battle.regions = [];
const normal = [];
assert.equal(checkTargets(plain, load(plain), () => normal.push('unexpected')).spells, 1);
assert.deepEqual(normal, []);
for (const duration of [4000, 4001]) {
  const altered = structuredClone(d);
  const [zone] = altered.battle.regions;
  zone[1] = zone[0] + duration;
  let count = 0;
  assert.equal(checkTargets(altered, load(altered), () => count++).spells, 1);
  assert.equal(count, duration === 4000 ? 1 : 0);
}
console.log('PASS Kez ordinary and hooked Claw, raw handle, exact tip, three views and seven altered cases');
