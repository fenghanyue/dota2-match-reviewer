// 同对象同句柄的离子外壳刷新后会短时重叠。起始时间决定各自对应的轨迹。
'use strict';
const assert = require('node:assert/strict');
const {begin} = require('./vision.cjs');
const older = [100, 205, 0, 2, 8, 711, 0, 0, 0, 0, [100, 11, 21, 3, 194, 12, 22, 3]];
const newer = [190, 400, 0, 2, 8, 711, 0, 0, 0, 0, [190, 31, 41, 3, 200, 32, 42, 1]];
const shell = (from, x, y) => ({key: 'dark_seer_ion_shell', handle: 711, from, point: [x, y]});
const old = shell(100, 12, 22), fresh = shell(190, 32, 42);
function inspect(t, units, team = 1, hidden = -1) {
  const b = {seerUnits: [older, newer]};
  const checks = begin({
    d: {id: 'overlap'}, b,
    moments: (rows, width) => {assert.equal(rows, b.seerUnits); assert.equal(width, 24);},
    known: (actor, ms) => actor === 2 && ms !== hidden,
    visible: (mask, view) => (mask & view) !== 0
  });
  checks.scene({s: {seerUnits: units}, t, team});
}
for (const t of [200, 204, 194, 193, 199, 200]) {
  inspect(t, [t < 194 ? shell(100, 11, 21) : old, t < 200 ? shell(190, 31, 41) : fresh]);
}
inspect(199, [old, shell(190, 31, 41)], 2);
inspect(200, [old], 2);
inspect(205, [fresh]);
assert.throws(() => inspect(200, [old, fresh], 2), assert.AssertionError);
assert.throws(() => inspect(205, [old, fresh]), /unverified copy/);
assert.throws(() => inspect(189, [fresh]), /unverified copy/);
assert.throws(() => inspect(400, [fresh]), /unverified copy/);
assert.throws(() => inspect(200, [shell(190, 12, 22)]), assert.AssertionError);
for (const hidden of [190, 200]) assert.throws(() => inspect(200, [fresh], 1, hidden), assert.AssertionError);
console.log('PASS Ion Shell refresh, overlap, visibility and rewind');
