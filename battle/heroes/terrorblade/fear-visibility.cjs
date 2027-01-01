// A missing actor must not mask the target team's existing fear label.
'use strict';
const assert = require('node:assert/strict');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {source} = require('../../../scripts/player-source.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const skill = 'terrorblade_terror_wave', kind = 'modifier_terrorblade_fear';
const {run} = load(fixture(['sven','terrorblade'], [skill,kind]));
run(source('battle-draw.js'));
const create = run('state => BattleIndex.create(data, [[state], []], [], [])');
const render = run('g => BattleDraw.createBadgeView(BattleDraw.dispatch(g.active), BattleDraw.catalog)');
const pin = {u:150,v:120};
for (const actor of ['terrorblade','']) {
 const game = create({actor,skill,kind,target:0,from:1,end:2,expectedEnd:2,mask:15,benefit:false});
 const badge = render(game);
 for (const [ms,clock] of [[999],[1000,'1.0'],[1200,'0.8'],[1999,'0.1'],[2000],[1200,'0.8'],[999],[1999,'0.1']]) {
  for (const side of ['rad','dire','all']) {
   const where = [actor,side,ms].join(' ');
   const scene = game.at(ms / 1000, side), marks = scene.badges.get(0);
   const html = badge(marks,scene,pin,[pin],36,480,320);
   if (!clock) {
    assert.equal(marks,undefined,where);
    assert.equal(html,'',where);
    continue;
   }
   assert.equal(marks.length,1,where);
   const [fear] = marks;
   assert.equal(fear.detail,'tb-fear',where);
   assert.equal(fear.remaining,clock,where);
   if (!actor && side === 'dire') {
    assert.equal(fear.label,'眩晕',where);
    assert.equal(fear.skill,null,where);
    assert.equal(fear.key,null,where);
    assert.equal(html,'<span class="mapState mapStateIcon mapStateDetail" aria-label="眩晕 · 剩余 ' +
     clock + ' 秒">✦<small>' + clock + '</small></span>',where);
   } else {
    assert.equal(fear.label,'恐惧',where);
    assert.equal(fear.skill,skill,where);
    assert.equal(fear.key,kind,where);
    assert.ok(html.includes('mapStateDetail-tb-fear'),where);
    assert.ok(html.includes('src="assets/spell-terrorblade_terror_wave.png"'),where);
    assert.ok(html.includes('恐惧 · 剩余 ' + clock + ' 秒'),where);
   }
  }
 }
}
console.log('PASS Terror Wave fear, missing actor, team disclosure and repeated seeks');
