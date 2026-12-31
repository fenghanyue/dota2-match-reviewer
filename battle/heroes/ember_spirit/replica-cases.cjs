'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const hero='ember_spirit',rank=1;
const es=hero,fist=es+'_sleight_of_fist',chains=es+'_searing_chains',guard=es+'_flame_guard',
fire=es+'_fire_remnant',dash=es+'_activate_fire_remnant';
const xy=(point,expected)=>assert.deepEqual(Array.from(point),Array.from(expected));
const has=(rows,key)=>rows.some(r=>r.key===key);
const mark=(s,j,key)=>s.badges.get(j)?.find(m=>m.skill===key);
function switches({index,at,run},t,key,check){
 for(const mode of ['default','all','none']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  if(mode==='none')index.p.overrides['skill:'+key]=true;
  assert.ok(check(at(t)),key+' '+t+' '+mode);
  index.p.overrides['skill:'+key]=false;
  assert.ok(!check(at(t)),key+' off '+t);
  delete index.p.overrides['skill:'+key];
 }
 run("BattleIndex.select(battle.p,'skill','default')");
}
function simulated(){
 const hero=x=>[x,15000,100,100,100,100,1,15,[]];
 const data={id:'123',duration:8,heroNames:['phantom_lancer','chaos_knight'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[hero(10000),hero(10100)]]]};
 const base={version:1,names:['phantom_lancer_juxtapose','chaos_knight_armageddon','ember_spirit_sleight_of_fist'],casts:[],paths:[[-1,10000,15000],[-1,10100,15000]],
  life:[[0,1],[0,1]],moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 const bad={remnants:[[1,5,0,1,1,45000,1,1,[1,10000,15000,0,1,10000,15001,0]]]};
 assert.throws(()=>load({...data,battle:{...base,...bad}}),/phases|replicas|remnants/);
}
const columns={"ES":1,"casts":10,"inside":11,"position":12,"aligned":13,"links":14,"targets":15,"noTarget":16,"noAttack":17,"noStep":18};
function ember(d,m,j,totals){
 totals.ES++;
 const {index,at}=m,b=d.battle;
 const phases=b.phases.filter(r=>b.names[r[3]]===fist&&r[2]===j);
 // Derive the population independently from the combat log, not the
 // packet rows or a hit count. Exclude both endpoints.
 const events=d.events.filter(e=>e[3]===es&&e[4]===es&&e[5]==='modifier_'+fist+'_caster');
 const intervals=[];
 let start;
 for(const e of events){
  const t=Math.round(e[1]*1000);
  if(e[2]==='modifier_add')start=t;
  if(e[2]==='modifier_remove'&&start!=null){intervals.push([start,t]);start=null}
 }
 for(const c of b.casts.filter(c=>c[2]===j&&b.names[c[1]]===chains)){
  totals.casts++;
  const t=c[0],inside=intervals.find(([a,z])=>a<t&&t<z);
  assert.ok(c[13]>0&&c[14]>0);
  if(!inside){
   const point=index.hero(j,t,'all');
   if(point)xy(point,c.slice(13,15));
   for(const link of at(t/1000).chains.filter(l=>l.from===t))xy(link.origin,c.slice(13,15));
   continue;
  }
  totals.inside++;
  const p=c.slice(13,15),s=at(t/1000);
  if(p.length===2&&p.every(v=>v>0&&v<=32768))totals.position++;
  const step=phases.find(r=>r[12]===1&&r[0]<=t&&t<r[1]&&r[4]===c[5]);
  if(!step)totals.noStep++;
  else xy(step.slice(6,8),p);
  if(!phases.some(r=>r[12]>=2&&inside[0]<=r[0]&&r[0]<inside[1]))totals.noAttack++;
  xy(index.hero(j,t,'all'),p);xy(s.sleight.point,p);totals.aligned++;
  const lines=s.chains.filter(l=>l.from===t);
  if(!lines.length)totals.noTarget++;
  else{
   for(const line of lines)xy(line.origin,p);
   totals.links++;totals.targets+=lines.length;
  }
  for(const side of ['rad','dire']){
   const view=at(t/1000,side);
   for(const line of view.chains){
    assert.ok(index.known(j,line.from,side)&&index.known(j,t,side));
    if(line.target>=0)assert.ok(index.known(line.target,t,side));
   }
   if(!index.known(j,t,side))assert.ok(!view.sleight&&!view.strike&&!view.chains.length);
  }
 }
 if(String(d.id)==='9166249886'){
  const t=1199.567,s=at(t);
  xy(at(1199.533).sleight.point,[17380,17057]);xy(s.sleight.point,[17668,17216]);
  assert.equal(s.chains.length,2);
  for(const hero of ['sand_king','disruptor']){
   const target=m.slot(hero);
   xy(s.chains.find(l=>l.target===target).origin,[17668,17216]);
   assert.equal(mark(s,target,chains).remaining,'2.3');
  }
  assert.equal(at(1199.867).sleight,undefined);
  assert.ok(at(1199.15).areas.some(r=>r.key===fist&&r.radius===550));
  switches(m,t,chains,s=>s.chains.length===2);
  switches(m,t,fist,s=>s.sleight);
  switches(m,895.85,guard,s=>mark(s,j,guard));
  assert.ok(!mark(at(895.933),j,guard));
 }
 if(String(d.id)==='9168899849'){
  const r=phases.find(r=>r[12]===0&&r[0]===2389533);
  assert.equal(r[1],2390800);
  const jumps=phases.filter(q=>q[12]===1&&q[0]>=r[0]&&q[0]<r[1]);
  assert.ok(jumps.length>=5);
  for(const q of jumps.reverse())xy(index.hero(j,q[0],'all'),q.slice(6,8));
  switches(m,2445,fire,s=>s.remnants.length===3);
  for(const [t,left,x,y] of [[2445467,2,11245,10859],[2446000,1,10640,10512],[2446367,0,9224,9686]]){
   const s=at(t/1000);assert.equal(s.remnants.length,left);
   xy(s.bursts.find(z=>z.at===t&&z.radius===450).point,[x,y]);
  }
  switches(m,2446.39,dash,s=>has(s.blinks,dash));
  xy(index.hero(j,2446390,'all'),[9224,9686]);
 }
 if(String(d.id)==='9169799833'){
  // A hero and its Double have separate chain endpoints despite
  // identical combat-log names and simultaneous status applications.
  for(const [t,origin] of [[964233,[16835,11931]],[1780400,[12033,15795]]]){
   const lines=at(t/1000).chains;
   assert.equal(lines.length,2);
   assert.ok(lines.some(r=>r.handle===11453803&&r.target===m.slot('arc_warden')));
   assert.ok(lines.some(r=>r.handle===5539942&&r.target===-1));
   for(const line of lines)xy(line.origin,origin);
  }
 }
 if(String(d.id)==='9165559999')assert.ok(at(1628.11).remnants.some(r=>r.death));
}
function check(d,m,j){
 const totals=Object.fromEntries(Object.keys(columns).map(key=>[key,0]));
 ember(d,m,j,totals);
 return totals;
}
function finish(totals){
 assert.equal(totals.ES,11,'ES');
 assert.equal(totals.casts,516,'casts');
 assert.equal(totals.inside,263,'inside');
 assert.equal(totals.position,263,'position');
 assert.equal(totals.aligned,263,'aligned');
 assert.equal(totals.links,255,'links');
 assert.equal(totals.targets,397,'targets');
 assert.equal(totals.noTarget,8,'noTarget');
 assert.equal(totals.noAttack,9,'noAttack');
 assert.equal(totals.noStep,0,'noStep');
}
module.exports={rank,hero,columns,simulated,check,finish};
