// All 19 fish consumptions in this recording are logged and deliberately hidden.
'use strict';
const assert = require('node:assert/strict');
const key = 'item_tidehunter_fish';
const uses = [
  [175,289767], [462,641767], [530,727967], [648,848867], [945,1106567], [954,1111133],
  [996,1144200], [1769,1871400], [1782,1878967], [2213,2285634], [2230,2295267],
  [2559,2654500], [2580,2666400], [3008,3165700], [3018,3170733], [3098,3238000],
  [3112,3244000], [3114,3244200], [3122,3248667]
];
const times = uses.flatMap(([, t]) => [t-1, t, t+1, t+250]);
const steps = [...times, ...times.slice().reverse()].flatMap(ms => ['all', 'rad', 'dire'].map(side => [ms, side]));
function inspect({battle:b, heroNames, events}) {
  assert.equal(heroNames[8], 'tidehunter');
  const observed = b.casts.flatMap((c, i) => b.names[c[1]] === key ? [[i, c[0], c[2]]] : []);
  assert.deepEqual(observed, uses.map(([cast, ms]) => [cast, ms, 8]));
  assert.deepEqual(events.filter(e => e[2] === 'item' && e[5] === key)
    .map(e => [e[3], Math.round(e[1] * 1000)]), uses.map(([, ms]) => ['tidehunter', ms]));
}
function check({at}, {steps}) {
  const hidden = casts => assert.equal(casts.some(c => c.key === key), false);
  for (const [ms, side] of steps) hidden(at(ms / 1000, side).casts);
  assert.throws(() => hidden([{key, actor:8, cast:175}]), assert.AssertionError);
}
module.exports = {inspect, cases:{'9166249949':[[key, 'casts', {steps}, check]]}};
