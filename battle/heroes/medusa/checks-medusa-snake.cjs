// Original 7.42 records from docs/battle/7.42/matches.tsv.
// node scripts/test-battle-medusa-snake.cjs /path/to/exports
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const dir=process.argv[2]; assert.ok(dir,'provide two original replay exports');
const snake='medusa_mystic_snake',counter='medusa_cold_blooded';
for(const [id,expected] of [['9168899845',59],['9169499955',123]]){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,{at,index,slot}=load(d);
 const j=slot('medusa'),casts=b.casts.map((r,i)=>[r,i]).filter(([c])=>b.names[c[1]]===snake&&c[2]===j);
 const owner=casts[0]?.[0]?.[5],counters=b.flights.filter(r=>b.names[r[2]]===counter);
 assert.equal(casts.length,expected);
 assert.equal(counters.length,id==='9169499955'?15:0,'each native counter segment remains distinct');
 assert.ok(counters.every(r=>r[6]===-1&&r[3]===j&&r[1]>r[0]),'the passive does not invent an active cast');
 const grouped=new Map();
 for(const r of b.flights){
  if(b.names[r[2]]!==snake||r[6]<0||r[3]!==j)continue;
  if(!grouped.has(r[6]))grouped.set(r[6],[]);
  grouped.get(r[6]).push(r);
 }
 let returns=0, legs=0, direct=0;
 for(const [c,i] of casts){
  const group=(grouped.get(i)||[]).sort((a,b)=>a[0]-b[0]||a[9]-b[9]);
  if(!group.length) continue;
  // Active echoes without a starting leg do not prove a complete chain.
  assert.equal(group[0][7],owner);
  assert.ok(Math.abs(group[0][0]-c[0])<=70,'first native launch');
  assert.ok(group.every(r=>r[16]===c[6]),'all hops must share the real ability');
  for(let k=1;k<group.length;k++){
   const p=group[k-1],r=group[k];
   assert.equal(p[8],r[7],'a new leg starts at the actual previous target handle');
   assert.equal(p[1],r[0],'preserve exact switch time without overlapping legs');
   assert.equal(r[12],p[12]+200,'use native per-hop speed');
  }
  returns+=Number(group.at(-1)[8]===owner);
  legs+=group.length;
 }
 assert.equal(grouped.size,expected);
 assert.equal(returns,expected);
 assert.equal(legs,id==='9169499955'?597:281);
 function sceneHas(r,t,side='all'){return at(t/1000,side).flights.some(f=>f.handle===r[9]);}
 if(id==='9168899845'){
  const first=grouped.get(casts.find(([c])=>Math.abs(c[0]-55200)<70)[1]);
  assert.deepEqual(first.map(r=>[r[0],r[12],r[4]]),[[55200,800,slot('zuus')],[56000,1000,-1],
   [56200,1200,-1],[56400,1400,j]]);
  assert.equal(counters.length,0);
  for(const r of first){
   const t=Math.floor((r[0]+r[1])/2);
   assert.ok(sceneHas(r,t),'rendered by default through the formal index');
   assert.ok(!sceneHas(r,r[0]-1)&&!sceneHas(r,r[1]),'seek boundaries restore/clear flight');
   assert.ok(!sceneHas(r,t,'rad')&&!sceneHas(r,t,'dire'),'observer trajectories do not leak in team views');
  }
 }else{
  const first=counters.find(r=>r[0]===1806733), back=counters.find(r=>r[0]===1807333);
  assert.ok(first&&back,'Cold Blooded outbound and native return found');
  assert.deepEqual([first[7],first[8],first[1],first[4]],[owner,back[7],back[0],slot('crystal_maiden')]);
  assert.equal(back[8],owner);
  assert.ok(sceneHas(first,1807000)&&sceneHas(back,1807500));
  assert.ok(!sceneHas(first,1807333));
  assert.ok(!sceneHas(first,1807000,'rad')&&!sceneHas(first,1807000,'dire'));
  index.p.overrides['skill:'+counter]=false;
  assert.ok(!sceneHas(first,1807000),'counter can be disabled separately');
  index.p.overrides['skill:'+counter]=true;
  assert.ok(sceneHas(first,1807000));
  for(const r of counters)if(r[7]===owner)direct++;
  assert.equal(direct,7);
  const neutral=counters.find(r=>r[0]===2128733), neutralBack=counters.find(r=>r[0]===2129667);
  assert.ok(neutral&&neutralBack&&neutral[4]<0&&neutral[8]===neutralBack[7]&&neutralBack[8]===owner,
    'neutral target remains an exact non-hero handle');
  const redirected=counters.filter(r=>r[0]>=2244400&&r[0]<=2245400).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(redirected.map(r=>[r[0],r[12],r[4]]),[[2244400,800,slot('crystal_maiden')],
   [2245000,800,slot('snapfire')],[2245400,1000,j]]);
  assert.equal(redirected[0][8],redirected[1][7]);
  assert.equal(redirected[1][8],redirected[2][7]);
 }
 console.log(JSON.stringify({id,activeCasts:casts.length,matchedStarts:grouped.size,returns,activeLegs:legs,
  counterTriggers:direct,counterLegs:counters.length}));
}
