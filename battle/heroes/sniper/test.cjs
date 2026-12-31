// 首发可由不同角色施放。按来源实体、第一批弹道和被选中的目标句柄核对暗杀。
'use strict';
const assert = require('node:assert/strict');
const {begin} = require('./mechanics.cjs');
const key = 'sniper_assassinate', launch = 1150;
const cast = [1100, 0, 2, -1, 0, 101, 123, 995];
Object.assign(cast, {16: 3, 17: 222, 18: 333});
const first = [launch, 1450, 0, 2, -1, 1, 0, 101, 995, 888];
first[16] = 123;
const second = first.slice();
Object.assign(second, {0: launch + 1, 8: 661, 9: 889});
const icon = {cast: 0, actor: 2, key};
const shot = {cast: 0, actor: 2, key, from: launch, handle: 888, targetHandle: 995};
function inspect({shots = [shot], before = icon, icons = [icon], rows = [first, second]} = {}) {
  const seen = [], counters = [];
  const checks = begin({
    d: {id: 'assassinate'}, cells: [{flights: rows}],
    scene(t) {
      seen.push(t);
      return t < launch ? {casts: [before], flights: []} : {casts: icons, flights: shots};
    },
    fail: (_, t, name) => assert.fail(name + ' at ' + t)
  });
  checks.target(0, cast, key, {}, label => counters.push(label));
  assert.deepEqual(counters, ['首发可比']);
  assert.deepEqual(seen, [1149, 1150, 1150]);
}
inspect();
inspect({rows: [second, first]});
assert.throws(() => inspect({icons: []}), /missing cast at launch/);
assert.throws(() => inspect({icons: [{...icon, aim: [222, 333]}]}), /duplicate aim/);
assert.throws(() => inspect({before: {...icon, aim: [222, 333]}}), /premature aim/);
for (const forged of [{actor: 3}, {from: 1151}, {handle: 889}, {targetHandle: 661}, {cast: 1}]) {
  assert.throws(() => inspect({shots: [{...shot, ...forged}]}), /missing first shot/);
}
assert.throws(() => inspect({rows: [second]}), /首发与候选不同/);
inspect();
console.log('PASS Assassinate first volley and launch icon');
