// node scripts/test-battle-lina.cjs [7.42 exports] [optional Counterspell exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const wave='lina_dragon_slave',strike='lina_light_strike_array',beam='lina_laguna_blade',cloak='lina_flame_cloak';
const zones=(s,key)=>s.areas.filter(z=>z.key===key),fire=s=>s.flights.filter(f=>f.key===wave);
const damage=(s,k)=>s.hits.filter(h=>h.key===k),clocks=s=>[...s.skillTimers.values()].filter(m=>m.key===cloak);
const stuns=s=>[...s.badges].filter(([,list])=>list.some(m=>m.detail==='lina-stun')).map(([j])=>j).sort();
function fixture(){
 const frame=mask=>[[12000,13000,100,100,0,0,1,15,[],[]],[12800,13000,100,100,0,0,1,mask,[],[]]];
 const cast=(t,k)=>[t,k,0,1,15,500,600+k,501,Math.round(t*.03),4,0,6,0,12000,13000,30,3,12800,13000,t];
 const ray=[2000,2267,2,501,12000,13000,0,250,15,523,2000,[],[],3,2000,400,12800,13000,2000];
 return {id:'9500000000',duration:12,mapBuild:'dota_v7055',heroNames:['lina','antimage'],teams:[2,3],events:[],
  frames:[[0,0,frame(15)],[64,2.133,frame(10)],[90,3,frame(15)]],
  battle:{version:1,names:[wave,strike,beam,cloak,'modifier_'+cloak,'modifier_stunned','antimage_counterspell'],
   diagnostics:{linaEvidence:1},casts:[cast(1000,0),cast(1400,1),cast(2000,2),cast(3000,3),cast(4000,2),cast(5000,2),cast(6000,1)],
   flights:[[1000,1900,0,0,-1,2,0,500,0,800,12000,13000,1200,0,0,0,1075,0,275,200]],
   regions:[[1400,1900,1,700,12400,13000,310,0,15,1095,1900,[],[],0,1400,300,0,0,1900,0,310,310],ray,
    [4000,4267,4,500,12800,13000,0,250,15,523,4000,[],[],3,4000,402,12000,13000,4000,0,0,0,0,0,0,6],
    [6000,6100,6,700,12400,13000,0,0,15,65,6000,[],[],0,6000,300,0,0,0,0,0,250]],
   hits:[[2267,2,0,1,15,12800,13000,68,501,254,0,0,512,2],[3267,2,0,1,15,12800,13000,98,501,7,0,0,512,-1],
    [4267,2,1,0,15,12000,13000,128,500,339,0,1,512,4]],
   links:[[1900,1,5,0,0,300,501,500,1,2600,2100,601,15],[3000,0,4,0,0,410,500,500,3,5000,8000,603,15],
    [5000,0,4,0,0,410,500,500,3,7000,8000,603,15]],
   life:[[0,1,7000,0],[0,1]],paths:[[],[]],moves:[],channels:[],globals:[],shields:[]}};
}
function synthetic(){
 const d=fixture(),{at,index}=load(d);
 const f=fire(at(1.5))[0];assert.deepEqual(Array.from(f.head),[12600,13000]);
 assert.ok(f.cone[3]<275&&f.cone[3]>200);
 assert.ok(zones(at(1.55,'rad'),strike)[0].warning);
 assert.equal(zones(at(1.55,'dire'),strike).length,0);
 assert.equal(zones(at(1.9,'dire'),strike)[0].warning,false);
 assert.deepEqual(stuns(at(1.9)),[1]);assert.deepEqual(stuns(at(2.6)),[]);
 assert.equal(zones(at(2.1,'rad'),beam).length,1);assert.equal(zones(at(2.15,'rad'),beam).length,0);
 assert.equal(damage(at(2.266),beam).length,0);assert.equal(damage(at(2.267),beam).length,1);
 assert.equal(damage(at(2.267,'rad'),beam).length,0);assert.equal(damage(at(3.267),beam).length,0);
 assert.equal(zones(at(4.1),beam)[0].actor,1);assert.equal(damage(at(4.267),beam)[0].target,0);
 assert.ok(at(5).casts.some(c=>c.key===beam&&!c.aim));assert.equal(zones(at(5),beam).length,0);
 assert.equal(clocks(at(4.999))[0].remaining,6001);assert.equal(clocks(at(5))[0].remaining,8000);
 assert.equal(clocks(at(7)).length,0);assert.equal(zones(at(6.1),strike).length,0);
 index.p.overrides['skill:'+strike]=false;
 assert.equal(zones(at(1.8),strike).length,0);assert.deepEqual(stuns(at(1.9)),[]);
 const old=fixture();delete old.battle.diagnostics;old.battle.regions=[];
 old.events=[[68,2.267,'modifier_remove','lina','antimage','modifier_'+beam,1,.25,null,beam,15,null]];
 const legacy=load(old);
 assert.equal(zones(legacy.at(2.1),beam).length,0);assert.equal(damage(legacy.at(2.267),beam).length,1);
 assert.equal(damage(legacy.at(3.267),beam).length,0);
}
const ids=['9166249993','9168299905','9168299983','9167229937','9167399887','9168899966','9167618065','9169987940'];
function audit(dir,matches=ids){
 const totals={waves:0,unit:0,ground:0,flights:0,impacts:0,strikes:0,circles:0,stuns:0,casts:0,beams:0,settled:0,cloak:0,checks:0};
 for(const id of matches){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,j=d.heroNames.indexOf('lina');
  const {at,slot,index}=load(d),mine=(i,k)=>b.casts[i]?.[2]===j&&b.names[b.casts[i][1]]===k;
  assert.equal(b.diagnostics.linaEvidence,1);
  const moments=new Set(),mark=(...ts)=>ts.forEach(t=>{moments.add(t);if(t>0)moments.add(t-1)});
  for(const [i,c] of b.casts.entries()){
   if(mine(i,wave)){
    totals.waves++;if(c[11]===6)totals.unit++;else totals.ground++;
    const row=b.flights.find(f=>f[6]===i&&b.names[f[2]]===wave);
    if(!row){
     if(matches===ids)assert.ok(id==='9168299983'&&c[0]===1463700);
     assert.ok(!fire(at(c[0]/1000)).length);continue;
    }
    totals.flights++;mark(c[0],row[1]);
    const time=Math.floor((Math.max(row[0],c[0])+row[1])/2),s=at(time/1000);
    const f=fire(s).find(f=>f.cast===i);assert.ok(f&&f.cone,id+' missing wave '+time);
    assert.ok(f.cone[3]<row[18]&&f.cone[3]>=row[19]);
    const [dx,dy]=[f.head[0]-row[10],f.head[1]-row[11]];
    assert.ok(Math.abs(dx*row[13]-dy*row[12])<.1&&dx*row[12]+dy*row[13]>0);
    assert.ok(!s.casts.some(a=>a.cast===i));
   }
   if(mine(i,strike))totals.strikes++;
   if(mine(i,beam)){totals.casts++;mark(c[0],c[0]+300)}
  }
  for(const z of b.regions){
   if(mine(z[2],strike)){
    totals.circles++;mark(z[0],z[18],z[18]+400);
    const t=Math.max(z[0],z[14],b.casts[z[2]][0]);
    if(t<z[18]&&z[21]>0)assert.ok(zones(at(t/1000),strike).some(a=>a.warning&&a.radius===z[21]));
    if(z[9]&1024)assert.ok(zones(at(z[18]/1000),strike).some(a=>!a.warning&&a.radius===z[6]));
   }
   if(mine(z[2],beam)){
    totals.beams++;mark(z[0],z[1]);
    const m=zones(at(z[0]/1000),beam).find(a=>a.cast===z[2]&&a.owner===z[3]);
    assert.ok(m,id+' missing beam '+z[0]);assert.deepEqual(Array.from(m.axis),z.slice(16,18));
   }
  }
  for(const l of b.links)if(l[3]===j&&l.length>=13){
   if(b.names[l[8]]===strike){totals.stuns++;mark(l[0],l[9])}
   if(b.names[l[8]]===cloak){totals.cloak++;mark(l[0],l[9])}
  }
  for(const h of b.hits){
   const k=b.names[h[1]];
   if(![wave,beam].includes(k)||!mine(h[13],k))continue;
   if(k===wave)totals.impacts++;else totals.settled++;
   const hits=damage(at(h[0]/1000),k).filter(x=>x.at===h[0]&&x.handle===h[8]);
   if(h[3]>=0||k===beam)assert.equal(hits.length,1,id+' '+k+' '+h[0]);
   mark(h[0]);
  }
  for(const t of moments)for(const side of ['all','rad','dire']){
   const s=at(t/1000,side);totals.checks++;
   if(side!=='all'){
    const team=side==='rad'?2:3;
    if(d.teams[j]!==team)assert.ok(!zones(s,strike).some(z=>z.warning&&z.actor===j)&&!fire(s).some(f=>f.actor===j));
    for(const z of zones(s,beam))assert.ok(z.target>=0&&index.hero(z.actor,t,side)&&index.hero(z.target,t,side));
    for(const h of damage(s,beam))assert.ok(h.target>=0);
   }
   assert.ok(clocks(s).length<=1);
   assert.ok(!s.hits.some(h=>h.key==='lina_slow_burn'));
  }
  if(id==='9166249993'){
   for(const [t,k] of [[1127133,'bristleback'],[1127533,'sniper'],[1368233,'bristleback'],[1368300,'undying']])
    assert.ok(damage(at(t/1000),wave).some(h=>h.target===slot(k)&&h.at===t));
   assert.equal(zones(at(1671.732),strike)[0].warning,true);
   assert.deepEqual(stuns(at(1671.733)),[0,2]);assert.deepEqual(stuns(at(1674.133)),[]);
   for(const t of [1504.533,1916.1])assert.ok(!stuns(at(t)).includes(2));
   assert.equal(damage(at(642.199),beam).length,0);assert.equal(damage(at(642.2),beam)[0].amount,254);
   const h=damage(at(1766.533),beam)[0];assert.deepEqual([h.target,h.handle,h.amount],[-1,13273111,94]);
  }
  if(id==='9168299905'){
   assert.equal(clocks(at(1983.134))[0].remaining,4000);assert.equal(clocks(at(1987.134)).length,0);
   assert.equal(b.regions.filter(z=>mine(z[2],strike)&&z[6]===310).length,10);
  }
  if(id==='9167229937'){
   assert.ok(!stuns(at(2616.09)).includes(slot('bloodseeker'))&&stuns(at(2616.2)).includes(slot('bloodseeker')));
   for(const t of [2266.634,4182.867])assert.equal(damage(at(t),beam).length,0);
  }
  if(id==='9169987940'){
   assert.equal(zones(at(1307.299),beam).length,1);
   assert.equal(zones(at(1307.3),beam).length,0);
  }
  if(id==='9168899966'){
   assert.deepEqual(Array.from(damage(at(2215.267),beam),h=>h.amount),[130]);
   assert.equal(damage(at(2216.267),beam).length,0);
  }
  if(id==='9167399887')assert.equal(damage(at(356.633),beam).length,0);
  if(id==='9168711380'){
   assert.equal(zones(at(1590.1),beam).length,1);assert.equal(damage(at(1590.3),beam).length,0);
   const z=zones(at(2168.7),beam)[0];assert.ok(z.reflected&&z.actor===slot('antimage')&&z.target===j);
   assert.equal(damage(at(2168.867),beam)[0].amount,422);
  }
  if(id==='9167995867'){
   assert.equal(zones(at(3213),beam).length,0);assert.equal(damage(at(3213.2),beam).length,0);
   const z=zones(at(3996.13),beam);assert.equal(z.length,1);assert.equal(z[0].actor,slot('antimage'));
   assert.ok(z[0].reflected&&z[0].target===j);
   assert.equal(damage(at(3996.35),beam)[0].amount,339);
  }
  console.log(id,'ok');
 }
 console.log(totals);return totals;
}
module.exports={synthetic,audit};

function runFromCli(){
 synthetic();
  if(process.argv[2]){
   const t=audit(process.argv[2]);
   assert.deepEqual([t.waves,t.unit,t.ground,t.flights,t.casts],[953,565,388,952,92]);
   assert.deepEqual([t.impacts,t.strikes,t.circles,t.stuns,t.beams,t.settled,t.cloak],[357,552,552,187,92,87,27]);
   if(process.argv[3])audit(process.argv[3],['9167995867','9168711380']);
  }
  console.log('Lina OK');
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
