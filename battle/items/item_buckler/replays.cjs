// 合成赤红甲后的移除事件仍然结束原来玄冥盾牌的光环。
'use strict';
const assert = require('node:assert/strict');
module.exports = {
  '9169723650'({run, slot, at, index}) {
    const j = slot('undying'), kind = 'modifier_item_buckler_effect';
    const rows = run('statuses')[j].filter(s => s.kind === kind && s.from === 1441.233);
    assert.equal(rows.length, 1);
    const [source] = rows;
    assert.equal(source.skill, 'item_buckler');
    assert.equal(source.auraSerial, 56164);
    assert.equal(source.removed, 1846.533);
    assert.equal(source.end, 1846.533);
    const settings = JSON.stringify(index.p);
    try {
      run('BattleIndex').select(index.p, 'state', 'all');
      const has = (ms, side) => !!at(ms / 1000, side).badges.get(j)?.some(b =>
        b.key === kind && b.skill === 'item_buckler');
      for (const side of ['all', 'rad', 'dire']) {
        assert.equal(has(1441232, side), false);
        assert.equal(has(1441233, side), side !== 'dire');
        assert.equal(has(1846533, side), false);
        assert.equal(has(1858834, side), false);
        assert.equal(has(1441233, side), side !== 'dire');
      }
    } finally {
      Object.assign(index.p, JSON.parse(settings));
    }
  }
};
