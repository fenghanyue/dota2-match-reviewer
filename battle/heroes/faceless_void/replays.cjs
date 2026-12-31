'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({index,at,run,slot,b,ref,casts,marks,by,match}){
  const chrono='faceless_void_chronosphere',freeze='modifier_'+chrono+'_freeze';
  const actors=['juggernaut','techies','invoker','windrunner','dragon_knight'].map(slot).sort();
  const voidId=slot('faceless_void');
  assert.equal(casts(chrono).length,9);
  const zones=b.regions.filter(r=>ref(r)===chrono);
  assert.equal(zones.length,9);
  assert.ok(zones.every(z=>z[6]===500&&(z[9]&7)===7));
  assert.equal(new Set(zones.map(z=>z[2])).size,9);
  assert.equal(index.hero(voidId,1843700,'rad'),null);
  assert.ok(index.hero(voidId,1843867,'rad'));
  assert.equal(by(at(1845.8).areas,chrono).length,0);
  assert.equal(by(at(1845.867).areas,chrono).length,1);
  assert.equal(by(at(1845.867).casts,chrono).length,1);
  assert.deepEqual(marks(at(1845.867),freeze),actors);
  assert.deepEqual(marks(at(1847.2),freeze),actors);
  const scene=at(1848.565);
  {
   const k=chrono,x=13734.28,y=18048.36,radius=500;
   const [z]=by(scene.areas,k);assert.ok(z,k);assert.equal(z.radius,radius);
   match(z.point[0],x,.03);match(z.point[1],y,.03);
  }
  assert.equal(scene.cards.length,1);assert.equal(scene.cards[0].count,5);match(scene.cards[0].remaining,2052);
  assert.deepEqual(marks(scene,freeze),actors);
  const p=index.p;
  p.overrides['skill:'+chrono]=false;
  assert.equal(by(at(1845.867).areas,chrono).length,0);assert.deepEqual(marks(at(1845.867),freeze),actors);
  delete p.overrides['skill:'+chrono];
  for(const [t,n] of [[1849.166,5],[1849.167,4],[1849.999,4],[1850,3],[1850.666,3],[1850.7,3],[1850.767,0]]){
   const s=at(t);
   assert.equal(marks(s,freeze).length,n,'freeze '+t);
   if(t<1850.667)assert.equal(s.cards[0].count,n);
   else assert.ok(!by(s.areas,chrono).length&&!s.cards.length);
  }
  const states=run('statuses');
  const freezeRows=states.flat().filter(o=>o.kind===freeze&&o.from===1845.867);
  assert.deepEqual(Array.from(freezeRows,r=>r.end).sort(),[1849.267,1850.133,1850.767,1850.767,1850.767]);
  for(const i of actors) {
   const html=run('view="all";seekTime=1848.565;statusIcons('+i+')');
   assert.match(html,/时间结界/);assert.ok(!html.match(/时间结界[^"]{0,10}剩余/));
  }
 }
};
