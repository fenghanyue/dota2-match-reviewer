'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const R='ringmaster_',box=R+'the_box',dagger=R+'impalement',wheel=R+'wheel',spot=R+'spotlight',whip=R+'tame_the_beasts';
function test(){
 const heroes=['ringmaster','windrunner','silencer'],names=[box,dagger,wheel,spot,'modifier_'+box+'_buff',
  'modifier_'+wheel+'_mesmerize_pull','modifier_'+wheel+'_mesmerize_facing'];
 const cast=(t,k,target=-1)=>[t,names.indexOf(k),0,target,15,500,700,target===1?501:0,Math.round(t*.03),1,0,0,0,10000,10000,0];
 const area=(a,b,c,r,bits,timer=0)=>[a,b,c,900,10000,10000,r,2500,15,bits,a,[],
  timer?[timer,10000,10000,r]:[],0,a,0,0,0,a];
 const shot=(id,c,flags)=>[4000,4800,1,0,-1,2,c,500,0,id,10000,10000,1350,0,0,0,1070,0,0,0,flags];
 const status=(at,to,name,target,length,id)=>[at,target,names.indexOf(name),0,0,id,500+target,500,
    names.indexOf(target===1?box:wheel),to,length,700,15];
 const battle={version:1,names,casts:[cast(1000,box,1),cast(3000,wheel),cast(4000,dagger),cast(6000,spot)],
  regions:[area(4000,4000,0,225,2048|8),area(3100,6500,1,650,16|8,3900),area(6500,6500,1,650,2048|8),area(6000,14000,3,725,8)],
  links:[status(1000,3999,'modifier_'+box+'_buff',1,3200,100),status(3900,6400,'modifier_'+wheel+'_mesmerize_pull',2,2500,101)],
  flights:[shot(9,2,0),...[1,2,3,4,5,6,7,8].map(i=>shot(i,0,8192))],globals:[],hits:[],moves:[],channels:[],
  life:heroes.map(()=>[0,1]),paths:heroes.map(()=>[])};
 const data={id:'123',duration:15,heroNames:heroes,teams:[2,2,3],mapBuild:'dota_v7055',battle,events:[],
  frames:[[0,0,heroes.map((_,i)=>[10000+i*100,10000,100,100,100,100,10,15,[],[]])]]};
 const m=load(data), has=(s,j,k)=>s.badges.get(j)?.some(r=>r.detail===k);
 assert.ok(has(m.at(2),1,'rm-box'));
 assert.ok(!has(m.at(4),1,'rm-box'));
 assert.equal(m.at(3.8).areas.find(z=>z.wheel)?.remaining,0);
 assert.ok(!has(m.at(3.8),2,'rm-charm'));
 assert.ok(has(m.at(4),2,'rm-charm'));
 assert.equal(m.at(4).areas.find(z=>z.wheel)?.remaining,2400);
 assert.equal(m.at(4.1).flights.filter(f=>f.boxDagger).length,8);
 assert.equal(m.at(4.1).flights.filter(f=>!f.boxDagger).length,1);
 assert.equal(m.at(4.1).areas.filter(z=>z.key===box&&z.impact).length,1);
 assert.equal(m.at(4.1,'rad').flights.length,9);
 assert.equal(m.at(4.1,'dire').flights.length,0);
 assert.ok(!m.at(4.1,'dire').areas.some(z=>z.key===box||z.key===wheel));
 assert.ok(m.at(6.51).areas.some(z=>z.impact&&z.key===wheel));
 assert.equal(m.at(6.51).areas.find(z=>z.spotlight)?.radius,725);
 m.index.p.overrides['skill:'+box]=false;
 assert.ok(!m.at(4.1).flights.some(f=>f.boxDagger));
 assert.ok(m.at(4.1).flights.some(f=>f.key===dagger));
 m.index.p.overrides['skill:'+box]=true;
 m.index.p.overrides['skill:'+dagger]=false;
 assert.equal(m.at(4.1).flights.filter(f=>f.boxDagger).length,8);
 assert.equal(m.at(4.1).flights.filter(f=>!f.boxDagger).length,0);
 console.log('PASS Ringmaster: native states, exact Box/Wheel endpoints, no future countdown, independent skills and three perspectives');
}
test();
for(const path of process.argv.slice(2)){
 const d=JSON.parse(fs.readFileSync(path)),m=load(d),b=d.battle,actor=m.slot('ringmaster');
 const name=r=>b.names[r[1]],key=r=>name(b.casts[r[2]]),skill=r=>b.names[r[2]];
 const casts=b.casts.filter(c=>c[2]===actor&&name(c).startsWith(R));
 const regions=b.regions.filter(r=>b.casts[r[2]][2]===actor&&key(r).startsWith(R));
 const flights=b.flights.filter(r=>r[3]===actor&&skill(r)?.startsWith(R));
 const exact=r=>r[9]&8, count=(list,k,f)=>list.filter(r=>f(r)===k).length;
 const glints=flights.filter(r=>r[20]&8192);
 for(const r of glints){
  const pop=regions.find(a=>a[2]===r[6]&&(a[9]&2048)&&Math.abs(r[0]-a[0])<=70);
  assert.ok(pop);assert.equal(key(pop),box);assert.ok(pop[6]>=225);
  assert.ok(Math.abs(Math.hypot(r[10]-pop[4],r[11]-pop[5])-32)<2);
 }
 for(const r of regions.filter(r=>key(r)===wheel&&exact(r)&&(r[9]&16))){
  assert.ok(r[6]>=500);assert.ok(m.at(r[0]/1000).areas.some(z=>z.cast===r[2]&&z.remaining===0));
  if(r[12].length){
   assert.equal(m.at((r[12][0]-1)/1000).areas.find(z=>z.cast===r[2])?.remaining,0);
   assert.equal(m.at(r[12][0]/1000).areas.find(z=>z.cast===r[2])?.remaining,r[7]);
  }
 }
 if(d.id==='9166399881'){
  assert.ok(m.at(107.92).channels.some(r=>r.key===whip));
  assert.ok(m.at(109).badges.get(m.slot('silencer')).some(r=>r.detail==='rm-fear'));
  assert.ok(m.at(216.5).flights.some(r=>r.key===R+'strongman_tonic'));
  assert.ok(m.at(430).badges.get(actor).some(r=>r.detail==='rm-ride'));
  assert.ok(m.at(521).moves.some(r=>r.key===R+'whoopee_cushion'));
  assert.ok(m.at(528.8).badges.get(actor).some(r=>r.detail==='rm-box'));
  assert.ok(m.at(796.3).badges.get(m.slot('silencer')).some(r=>r.detail==='rm-charm'));
  assert.ok(m.at(798.7).areas.some(r=>r.key===wheel&&r.impact));
  assert.ok(m.at(798.7).hits.some(r=>r.key===wheel));
 }
 if(d.id==='9168299909'){
  assert.equal(glints.filter(r=>r[0]===2479000).length,8);
  const concurrent=m.at(2686.63).flights.filter(f=>f.key===dagger);
  assert.equal(concurrent.filter(f=>f.boxDagger).length,8);
  assert.equal(concurrent.filter(f=>!f.boxDagger).length,1);
  assert.ok(m.at(2479.12).hits.some(h=>h.key===box&&h.target===m.slot('pudge')));
 }
 if(d.id==='9166522850'){
  assert.equal(m.at(2677.2).areas.filter(r=>r.spotlight&&r.radius===725).length,1);
  assert.equal(m.at(3003.5).areas.filter(r=>r.spotlight&&r.radius===725).length,1);
 }
 if(d.id==='9169499983'){
  const actual=regions.filter(r=>key(r)===wheel&&exact(r)&&(r[9]&16));
  assert.deepEqual(actual.map(r=>r[6]),[500,500,500,500,500,500,500,500,650,650,650]);
  assert.ok(m.at(3234.2).areas.some(z=>z.wheel&&z.radius===650&&z.remaining>0));
 }
 const {checkVision}=require('../../../scripts/check-battle-vision.cjs');const fog=checkVision(d,m);
 console.log(JSON.stringify({id:d.id,casts:Object.fromEntries([...new Set(casts.map(name))].map(k=>[k,count(casts,k,name)])),
  wheelRings:regions.filter(r=>key(r)===wheel&&exact(r)&&(r[9]&16)).length,
  wheelCharms:regions.filter(r=>key(r)===wheel&&r[12].length).length,
  spotlight:regions.filter(r=>key(r)===spot&&exact(r)).length,fanProjectiles:glints.length,
  manualDarts:flights.filter(r=>skill(r)===dagger&&!(r[20]&8192)).length,
  cushionMoves:b.moves.filter(r=>key(r)===R+'whoopee_cushion').length,fog}));
}
