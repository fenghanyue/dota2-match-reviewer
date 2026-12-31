// 跳跃触发的推进伤害须落在同一攻击、同一目标、同一毫秒。普通推进独立核对。
'use strict';
const assert = require('node:assert/strict');
const {begin} = require('./measure.cjs');
const names = ['enchantress_bunny_hop', 'enchantress_impetus'];
const leap = [450, 0, 1, -1, 0, 131];
const damage = [755, 1, 1, 7, 0, 0, 0, 0, 292, 40, 0, 0, 0, 5];
const shot = [520, 755, 1, 1, 7, 0, 5, 131, 292, 201, 0, 0, 0, 0, 0, 4];
function inspect({flight = {}, hit = {}, cast = leap, hero = 'enchantress'} = {}) {
  const b = {names, flights: [Object.assign(shot.slice(), flight)]};
  const rule = begin({d: {heroNames: ['other', hero]}, b, key: c => names[c[1]]});
  rule.hit(names[1], Object.assign(damage.slice(), hit), cast);
}
inspect();
inspect({cast: [450, 1, 1, 7, 0, 131], flight: {1: 756}});
for (const flight of [{1: 754}, {1: 756}, {2: 0}, {3: 2}, {4: 8}, {5: 1}, {6: 6}, {7: 130}, {8: 291}, {15: 3}]) {
  assert.throws(() => inspect({flight}), /Sproink attack/);
}
for (const hit of [{2: 0}, {3: -1}, {9: 0}]) assert.throws(() => inspect({hit}), /Sproink attack/);
assert.throws(() => inspect({hero: 'other'}), /Sproink attack/);
console.log('PASS Sproink and Impetus attack ownership');
