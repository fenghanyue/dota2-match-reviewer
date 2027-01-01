// Dragon Tail must keep its clock without advertising an unseen caster.
'use strict';
const assert = require('node:assert/strict');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {source} = require('../../../scripts/player-source.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const skill = 'dragon_knight_dragon_tail', kind = 'modifier_stunned';
const {run} = load(fixture(['axe','dragon_knight'], [skill,kind]));
run(source('battle-draw.js'));
const create = run('hit => BattleIndex.create(data, [[hit], []], [], [])');
const game = create({actor:'dragon_knight',skill,kind,target:0,from:1,end:2.6,expectedEnd:2.6,mask:15,benefit:false});
const badge = run('index => BattleDraw.createBadgeView(BattleDraw.dispatch(index.active), BattleDraw.catalog)')(game);
const pin = {u:120,v:120};
const times = [[999],[1000,'1.6'],[1199,'1.4'],[1200,'1.4'],[1799,'0.8'],[1800,'0.8'],[2599,'0.1'],[2600]];
for (const [ms, clock] of [...times, ...times.slice().reverse(), ...times]) {
 for (const side of ['all','rad','dire']) {
  const where = side + ' ' + ms;
  const scene = game.at(ms / 1000, side);
  const marks = scene.badges.get(0);
  const html = badge(marks,scene,pin,[pin],36,480,320);
  if (!clock) {
   assert.equal(marks,undefined,where);
   assert.equal(html,'',where);
   continue;
  }
  assert.equal(marks.length,1,where);
  const hidden = side === 'rad' && ms >= 1200 && ms < 1800;
  assert.deepEqual({...marks[0]}, {
   key:hidden ? null : kind,skill:hidden ? null : skill,rank:1,benefit:false,
   detail:'dragon-tail',label:hidden ? '眩晕' : '神龙摆尾 · 眩晕',remaining:clock
  },where);
  if (hidden) {
   assert.equal(html,'<span class="mapState mapStateIcon mapStateDetail" aria-label="眩晕 · 剩余 ' +
    clock + ' 秒">✦<small>' + clock + '</small></span>',where);
  } else {
   assert.ok(html.includes('mapStateDetail-dragon-tail'),where);
   assert.ok(html.includes('src="assets/spell-dragon_knight_dragon_tail.png"'),where);
   assert.ok(html.includes('神龙摆尾 · 眩晕 · 剩余 ' + clock + ' 秒'),where);
  }
 }
}
console.log('PASS Dragon Tail visibility on both sides of the caster fog boundary');
