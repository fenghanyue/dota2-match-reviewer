'use strict';
const assert = require('node:assert/strict');
const {index} = require('./miner-serial.cjs');
const {begin} = require('./auras.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const key = 'eimermole_miners_aura';
const kind = 'modifier_eimermole_miners';
function test() {
  // The two actual link rows in 9166639742 have compacted dictionary keys
  // here. Their row order must not affect selection.
  const names = [kind, key, 'tidehunter_anchor_hero', 'tidehunter_anchor_smash'];
  const aura = [1164933, 0, 0, -1, 3687394, 42840, 3310864, 3687394, 1, 1168733, 500, 3850621];
  const particle = [2172567, 4, 2, 4, 0, 42840, 12600741, 12600741, 3, 2172842, 275, 3671464, 15, 439];
  const s = {kind, skill:key, target:0, auraSerial:42840};
  const raw = {slot:0, serial:42840, parent:3310864, caster:3687394, button:3850621, aura:3687394};
  const check = links => index({names, links})(s, raw);
  assert.equal(check([aura, particle]), aura);
  assert.equal(check([particle, aura]), aura);
  assert.throws(() => check([particle]), assert.AssertionError);
  assert.throws(() => check([aura, particle, aura]), assert.AssertionError);
  for (const i of [1, 2, 4, 5, 6, 7, 8, 11]) {
    const changed = aura.slice();
    changed[i]++;
    assert.throws(() => check([changed, particle]), assert.AssertionError);
  }

  const d = fixture(['phantom_lancer','earthshaker','rattletrap','jakiro','tidehunter'], names);
  d.duration = 2187.033;
  d.events.push(
    [43006, 1164.933, 'modifier_add', 'npc_dota_neutral_eimermole', 'phantom_lancer',
      kind, 1, .5, null, key, 5, null, 8],
    [43120, 1168.767, 'modifier_remove', 'npc_dota_neutral_eimermole', 'phantom_lancer',
      kind, 1, .5, null, key, 5, null, 8]);
  Object.assign(raw, {tick:43006, kind, from:1164933, end:1168733});
  for (const links of [[aura, particle], [particle, aura]]) {
    d.battle.links = links;
    const model = load(structuredClone(d));
    const rows = Array.from(model.run('statuses[0]')).filter(r => r.kind === kind);
    assert.equal(rows.length, 1);
    assert.deepEqual([rows[0].auraSerial, rows[0].from, rows[0].end], [42840, 1164.933, 1168.767]);
    const counts = Array(12).fill(0);
    const bySerial = new Map([[raw.serial, raw]]);
    const session = begin({d, b:d.battle, bySerial, seen:new Set(),
      ms:t => Math.round(t * 1000), record:() => counts});
    session.aura(rows[0]);
    assert.deepEqual(counts, [0,1,1,1,0,0,1,0,0,0,34,0]);
    assert.throws(() => session.aura(rows[0]), assert.AssertionError);
  }
}
test();
console.log('PASS Miners serial and particle, both input orders, two removal clocks and 12 mutations');
