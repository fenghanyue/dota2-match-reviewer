'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {key, project, samples} = require('./tracks.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');

function attempt(mutate = () => {}, alter = () => {}) {
  const f = [1571267, 1571533, 117, 7, -1, 0, -1, 12157218, 14156580, 1073752351,
    22363, 15447, 1800, [-1571268, 22363, 15447, 133, 108, -214, 100, 80, -161, 33, 7, -13],
    15, 1, 16777215];
  const cast = [1570500, 117, 7, -1, 15, 12157218, 7078181, 0, 54406, 3, 4, 8, 14,
    22363, 15447, 54406, 0, 0, 0, 1570500];
  const origin = [22363, 15447], point = [22400, 15400];
  const cue = {key, item:false, actor:7, point, aim:null, origin, at:1570500, cast:0,
    bearer:'', toggle:0, stat:undefined, charges:undefined, trigger:false, switchWard:false};
  const d = {
    heroNames:{7:'snapfire'}, creeps:{tracks:[[14156580, 0, 0, 0, 1571600, 1570000]]},
    battle:{names:{117:key}, flights:[structuredClone(f)], casts:[cast]}
  };
  mutate(d, f);
  const model = {index:{hero:() => point}, at(t, side) {
    const ms = Math.round(t * 1000);
    const scene = {flights:[], hits:[], actions:[], casts:ms >= 1570500 && ms < 1571260 ? [{...cue}] : []};
    alter(scene, ms, side);
    return scene;
  }};
  const mid = 1571400;
  return project(d, model, f, mid, model.at(mid / 1000, 'all'));
}

function synthetic() {
  const expected = {incoming:{key, from:1571267, handle:1073752351, cast:-1, targetHandle:14156580}};
  assert.deepEqual(attempt(), expected);
  assert.deepEqual(attempt(d => d.heroNames[7] = 'rubick'), expected);
  const corrupt = [
    d => d.battle.flights.pop(),
    d => d.battle.flights.push(structuredClone(d.battle.flights[0])),
    d => d.battle.casts.pop(),
    d => d.battle.casts[0][2]++,
    d => d.battle.casts[0][5]++,
    d => d.battle.casts[0][0]++,
    d => d.creeps.tracks[0][4] = 1571267,
    (d, f) => f[8]++,
    (d, f) => f[9]++,
    (d, f) => f[0]++,
    (d, f) => f[1]--,
    (d, f) => f[6] = 0
  ];
  for (const change of corrupt) assert.throws(() => attempt(change), assert.AssertionError);
  const incorrect = [
    (s, t) => { if (t === 1570500) s.casts.length = 0; },
    (s, t) => { if (t === 1571259) s.casts.push(s.casts[0]); },
    (s, t) => { if (t === 1571260) s.casts.push({key, cast:0}); },
    (s, t) => { if (t === 1571267) s.casts.push({key, cast:0, at:1571267}); },
    (s, t, side) => { if (side === 'dire') s.flights.push({key}); },
    (s, t, side) => { if (side === 'rad' && t === 1571533) s.hits.push({key}); },
    (s, t, side) => { if (side === 'all' && t === 1571532) s.actions.push({key}); }
  ];
  for (const change of incorrect) assert.throws(() => attempt(undefined, change), assert.AssertionError);
  console.log('PASS Shredder activation, copied ability and', corrupt.length + incorrect.length, 'mutations');
}

function real(d, open = load) {
  const model = open(d);
  for (const group of ['item', 'skill']) model.run('BattleIndex').select(model.index.p, group, 'all');
  model.index.p.layers.attacks = true;
  const shots = samples[d.id]({d});
  for (const f of shots) {
    const mid = Math.floor((f[0] + f[1]) / 2);
    const proof = project(d, model, f, mid, model.at(mid / 1000, 'all'));
    assert.deepEqual(proof, {incoming:{key, from:f[0], handle:f[9], cast:-1, targetHandle:f[8]}});
  }
  d.battle.flights.splice(d.battle.flights.indexOf(shots[0]), 1);
  assert.throws(() => samples[d.id]({d}), assert.AssertionError);
  console.log('PASS', d.id, shots.length, 'creep targets and omitted bullet');
}

if (require.main === module) {
  if (!process.argv[2]) synthetic();
  for (const input of process.argv.slice(2)) {
    real(JSON.parse(fs.readFileSync(input)));
    global.gc?.();
  }
}
module.exports = {real};
