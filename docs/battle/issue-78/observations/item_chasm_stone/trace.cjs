// The purchase itself must not create an active cast or a combat badge.
'use strict';
const assert = require('node:assert/strict');
const key = 'item_chasm_stone';
const times = [1850666,1850667,1850668,1850800,1851427,1852117,1892033];
const steps = [...times, ...times.slice().reverse()].flatMap(ms => ['all', 'rad', 'dire'].map(side => [ms, side]));
function inspect({purchases, heroNames, battle}) {
  assert.equal(heroNames[7], 'bex');
  const orders = purchases.filter(p => p[3] === 'chasm_stone');
  assert.deepEqual(orders, [[63788,1850.667,7,'chasm_stone']]);
  assert(!battle.casts.some(c => battle.names[c[1]] === key));
}
function casts({at}, {steps}) {
  const hidden = rows => assert(!rows.some(c => c.key === key));
  for (const [ms,side] of steps) hidden(at(ms / 1000, side).casts);
  assert.throws(() => hidden([{key, actor:7, from:1850667}]), assert.AssertionError);
}
function badges({at}, {steps}) {
  const hidden = rows => assert(!rows.some(s => s.skill === key || s.key === 'modifier_item_chasm_stone'));
  for (const [ms,side] of steps) hidden(at(ms / 1000, side).badges.get(7) || []);
  assert.throws(() => hidden([{skill:key, rank:1}]), assert.AssertionError);
}
module.exports = {inspect, cases:{'9165249190':[
  [key, 'casts', {steps}, casts],
  [key, 'badges', {steps, slot:7}, badges]
]}};
