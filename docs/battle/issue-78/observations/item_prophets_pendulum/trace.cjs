// This item supplied stack changes without a modifier-add interval.
'use strict';
const assert = require('node:assert/strict');
const key = 'item_prophets_pendulum', kind = 'modifier_item_prophets_pendulum';
const times = [2293299, 2293300, 2293301, 2718999, 2719000, 2719001];
const steps = [...times, ...times.slice().reverse()].flatMap(ms => ['all', 'rad', 'dire'].map(side => [ms, side]));
function inspect({events, heroNames}) {
  assert.equal(heroNames[8], 'shadow_demon');
  const updates = events.filter(e => e[9] === key);
  assert.equal(updates.length, 175);
  assert(updates.every(e => e[2] === 'modifier_stack_event' && e[5] === kind));
  assert.deepEqual(updates[0], [75740,2293.3,'modifier_stack_event','shadow_demon','shadow_demon',kind,63,-1,null,key,10,null]);
  assert.equal(updates.at(-1)[1], 2719);
}
function check({at}, {steps}) {
  const clear = badges => assert(!badges.some(s => s.key === kind || s.skill === key));
  for (const [ms, side] of steps) clear(at(ms / 1000, side).badges.get(8) || []);
  assert.throws(() => clear([{key:kind, skill:key, rank:63}]), assert.AssertionError);
}
module.exports = {inspect, cases:{'9165034472':[[key, 'badges', {slot:8,steps}, check]]}};
