'use strict';
module.exports=function examples(
 {hero,assert,targets,interruptedPulls,wave,marks,rp,waves,horn,skewer,empower,dash},
 id,d,{at,slot,index}){
 const b=d.battle,j=slot(hero);
 const victims=(time,role,heroes,key)=>assert.deepEqual(targets(at(time),role,key),heroes.map(slot).sort(),id+' '+role+' '+time);
 const hit=(k,h,from,end)=>b.hits.filter(r=>r[2]===j&&b.names[r[1]]===k&&r[3]===slot(h)&&r[0]>=from&&r[0]<=end);
 const cast=(k,t)=>b.casts.findIndex(c=>c[2]===j&&b.names[c[1]]===k&&c[0]===t);
 for(const [t,name,x,y,escape] of interruptedPulls[id]||[]){
  const target=slot(name);
  const m=b.moves.find(m=>m[1]===t&&m[3]===target&&b.names[b.casts[m[2]][1]]===wave);
  assert.ok(m&&m[0]<t&&b.casts[m[2]][2]===j,id+' '+name+' '+t);
  assert.deepEqual(m.slice(6,8),[x,y]);
  assert.ok(d.events.some(e=>Math.round(e[1]*1000)===t&&!e[11]&&(escape?
   e[2]==='ability'&&e[3]===name&&e[5]===escape:e[2]==='death'&&e[4]===name)));
  assert.ok(index.alive(target,t-1));
  assert.equal(index.alive(target,t),!!escape);
  assert.equal(index.hero(target,t,'all'),null);
  const same=v=>v.cast===m[2]&&v.target===target;
  const previous=marks(at((t-1)/1000),'pull',wave).find(same);
  assert.ok(previous&&!previous.ended);
  assert.deepEqual(Array.from(previous.dest),[x,y]);
  for(const side of ['all','rad','dire'])for(const offset of [0,1,359]){
   const s=at((t+offset)/1000,side);
   assert.ok(!s.magnus.some(same)&&!s.moves.some(v=>v.cast===m[2]&&v.actor===target));
  }
 }
 if(id==='9169282064'){
  const t=4210034,i=cast(rp,t),target=slot('pudge');
  const m=b.moves.find(m=>m[2]===i&&m[3]===target);
  assert.deepEqual(m.slice(0,2),[t,t]);
  assert.deepEqual(m.slice(4,8),[15729,15635,15729,15655]);
  assert.ok(d.events.some(e=>Math.round(e[1]*1000)===t&&e[2]==='death'&&e[4]==='pudge'&&e[5]===rp));
  assert.ok(index.alive(target,t-1)&&!index.alive(target,t));
  for(const side of ['all','rad','dire']){
   const s=at(t/1000,side);
   assert.ok(!s.magnus.some(v=>v.cast===i&&v.target===target)&&!s.moves.some(v=>v.cast===i&&v.actor===target));
  }
 }
 if(id==='9166828402'){
  assert.deepEqual(targets(at(912.1,'rad'),'carry'),[slot('bristleback')]);
  assert.equal(marks(at(912.8,'rad'),'carry').length,0);
  assert.equal(marks(at(912.933,'rad'),'carry').length,0);
  assert.ok(marks(at(912.933,'dire'),'carry')[0].ended);
  const instant=at(1821.933);
  assert.equal(marks(instant,'ring')[0].count,2);
  assert.equal(marks(instant,'gather').length,2);
  victims(1821.933,'stun',['snapfire']);
  const i=cast(wave,2865067),f=b.flights.filter(r=>r[6]===i).sort((a,b)=>a[0]-b[0]);
  assert.equal(b.casts[i][3],slot('bristleback'));
  assert.deepEqual(f.map(r=>[r[0],r[1]]),[[2865067,2865867],[2865867,2866800]]);
  assert.deepEqual(hit(wave,'bristleback',2865067,2866800).map(r=>[r[0],r[9]]),[[2865200,234],[2866367,234]]);
  assert.deepEqual(Array.from(waves(at(2865.867))[0].head),f[1].slice(10,12));
  assert.equal(waves(at(2865.866))[0].returning,false);
  assert.equal(waves(at(2865.867))[0].returning,true);
  assert.equal(waves(at(2866.8)).length,0);
  for(const t of [2865.2,2866.367])victims(t,'pull',['bristleback']);
  for(const t of [2865.199,2865.4,2866.366,2866.567])victims(t,'pull',[]);
  assert.deepEqual(Array.from(marks(at(2866.4),'pull')[0].trail[0]),[20029,18343]);
 }
 if(id==='9167119976'){
  victims(1427.667,'toss',['axe']);victims(1428.132,'toss',['axe']);
  victims(1428.133,'carry',['axe']);victims(1428.133,'stun',['axe']);
  assert.equal(marks(at(1428.133),'toss').length,0);
  const prior=b.moves.find(r=>r[2]===cast(horn,1427667)&&r[3]===slot('axe'));
  assert.deepEqual(prior.slice(6,8),[17965,17560]);
  assert.deepEqual(Array.from(marks(at(1428.133),'carry')[0].trail[0]),prior.slice(6,8));
  victims(1428.899,'stun',['axe']);victims(1428.9,'stun',[]);victims(1429.366,'carry',['axe']);victims(1429.367,'carry',[]);
  victims(1920.967,'toss',['terrorblade','huskar']);
  const two=b.moves.filter(r=>r[2]===cast(horn,1920800));
  assert.equal(two.length,2);assert.notDeepEqual(two[0].slice(6,8),two[1].slice(6,8));
  assert.equal(marks(at(746.6),'dash').length,0);
 }
 if(id==='9166522960'){
  const i=cast(skewer,1424933),sky='skywrath_mage';
  assert.ok(b.casts[i][10]&4);
  assert.deepEqual(hit(skewer,sky,1424933,1426733).map(r=>r[9]),[26,26,26,26,373]);
  assert.equal(b.moves.filter(r=>r[2]===i&&r[3]===slot(sky)).length,1);
  for(const t of [1424.933,1425.034,1425.367,1426.3,1426.4,1426.732]){
   victims(t,'carry',[sky]);assert.equal(marks(at(t),'dash').length,1);
   assert.ok(!at(t).hits.some(h=>h.key===skewer));
  }
  victims(1426.733,'carry',[]);victims(1523.267,'touch',['omniknight']);victims(1523.267,'carry',[]);
  victims(1523.7,'carry',[]);victims(1523.7,'touch',[]);
 }
 if(id==='9169799833'){
  // Tricks of the Trade interrupts one pull. Blink Strike preempts the
  // other one and hands the real post-blink position to Skewer.
  const riki=slot('riki');
  const first=b.moves.find(m=>m[0]===197333&&m[3]===riki&&b.names[b.casts[m[2]][1]]===wave);
  assert.deepEqual(first.slice(6,8),[11041,20355]);
  assert.ok(!b.moves.some(m=>m[0]===579700&&m[3]===riki&&b.names[b.casts[m[2]][1]]===wave));
  assert.deepEqual(Array.from(marks(at(579.767),'carry').find(m=>m.target===riki).trail[0]),[10033,21978]);
 }
 if(id==='9167618065'){
  const buff=cast(empower,1302067),prefs=index.p;
  assert.equal(b.casts[buff][3],slot('luna'));
  assert(!at(1302.067).casts.some(c=>c.cast===buff));
  prefs.overrides['skill:'+empower]=true;
  assert(at(1302.067).casts.some(c=>c.cast===buff));
  assert(!at(1302.067).magnus.some(m=>m.key===empower));
  delete prefs.overrides['skill:'+empower];
  for(const t of [2377433,2838034]){
   assert.ok(!b.moves.some(m=>Math.abs(m[0]-t)<2&&m[3]===slot('legion_commander')));
   assert.ok(!marks(at((t+20)/1000),'pull').some(m=>m.target===slot('legion_commander')));
  }
  const three=['legion_commander','invoker','omniknight'],four=[...three,'faceless_void'];
  assert.equal(marks(at(2174.9),'ring')[0].count,4);
  assert.equal(marks(at(2174.9),'gather').length,4);
  assert.equal(marks(at(2175.5),'ring').length,0);
  assert(!at(2175.5).casts.some(c=>c.key===rp));
  victims(2175.5,'stun',four);
  victims(2174.899,'stun',[]);victims(2174.9,'stun',four);victims(2176.2,'dash',[hero]);
  victims(2176.232,'carry',[]);victims(2176.233,'carry',three.slice(0,1));
  victims(2176.334,'carry',three.slice(0,2));victims(2176.334,'touch',['faceless_void']);
  victims(2176.367,'carry',three);victims(2177.433,'carry',three);victims(2177.434,'carry',[]);
  for(const t of [2176334,2177000,2177434]){
   assert.deepEqual(Array.from(index.hero(slot('faceless_void'),t,'all')).map(Math.round),[18922,22122]);
   victims(t/1000,'stun',four);
  }
  assert.equal(b.casts[cast(wave,2177767)][11],5);
  victims(2177.85,'pull',three);victims(2178.399,'stun',four);victims(2178.4,'stun',[]);
 }
 if(id==='9167179997'){
  const i=cast(skewer,2707700);
  assert.ok(!b.links.some(r=>r[13]===i&&b.names[r[2]]===dash));
  assert.ok(b.moves.some(m=>m[2]===i&&m[3]===slot('rubick')&&m[1]===2707767));
  for(const t of [2707.734,2707.767]){
   victims(t,'touch',['rubick']);victims(t,'carry',[]);victims(t,'dash',[]);
  }
 }
 if(id==='9167179997'||id==='9169723650'){
  const t=id==='9167179997'?2709200:1606033;
  const i=b.casts.findIndex(c=>c[0]===t&&c[2]===slot('rubick')&&b.names[c[1]]===rp);
  assert.ok(i>=0&&(b.casts[i][10]&1));
  assert.ok(!at(t/1000).magnus.some(m=>m.cast===i));
 }
 if(id==='9169799958'){
  // Drow dies to the wave. Her nearby illusion still moves for 200 ms.
  const target=slot('drow_ranger'),i=cast(wave,1704500);
  assert.ok(i>=0);
  assert.ok(!b.moves.some(m=>m[2]===i&&m[3]===target));
  assert.ok(!marks(at(1704.6),'pull').some(m=>m.target===target));
 }
};
