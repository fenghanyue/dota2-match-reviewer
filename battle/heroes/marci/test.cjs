// Shared dictionary indices reduced to zero. Cast, particle, motion and
// projectile times, positions and full handles are from 9166399977.
'use strict';
const assert = require('node:assert/strict');
const {checkTargets} = require('../../../scripts/test-battle-units.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {project, key} = require('./tracks.cjs');

const d = fixture(['marci'], [key]);
d.duration = 60;
const b = d.battle;
b.casts = [[44100, 0, 0, -1, 15, 6570379, 16781, 14418729, 7800, 1, 0, 6, 16, 15834, 16146, 7796, 3, 15997, 16062, 44100]];
b.regions = [[44800, 44800, 0, 6570379, 15678.714, 15744.194, 300, 0, 15, 2062, 44800, [], [], 0, 44800, 158]];
b.flights = [[44067, 44200, 0, 0, -1, 1, 0, 6570379, 14418729, 1073741937, 15834, 16146, 1700, [-44068, 15834, 16146, 100, 151, -78, 33, 12, -6], 15, 1, 16781]];
b.moves = [
  [44100, 44200, 0, 0, 15828, 16152, 15929, 16034, 15, 6570379, 2, 1363],
  [44200, 44800, 0, 0, 15929, 16034, 15730, 15787, 15, 6570379, 3, 1367]
];
d.creeps = {version: 1, names: ['npc_dota_creep_badguys_melee'],
  tracks: [[14418729, 0, 0, 3, 55800, 0, 15997, 16062, 100]]};
const model = load(d), [shot] = b.flights, mid = 44133;
const observed = [];
const targets = checkTargets(d, model, (ms, incoming) => observed.push([ms, incoming.handle, incoming.targetHandle]));
assert.equal(targets.spells, 1);
assert.deepEqual(observed, [[mid, 1073741937, 14418729]]);
model.run("BattleIndex.select(battle.p, 'skill', 'all')");
function reject(edit) {
  const copy = structuredClone(model.at(mid / 1000));
  edit(copy);
  assert.throws(() => project(d, model, shot, mid, copy), assert.AssertionError);
}
reject(s => { s.moves = []; });
reject(s => s.moves.push(s.moves[0]));
reject(s => { s.moves[0].dest[1] += 0.001; });
reject(s => { s.moves[0].handle += 1; });
reject(s => { s.flights.push(s.moves[0]); });
reject(s => { s.moves[0].arc = 3; });
assert.throws(() => project(d, model, shot, mid, model.at(44.2)), assert.AssertionError);
const wrong = shot.slice();
wrong[8] += 1;
assert.throws(() => project(d, model, wrong, mid, model.at(mid / 1000)), assert.AssertionError);
const plain = structuredClone(d);
plain.battle.moves = [];
const normal = [];
assert.equal(checkTargets(plain, load(plain), () => normal.push('unexpected')).spells, 1);
assert.deepEqual(normal, []);
console.log('PASS Marci two Rebound legs, raw handle, exact landing, three views and eight altered cases');
