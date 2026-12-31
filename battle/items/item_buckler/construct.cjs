// #9169723650 原始的三条日志和两条实体记录。固定血量以单独检查光环的移除边界。
'use strict';
const assert = require('node:assert/strict');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
function check(load) {
  const kind = 'modifier_item_buckler_effect';
  const d = fixture(['shadow_demon', 'luna', 'magnataur', 'undying'], [kind, 'item_buckler', 'item_crimson_guard']);
  d.id = '9169723650';
  d.teams = [2, 2, 2, 2];
  d.mapBuild = 'dota_v7057';
  d.duration = 2383.033;
  d.events = [
    [49726, 1441.233, 'modifier_add', 'undying', 'undying', kind, 0, 0.5, null, 'item_buckler', 5, null, 8],
    [61886, 1846.533, 'modifier_remove', 'undying', 'undying', kind, 0, 0.5, null, 'item_crimson_guard', 15, null, 8],
    [62254, 1858.834, 'modifier_add', 'undying', 'undying', kind, 0, 0.5, null, 'item_crimson_guard', 5, null, 8]
  ];
  d.battle.links = [
    [1441200, 3, 0, 3, 1901966, 56164, 1901966, 1901966, 1, 1846533, 500, 2983612],
    [1858800, 3, 0, 3, 1901966, 74769, 1901966, 1901966, 2, -1, 500, 330453]
  ];
  const {at, index, run} = load(d);
  run('BattleIndex').select(index.p, 'state', 'all');
  const buffs = run('statuses')[3].filter(s => s.kind === kind);
  assert.equal(buffs.length, 2);
  assert.equal(buffs[0].removed, 1846.533);
  assert.equal(buffs[0].auraSerial, 56164);
  assert.equal(buffs[1].auraSerial, 74769);
  const active = t => at(t, 'all').badges.get(3)?.find(v => v.key === kind)?.skill;
  assert.equal(active(1846.532), 'item_buckler');
  assert.equal(active(1846.533), undefined);
  assert.equal(active(1858.834), 'item_crimson_guard');
  assert.equal(active(1846.532), 'item_buckler');
}
if (require.main === module) check(require('../../../scripts/battle-tests/player.cjs').load);
module.exports = {check};
