// Inspect Sand King's neutral and enhancement together in a compact input frame.
'use strict';
const assert = require('node:assert/strict');
const key = 'item_dezun_bloodrite';
const times = [3380599,3380600,3380601,3380633,3380634,3380635,3510666];
const steps = [...times, ...times.slice().reverse()].flatMap(ms => ['all', 'rad', 'dire'].map(side => [ms, side]));
function inspect({itemKeys, frames, heroNames, summary, battle}) {
  assert.equal(heroNames[3], 'sand_king');
  assert.equal(itemKeys[37], 'dezun_bloodrite');
  const pair = ['dezun_bloodrite','enhancement_vampiric'];
  const frame = frames.find(f => f[0] === 108525);
  assert.equal(frame[1], 3380.6);
  assert.deepEqual(frame[2][3].at(-1), pair);
  assert.deepEqual(summary[3][13], pair);
  assert(!battle.casts.some(c => battle.names[c[1]] === key));
}
function casts({at}, {steps}) {
  const hidden = rows => assert(!rows.some(c => c.key === key));
  for (const [ms,side] of steps) hidden(at(ms / 1000, side).casts);
  assert.throws(() => hidden([{key, actor:3, from:3380600}]), assert.AssertionError);
}
function badges({at}, {steps}) {
  const hidden = rows => assert(!rows.some(s => s.skill === key || s.key === 'modifier_item_dezun_bloodrite'));
  for (const [ms,side] of steps) hidden(at(ms / 1000, side).badges.get(3) || []);
  assert.throws(() => hidden([{skill:key, rank:4}]), assert.AssertionError);
}
module.exports = {inspect, cases:{'9166189874':[
  [key, 'casts', {steps}, casts],
  [key, 'badges', {steps, slot:3}, badges]
]}};
