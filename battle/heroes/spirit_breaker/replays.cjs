// 录像 9165249190 的高速冲刺片段。相距不超过 70 ms 且距离不超过 520
// 的高速更新可以越过路径跳变。13d3fb0 在 1568.866 秒给出完整六点。
'use strict';
const assert = require('node:assert/strict');
const key = 'spirit_breaker_charge_of_darkness';
const earlier = [[12306, 15460], [12340, 15529], [12407, 15667], [12475, 15805], [12509, 15874]];
const end = [12515, 15943];
const times = [
  [1568865, [...earlier, [12514.820895522387, 15940.940298507463]]],
  [1568866, [...earlier, [12514.910447761195, 15941.970149253732]]],
  [1568867, [...earlier, end]],
  [1568899, [...earlier, end, end]],
  [1568900, [...earlier, end, end]],
  [1568933, null],
  [1569000, null]
];
module.exports = {
  '9165249190'({at}) {
    for (const [ms, points] of [...times, ...times.slice().reverse()]) {
      for (const side of ['all', 'rad', 'dire']) {
        const visible = !!points && side !== 'dire';
        const trails = at(ms / 1000, side).trails.filter(r => r.key === key);
        assert.equal(trails.length, Number(visible), side + ' at ' + ms);
        if (!visible) continue;
        assert.equal(trails[0].actor, 1);
        assert.deepEqual(Array.from(trails[0].trail, p => Array.from(p)), points, side + ' at ' + ms);
      }
    }
  }
};
