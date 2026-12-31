'use strict';
// A kind-0 row has no skill. Its short tail and the omniscient view matter
// even when the same file also contains named tracking and linear flights.
const assert = require('node:assert/strict');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');

const track = [-1001,12000,13000, 200,200,0, 200,200,0, 200,200,0];
const wire = [1000,1600,-1,0,-1,0,-1,500,888,902,12000,13000,1000,track,15,0,0,0];
const rows = scene => JSON.parse(JSON.stringify(scene.flights));

function verify(actual, ms, side) {
  const visible = side === 'all' && ms >= 1000 && ms < 1600;
  assert.deepEqual(actual, visible ? [{
    actor: 0, target: -1, attack: true, head: [11000 + ms, 13000],
    tail: [Math.max(12000, 11000 + ms - 95), 13000],
    cast: -1, handle: 902, from: 1000, targetHandle: 888
  }] : [], 'attack at ' + ms + ' ' + side);
}

const d = fixture(['fixture_caster','fixture_opponent'], []);
d.battle.flights.push(wire);
const {at, run, index} = load(d);
assert.deepEqual([...index.modules], ['events_attack']);
run("BattleIndex.select(battle.p,'skill','none'); battle.p.layers.attacks=true");
const times = [999,1000,1050,1094,1095,1096,1200,1599,1600];
for (const ms of [...times, ...times.reverse(), 1599, 1000, 1200]) {
  for (const side of ['all','rad','dire']) verify(rows(at(ms / 1000, side)), ms, side);
}
const shown = rows(at(1.2));
assert.throws(() => verify(shown, 1200, 'rad'), assert.AssertionError);
assert.throws(() => verify([{...shown[0], tail:[12020,13000]}], 1200, 'all'), assert.AssertionError);
for (const layer of ['attacks','flights']) {
  index.p.layers[layer] = false;
  assert.deepEqual(rows(at(1.2)), []);
  index.p.layers[layer] = true;
  verify(rows(at(1.2)), 1200, 'all');
}

// An internal id in a replay must not register a normal attack or turn an
// unknown skill invisible. Both geometric results are from the v1 player.
for (const key of ['events_attack', 'events_attack_extra']) {
  const legacy = fixture(['fixture_caster','fixture_opponent'], [key]);
  const tracking = wire.slice();
  tracking[2] = 0;
  tracking[5] = 1;
  legacy.battle.flights.push(tracking,
    [1000,1600,0,0,-1,2,-1,500,888,903,12500,13000,0,900,0,0,600,0,100,150]);
  const player = load(legacy);
  assert.deepEqual([...player.index.modules], ['events_legacy']);
  player.run("BattleIndex.select(battle.p,'skill','all'); battle.p.layers.attacks=false; ReplayProfile.start()");
  const observed = rows(player.at(1.3));
  const modules = player.run('ReplayProfile.stop().modules');
  assert.equal(modules.find(m => m.name === 'event.events_legacy.scene').calls, 2);
  const base = {key, actor:0, target:-1, attack:false, cast:-1, from:1000};
  assert.deepEqual(observed, [
    {...base, head:[12300,13000], tail:[12120,13000], handle:902, targetHandle:888},
    {...base, head:[12500,13270], tail:[12500,13054], cone:[12500,13000,100,122.5], handle:903, targetHandle:0}
  ]);
  for (const side of ['rad','dire']) assert.deepEqual(rows(player.at(1.3, side)), []);
  player.run("BattleIndex.select(battle.p,'skill','none'); battle.p.layers.attacks=true");
  assert.deepEqual(rows(player.at(1.3)), []);
}
console.log('PASS ordinary attack, three views, 95 ms tail and untrusted legacy flight keys');
