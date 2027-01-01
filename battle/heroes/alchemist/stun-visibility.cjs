// A visible target can carry the stun even after the thrower leaves vision.
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {source} = require('../../../scripts/player-source.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const throwKey = 'alchemist_unstable_concoction_throw';
const mix = 'alchemist_unstable_concoction';
const stun = 'modifier_stunned';
const file = process.argv[2];
const replay = file ? JSON.parse(readFileSync(file)) : fixture(['mirana', 'alchemist'], [throwKey, mix, stun]);
const view = load(replay);
view.run(source('battle-draw.js'));
const render = view.run('index => BattleDraw.createBadgeView(BattleDraw.dispatch(index.active), BattleDraw.catalog)');
const target = view.slot('mirana');
const pin = {u:180, v:140};
function verify(index, skill, checkpoints) {
 const badge = render(index);
 for (const [ms, expected, hiddenSide] of [...checkpoints, ...checkpoints.slice().reverse(), ...checkpoints]) {
  for (const side of ['dire','all','rad']) {
   const scene = index.at(ms / 1000, side), marks = scene.badges.get(target);
   const html = badge(marks, scene, pin, [pin], 36, 500, 300);
   const where = [skill, ms, side].join(' ');
   if (!expected || (file && side === 'rad')) {
    assert.equal(marks, undefined, where);
    assert.equal(html, '', where);
    continue;
   }
   assert.equal(marks.length, 1, where);
   const [mark] = marks;
   assert.equal(mark.remaining, expected, where);
   assert.equal(mark.detail, 'alchemist-stun', where);
   assert.equal(mark.rank, 1, where);
   if (side === hiddenSide) {
    assert.equal(mark.key, null, where);
    assert.equal(mark.skill, null, where);
    assert.equal(mark.label, '眩晕', where);
    assert.equal(html, '<span class="mapState mapStateIcon mapStateDetail" aria-label="眩晕 · 剩余 ' +
      expected + ' 秒">✦<small>' + expected + '</small></span>', where);
   } else {
    assert.equal(mark.key, stun, where);
    assert.equal(mark.skill, skill, where);
    assert.equal(mark.label, '不稳定化合物 · 眩晕', where);
    assert.ok(html.includes('class="mapState mapStateIcon mapStateDetail mapStateDetail-alchemist-stun"'), where);
    assert.ok(html.includes('aria-label="不稳定化合物 · 眩晕 · 剩余 ' + expected + ' 秒"'), where);
    assert.ok(html.includes('src="assets/spell-' + skill + '.png"'), where);
   }
  }
 }
}
if (file) {
 assert.equal(String(replay.id), '9168709901');
 const battle = replay.battle, link = battle.links[630];
 assert.equal(target, 8);
 assert.deepEqual(link, [899867,8,23,3,16777215,59429,5669198,1836420,54,902367,2500,6849931,14]);
 assert.equal(battle.names[link[2]], stun);
 assert.equal(battle.names[link[8]], throwKey);
 verify(view.index, throwKey, [
  [899866], [899867,'2.5','dire'], [899868,'2.5','dire'], [900100,'2.3','dire'],
  [900900,'1.5','dire'], [901948,'0.4','dire'], [902366,'0.1','dire'], [902367]
 ]);
} else {
 const create = view.run('rows => BattleIndex.create(data, [rows, []], [], [])');
 for (const skill of [mix,throwKey]) {
  const effect = {actor:'alchemist',skill,kind:stun,target,from:1,end:2,expectedEnd:2.5,mask:15,benefit:false};
  verify(create([effect]), skill, [
   [999], [1000,'1.5'], [1199,'1.3'], [1200,'1.3','rad'], [1799,'0.7','rad'],
   [1800,'0.7'], [1999,'0.5'], [2000]
  ]);
 }
}
console.log('PASS Alchemist stun visibility, source art, boundaries and repeated seeks', replay.id);
