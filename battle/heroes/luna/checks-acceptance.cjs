'use strict';
module.exports=function acceptance(
 {assert,passive,glaive,zones,eclipse,hits,beam,marks,orbit,point},
 id,{at,slot,index},events){
 if(id==='9165559999'){
  const axe=slot('axe'),p=index.p;
  assert.equal(passive(at(91.233)).length,0);
  p.skillMode='all';
  assert.ok(passive(at(91.233)).length);
  assert.ok(at(91.233).hits.some(h=>h.key===glaive&&h.at===91233&&h.target===axe));
  p.skillMode='none';p.overrides['skill:'+glaive]=true;
  assert.ok(passive(at(91.233)).length);assert.equal(zones(at(1003.533)).length,0);
  p.skillMode='default';delete p.overrides['skill:'+glaive];
  assert.equal(zones(at(519.032)).length,0);
  for(const t of [519.033,519.867,521.533,522.167]){
   const s=at(t);
   assert.equal(zones(s,eclipse)[0].radius,675);
   assert.deepEqual(Array.from(hits(s),h=>[h.key,h.target,h.amount]),[[t===519.867?beam:eclipse,axe,161]]);
   assert.deepEqual(marks(s),t===519.867?[[axe,'0.6']]:[]);
  }
  assert.equal(hits(at(520.3)).length,0);
  assert.deepEqual(marks(at(520.466)),[[axe,'0.1']]);
  assert.deepEqual(marks(at(520.467)),[]);
  assert.equal(zones(at(522.799),eclipse).length,1);
  assert.equal(zones(at(522.8),eclipse).length,0);
  assert.equal(zones(at(999.799),orbit).length,0);
  const opened=zones(at(999.8),orbit)[0],mid=zones(at(1003.533),orbit)[0];
  assert.deepEqual([opened.radius,opened.remaining,mid.radius,mid.remaining],[230,5000,452,1267]);
  assert.notDeepEqual(point(opened),point(mid));
  assert.deepEqual(marks(at(1003.533)),[[axe,'0.6']]);
  assert.equal(hits(at(1003.533),beam)[0].target,axe);
  assert.equal(zones(at(1004.8),orbit).length,0);
 }
 if(id==='9166639742'){
  assert.equal(zones(at(1431.333),eclipse).length,1);
  assert.equal(zones(at(1431.999),orbit).length,0);
  assert.equal(zones(at(1432),orbit)[0].remaining,8000);
  for(const [time,name] of [[1431.333,'tidehunter'],[1431.967,'rattletrap'],[1432.567,'tidehunter'],
   [1433.2,'jakiro'],[1433.833,'jakiro'],[1435.067,'jakiro'],[1435.7,'earthshaker']]){
   const s=at(time);
   assert.deepEqual(Array.from(hits(s),h=>[h.key,h.target]),[[eclipse,slot(name)]]);
   assert.deepEqual(marks(s),[]);
  }
  for(const t of [1434.467,1436.333])assert.equal(hits(at(t)).length,0); // creeps
  assert.equal(zones(at(1433.2),eclipse)[0].remaining,3758);
  assert.equal(zones(at(1433.2),orbit)[0].remaining,6800);
  assert.equal(zones(at(1436.966)).length,2);
  assert.deepEqual(Array.from(zones(at(1436.967)),m=>m.key),[orbit]);
  assert.equal(zones(at(1440)).length,0);
 }
 if(id==='9166799984'){
  const riki=slot('riki');
  assert.deepEqual(Array.from(hits(at(1480.8),beam),h=>[h.target,h.amount]),[[riki,207]]);
  assert.deepEqual(marks(at(1480.832)),[[riki,'0.6']]);
  assert.deepEqual(marks(at(1480.833)),[]);
  assert.equal(hits(at(1480.833),beam).length,0);
  const first=zones(at(2417.467),orbit)[0];
  assert.deepEqual(point(first),[12160,22378]);assert.equal(first.radius,452);
  assert.deepEqual(point(zones(at(2417.467),eclipse)[0]),point(first));
  assert.deepEqual(Array.from(at(2417.467).casts.find(c=>c.key==='primal_beast_pulverize').aim),point(first));
  for(const time of [2417.467,2417.8,2418.434,2419.6]){
   const [x,y]=point(zones(at(time),orbit)[0]),[a,b]=index.hero(slot('primal_beast'),Math.round(time*1000),'all');
   assert.ok(Math.hypot(x-a,y-b)<331);
  }
  assert.equal(zones(at(2419.734)).length,0);
 }
 if(id==='9167179997'||id==='9168509880'||id==='9168402863'){
  const [t,target,one,two]=id==='9167179997'?[2296.834,'sand_king',189,189]:
   id==='9168509880'?[1974.833,'tiny',208,39]:[3684.3,'drow_ranger',242,242];
  const s=at(t);
  for(const [key,amount] of [[beam,one],[eclipse,two]]){
   const list=hits(s,key).filter(h=>h.target===slot(target)&&h.at===Math.round(t*1000));
   assert.equal(list.length,1);assert.equal(list[0].amount,amount);
  }
 }
 if(id==='9166999993'||id==='9168539206'){
  const [t,j,n]=id==='9166999993'?[1303.633,slot('slark'),185]:[1218.667,slot('bex'),148];
  assert.deepEqual(Array.from(hits(at(t),beam),h=>[h.target,h.amount]),[[j,n]]);
  assert.deepEqual(marks(at(t)),[]);
 }
 if(id==='9165893347'){
  const medusa=slot('medusa'),shaker=slot('earthshaker');
  const shots=t=>Array.from(hits(at(t),eclipse),h=>[h.at,h.target,h.amount,h.cast]);
  assert.deepEqual(shots(2113.599),[]);
  assert.deepEqual(shots(2113.6),[[2113600,medusa,5,-1]]);
  assert.deepEqual(shots(2113.633),[[2113600,medusa,5,-1],[2113633,medusa,5,-1]]);
  assert.deepEqual(shots(2113.86),[[2113633,medusa,5,-1]]);
  // Two distinct particles hit the very same hero on tick 106928.
  const pair=zones(at(3290.333),eclipse),double=[3290367,shaker,253,-1];
  assert.equal(pair.length,2);assert.notDeepEqual(point(pair[0]),point(pair[1]));
  assert.deepEqual(shots(3290.366),[]);
  assert.deepEqual(shots(3290.367),[double,double]);
  assert.deepEqual(marks(at(3290.367)),[]);
  assert.deepEqual(shots(3290.627),[]);
  assert.deepEqual(shots(3290.867),[[3290667,shaker,253,-1]]);
  assert.deepEqual(Array.from(hits(at(3290.867),beam),h=>[h.target,h.amount]),[[shaker,253]]);
  assert.deepEqual(marks(at(3290.867)),[[shaker,'1.1']]);
  assert.deepEqual(marks(at(3291.3)),[]);
  assert.equal(index.alive(shaker,3291300),false);
  assert.deepEqual(Array.from(zones(at(3293.5),eclipse),z=>z.cast),[pair[1].cast]);
  assert.equal(zones(at(3296),eclipse).length,0);
 }
 if(id==='9168562300'){
  const puck=slot('puck');
  // Puck dodges the wind-up with Phase Shift, then takes a later beam.
  const phase=events.filter(e=>e[4]==='puck'&&e[5]==='modifier_puck_phase_shift'&&
   (1193<=e[1]&&e[1]<=1196||1218<=e[1]&&e[1]<=1220));
  assert.deepEqual(phase.map(e=>[e[1],e[2]]),[[1193.533,'modifier_add'],[1195.433,'modifier_remove'],[1219.267,'modifier_add']]);
  for(const t of [1193.4,1193.533,1193.6,1194,1195.432,1195.433]){
   const s=at(t);
   assert.ok(!s.casts.some(c=>c.key===beam));
   assert.equal(hits(s,beam).length,0);
   assert.deepEqual(marks(s),[]);
  }
  assert.deepEqual(Array.from(hits(at(1198.467),beam),h=>[h.target,h.amount]),[[slot('monkey_king'),208]]);
  assert.equal(hits(at(1218.599),beam).length,0);
  assert.deepEqual(Array.from(hits(at(1218.6),beam),h=>[h.target,h.amount]),[[puck,21]]);
  assert.deepEqual(marks(at(1218.6)),[[puck,'0.6']]);
  assert.deepEqual(marks(at(1219.199)),[[puck,'0.1']]);
  assert.deepEqual(marks(at(1219.2)),[]);
  assert.deepEqual(marks(at(1219.267)),[]);
  // The carrier dies one tick before the particle vanishes. Orbit is on Luna.
  const seer=slot('dark_seer'),before=at(3249.566),last=zones(before,eclipse)[0];
  assert.equal(last.target,seer);
  assert.deepEqual(point(last),Array.from(index.hero(seer,3249566,'all')));
  assert.equal(last.remaining,1026);
  assert.equal(zones(before,orbit)[0].target,slot('luna'));
  assert.ok(!index.alive(seer,3249567));
  for(const t of [3249.567,3249.599,3249.6]){
   assert.deepEqual(Array.from(zones(at(t)),z=>z.key),[orbit]);
  }
 }
 if(id==='9168988955'){
  const targets=[slot('techies'),slot('void_spirit'),slot('juggernaut')];
  const first=at(2442.134),later=at(2442.267),triple=hits(first,beam);
  assert.equal(hits(at(2442.133),beam).length,0);
  assert.equal(new Set(triple.map(h=>h.cast)).size,1);
  assert.deepEqual(Array.from(triple,h=>[h.target,h.amount]).sort(),targets.map((j,i)=>[j,[204,194,241][i]]));
  assert.deepEqual(marks(first),targets.map(j=>[j,'1.1']));
  assert.deepEqual(marks(later),targets.slice(1).map(j=>[j,'1.0']));
  assert.deepEqual(Array.from(hits(later,eclipse),h=>[h.target,h.amount]),[[slot('void_spirit'),194]]);
  assert.deepEqual(marks(at(2443.266)),targets.slice(1).map(j=>[j,'0.1']));
  assert.deepEqual(marks(at(2443.267)),[]);
 }
 if(id==='9167749591'){
  assert.deepEqual(marks(at(0)),[[slot('bex'),'0.4']]);
  assert.deepEqual(marks(at(.466)),[[slot('bex'),'0.1']]);
  assert.deepEqual(marks(at(.467)),[]);
  assert.equal(hits(at(0),beam).length,0);
  assert.equal(hits(at(2036.6),eclipse).filter(h=>h.at===2036600).length,0);
  assert.equal(hits(at(2476.933)).length,0);
  // A 3-point deferred loss and a 54-point impact share one tick and victim.
  const same=hits(at(2614),eclipse).filter(h=>h.at===2614000&&h.target===slot('dawnbreaker'));
  assert.deepEqual(Array.from(same,h=>h.amount),[54]);
 }
 if(id==='9169723650'){
  const s=at(1749.4);
  assert.ok(s.actions.some(a=>a.key==='item_sphere'&&a.actor===slot('ember_spirit')));
  assert.equal(hits(s,beam).length,0);
  assert.deepEqual(marks(s),[]);
 }
 if(id==='9167618065'){
  const s=at(705.633);
  assert.deepEqual(Array.from(hits(s,eclipse),h=>[h.target,h.amount]),[[slot('legion_commander'),159]]);
  assert.equal(zones(s,eclipse).length,0);
  assert.equal(zones(at(706),eclipse).length,0);
  const dark=at(1997.5);
  assert.ok(dark.casts.some(c=>c.key==='lycan_howl'&&c.scope==='全图'));
  assert.equal(zones(dark,eclipse)[0].from,1996634);
  assert.equal(zones(at(2004.133),eclipse).length,1);
  assert.equal(zones(at(2004.134),eclipse).length,0); // temporary night lasts longer
 }
 if(id==='9168402863'){
  const ground=zones(at(1374.333),eclipse)[0];
  assert.equal(ground.target,null);
  assert.ok(Math.hypot(ground.point[0]-8248.675,ground.point[1]-14888.049)<.01);
  assert.deepEqual(point(zones(at(1376),eclipse)[0]),point(ground));
  const ally=zones(at(2082.8),eclipse)[0];
  assert.equal(ally.target,slot('pudge'));
  assert.deepEqual(point(ally),Array.from(index.hero(slot('pudge'),2082800,'all')));
  assert.notDeepEqual(point(zones(at(2085),eclipse)[0]),point(ally));
  assert.equal(zones(at(3167.3),eclipse)[0].target,slot('luna'));
 }
 if(id==='9167910844'){
  // Pendulum deductions keep the original ability name. Four of the
  // ticks occur inside Eclipse but have no new beam impact on Ringmaster.
  for(const [start,amount,counts] of [[2682167,7,[3,4,4,3]],[3105933,9,[1,1,1,1,1,1]]]){
   for(const [i,count] of counts.entries()){
    const ms=start+1000*i,rows=events.filter(e=>e[4]==='ringmaster'&&!e[11]&&Math.round(e[1]*1000)===ms);
    assert.equal(rows.filter(e=>e[2]==='damage'&&e[3]==='luna'&&e[5]===beam&&e[6]===amount).length,count);
    if(i===counts.length-1)assert.ok(rows.some(e=>e[2]==='death'));
    else assert.ok(rows.some(e=>e[2]==='modifier_stack_event'&&e[5]==='modifier_item_prophets_pendulum'));
    assert.equal(zones(at(ms/1000),eclipse).length,start===2682167?1:0);
    for(const side of ['all','rad','dire'])
     assert.ok(!hits(at(ms/1000,side)).some(h=>h.at===ms&&h.target===slot('ringmaster')));
   }
  }
  assert.deepEqual(marks(at(2465.966)),[[slot('omniknight'),'0.5']]);
  assert.deepEqual(marks(at(2465.967)),[]);
  for(const [t,damage,clock,stop] of [[2085.933,195,'0.6',2086.533],[4280.167,169,'1.4',4281.567]]){
   const s=at(t);
   assert.deepEqual(Array.from(hits(s,beam),h=>[h.actor,h.target,h.amount]),[[slot('antimage'),slot('luna'),damage]]);
   assert.deepEqual(marks(s),[[slot('luna'),clock]]);
   assert.deepEqual(marks(at(stop)),[]);
   assert.equal(s.hits.filter(h=>h.key===beam).length,1);
  }
  assert.equal(zones(at(4200.866),eclipse).length,1);
  assert.deepEqual(Array.from(zones(at(4200.867),eclipse),z=>z.remaining).sort(),[3533,7500]);
  for(const t of [4200.867,4201.3])
   assert.ok(hits(at(t)).every(h=>h.at<Math.round(t*1000))); // Ringmaster's double
  assert.equal(hits(at(4201.3)).length,0);
  assert.equal(zones(at(4204.399),eclipse).length,2);
  assert.equal(zones(at(4204.4),eclipse).length,1);
  assert.equal(zones(at(4208.3),eclipse).length,0);
 }
 if(id==='9169282064'){
  for(const t of [644.367,947.033]){
   const s=at(t);
   assert.deepEqual(Array.from(hits(s,beam),h=>[h.target,h.amount]),[[slot('pudge'),undefined]]);
   assert.deepEqual(marks(s),[[slot('pudge'),'0.6']]);
  }
  for(const t of [3104.6,3123.5]){
   assert.equal(hits(at(t),beam).length,0);
   assert.deepEqual(marks(at(t)),[]);
  }
  for(const t of [3104.6,3123.534,3690.067])
   assert.ok(at(t).actions.some(a=>a.key==='item_sphere'&&a.actor===slot('queenofpain')));
  assert.deepEqual(Array.from(hits(at(3690.067),beam),h=>h.target),[slot('phantom_lancer')]);
  assert.deepEqual(marks(at(3690.067)),[[slot('phantom_lancer'),'1.1']]);
  const s=at(3319.167),targets=[slot('skeleton_king'),slot('pudge')];
  assert.deepEqual(Array.from(hits(s,beam),h=>h.target).sort(),targets);
  assert.deepEqual(marks(s),[[slot('pudge'),'1.1']]); // Skeleton King has debuff immunity
  assert.deepEqual(marks(at(3320.3)),[]);
  assert.deepEqual(marks(at(3825.8)),[[slot('hoodwink'),'1.1']]);
  assert.deepEqual(marks(at(3826.467)),[[slot('hoodwink'),'0.4'],[slot('pudge'),'0.4']]);
  const both=[slot('phantom_lancer'),slot('pudge')];
  assert.deepEqual(Array.from(hits(at(3978.333),beam),h=>h.target).sort(),both);
  assert.deepEqual(marks(at(3978.333)),both.map(j=>[j,'1.1']));
  assert.deepEqual(marks(at(3978.534)),[[slot('pudge'),'0.9']]);
  assert.deepEqual(marks(at(3979.433)),[]);
  const creep=zones(at(4194.7),eclipse)[0];
  assert.equal(creep.target,-1);assert.equal(creep.owner,5393577);
  assert.notDeepEqual(point(creep),point(zones(at(4195.5),eclipse)[0]));
 }
};
