'use strict';
const assert=require('node:assert/strict');
module.exports={
 'all'({report,at,run}){
  const globals=run('highlights.filter(e=>["death","tower","aegis","roshan","barracks","buyback"].includes(e[2]))');
  for(const e of globals){
   const all=at(e[1]).globals;
   const target=all.find(g=>g.eventId===e.eventId);assert.ok(target,'missing public '+e.eventId);
   assert.equal(all.filter(g=>g.eventId===e.eventId).length,1);
   if(e[2]==='buyback')assert.equal(target.point,null);
   for(const side of ['rad','dire'])assert.deepEqual(at(e[1],side).globals,all);
  }
  report.markers=globals.length;
 },
 '9165034472'({index,at,slot,logs,snapshot}){
  assert.equal(logs.filter(e=>e[2]==='ability').length,3098);
  assert.equal(logs.filter(e=>e[2]==='item').length,879);
  const unseen=slot('shadow_demon');
  for(const side of ['rad','dire','all']){
   const atDeath=at(1571.333,side).globals.find(g=>g.h===unseen&&g.g==='death');
   assert.ok(atDeath?.point);
   assert.equal(JSON.stringify(atDeath),JSON.stringify(at(1572,side).globals.find(g=>g.eventId===atDeath.eventId)));
   assert.equal(index.hero(unseen,1571400,side),null);
   assert.ok(!at(1843.699,side).globals.some(g=>g.g==='roshan'));
   assert.ok(at(1843.7,side).globals.some(g=>g.g==='roshan'&&g.point));
  }
  const p=index.p;
  for(const layer of ['areas','flights','items','states']){
   p.layers[layer]=false;
   const s=at(1848.565);
   assert.ok(layer==='items'?!s.casts.some(c=>c.item)&&!s.moves.length:layer==='states'?!s.badges.size&&!s.cards.length:!s[layer].length);
   p.layers[layer]=true;
  }
  const dense=logs.filter(e=>e[1]>=2476&&e[1]<2481);
  for(const [kind,n] of [['ability',24],['item',5],['death',2]])assert.equal(dense.filter(e=>e[2]===kind).length,n);
  const scene=at(1848.565);
  const expected=snapshot(scene);
  for(const speed of [.25,1,2]){
   for(let t=1838;t<1858;t+=.08*speed)at(t);
   at(2478,'dire');at(2478,'rad');at(2477);at(1851.9);at(1843.5);
   assert.equal(snapshot(at(1848.565)),expected,'seek order affected map');
  }
 }
};
