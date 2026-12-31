// 开箱产生的飞刀既要有原生标记，也要能回查到同一把箱子的喷射位置。
'use strict';
const assert = require('node:assert/strict');
const {bind} = require('../../../scripts/battle-tests/measure/sessions.cjs');
const box = [920, 0, 4, -1, 0, 55];
const dagger = [1000, 1500, 1, 4, -1, 2, 3, 55, 0, 77, 119.2, 225.6, 600, 800, 0, 0, 1320];
dagger[20] = 8192;
const pop = [930, 1230, 3, 4, 100, 200, 225, 0, 0, 2048];
function inspect({row = {}, region = {}, cast = box} = {}) {
  const b = {names: ['ringmaster_the_box', 'ringmaster_impalement'], regions: [Object.assign(pop.slice(), region)]};
  const sessions = bind({b, key: c => b.names[c[1]]});
  const r = Object.assign(dagger.slice(), row);
  const check = sessions.flight(r);
  assert.equal(typeof check, 'function', 'native box flag');
  check(b.names[r[2]], r, cast);
}
inspect();
inspect({row: {10: 134, 11: 200, 12: 1000, 13: 0}});
inspect({row: {12: -800, 13: 600, 10: 74.4, 11: 219.2}});
for (const region of [{0: 929}, {2: 4}, {4: 102.1}, {6: 224}, {9: 0}]) {
  assert.throws(() => inspect({region}), /box dagger/);
}
for (const row of [{2: 0}, {3: 2}, {7: 56}, {12: 0, 13: 0}, {16: 1321}, {16: 0}]) {
  assert.throws(() => inspect({row}), /box dagger/);
}
for (const row of [{5: 1}, {20: 0}]) assert.throws(() => inspect({row}), /native box flag/);
assert.throws(() => inspect({cast: [920, 1, 4, -1, 0, 55]}), /box dagger/);
console.log('PASS Escape Act radial Impalement daggers');
require('./dependencies.cjs');
