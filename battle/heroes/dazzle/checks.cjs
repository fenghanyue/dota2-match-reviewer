'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const poison='dazzle_poison_touch',grave='dazzle_shallow_grave',wave='dazzle_shadow_wave',
 projection='dazzle_nothl_projection',realm='dazzle_through_the_realm',graveMod='modifier_'+grave,
 hex='modifier_hexxed',heal=1<<20,touch=1<<21;
const ids=['9165559999','9168899930','9167749591'];
const state=(s,mode)=>[...s.dazzleStates.values()].filter(x=>x.mode===mode);
function synthetic(){
 const names=[poison,grave,wave,projection,realm,graveMod,hex],heroes=['dazzle','windrunner','lich'];
 const frame=mask=>[[12000,13000,100,100,20,100,1,mask,[],[]],
  [13500,13000,100,100,30,100,1,15,[],[]],[14000,13000,100,100,30,100,1,15,[],[]]];
 const cast=(t,k,source,target=-1,x=12000)=>[t,names.indexOf(k),0,target,15,source,
  51,target===1?33:0,Math.round(t/33),1,0,target>=0?6:8,0,x,13000,0,target>=0?3:0,13500,13000,t];
 const hit=(t,k,target,flags,amount)=>[t,names.indexOf(k),0,target,15,14000,13000,1,target===1?33:44,amount,0,-1,flags,-1];
 const d={id:1,duration:10,mapBuild:'dota_v7055',heroNames:heroes,teams:[2,2,3],events:[],
  frames:[[0,0,frame(13)],[66,2.2,frame(15)]],
  battle:{version:1,names,paths:heroes.map(()=>[]),life:[[0,1],[0,1,4000,0],[0,1]],
   casts:[cast(1000,projection,10),cast(1600,grave,20,1,12400),cast(2600,wave,10,2).map((v,i)=>i===10?2:i===18?13000:v),cast(3100,realm,10),cast(3260,realm,10)],
   regions:[],flights:[],moves:[],channels:[],globals:[],
   links:[[1600,1,5,0,0,10,33,20,1,4000,5500,51,15],[2000,2,6,0,0,11,44,20,0,2500,1600,52,15]],
   hits:[hit(2000,poison,2,touch,0),hit(3000,poison,2,0,44),hit(2600,wave,1,heal,50),hit(2600,wave,2,0,50)],
   dazzleProjection:[
    [1000,3100,0,10,20,0,12000,[1000,12000,13000,13,12200,13000,13,1500,12000,13000,13,12400,13000,13,
     2200,12000,13000,13,12800,13000,15,2800,12000,13000,15,13000,13000,15]],
    [3100,3500,0,10,20,2,12000,[3100,12000,13000,15,13000,13000,15,3300,12500,13000,15,13000,13000,15]]
   ]
  }};
 const fog=structuredClone(d);
 fog.teams=[3,3,2];
 fog.frames=[[0,0,frame(15)],[66,2.2,frame(15)],[70,2.34,frame(15)]];
 fog.frames[1][2][2][7]=13; // target leaves Dire vision and then reappears
 fog.battle.flights.push([2100,2600,0,0,2,1,-1,20,44,601,12400,13000,1200,
  [2100,12400,13000,160,330,0,340,650,0],15,1,51]);
 const fogger=load(fog);
 assert.equal(fogger.at(2.1,'dire').flights.length,1);
 assert.equal(fogger.at(2.4,'all').flights.length,1);
 assert.equal(fogger.at(2.4,'dire').flights.length,0,'reappearance must not reveal the missing segment');
 const allFirst=load(fog);
 assert.equal(allFirst.at(2.4,'all').flights.length,1);
 assert.equal(allFirst.at(2.4,'dire').flights.length,0,'observer view must not prime team visibility');
 const {at,index}=load(d);
 assert.equal(at(.999).dazzleSpirits.length,0);
 assert.equal(at(1.6,'dire').dazzleSpirits.length,0,'both spirit and casting origin hidden');
 assert.equal(at(1.6,'dire').casts.some(c=>c.key===grave),false);
 assert.deepEqual(Array.from(at(1.6).casts.find(c=>c.key===grave).point),[12400,13000]);
 assert.equal(state(at(1.6),'grave')[0].remaining,5500,'death does not pre-shorten the timer');
 assert.equal(state(at(4),'grave').length,0);
 assert.equal(state(at(2.1),'hex')[0].remaining,1500);
 assert.equal(state(at(2.5),'hex').length,0);
 assert.equal(at(2.05).hits.filter(x=>x.key===poison).length,1);
 assert.equal(at(3).hits.filter(x=>x.key===poison).length,0,'periodic damage suppressed');
 assert.ok(at(2.7).casts.find(c=>c.key===wave)?.aim,'Scepter wave can target an enemy');
 assert.deepEqual(Array.from(at(2.7).hits.filter(x=>x.key===wave),x=>x.heal),[true,false]);
 assert.equal(at(2.2,'dire').dazzleSpirits[0].body,null,'visible spirit does not reveal a hidden body');
 assert.equal(at(3.35).casts.filter(x=>x.key===realm).length,1);
 const m=at(3.35).dazzleSpirits[0];
 assert.equal(m.phase,2);assert.ok(m.body[0]>m.start[0]);
 assert.equal(at(3.35,'dire').dazzleSpirits.length,0);
 assert.equal(at(3.5).dazzleSpirits.length,0);
 assert.equal(at(1.6).dazzleSpirits[0].remaining,11400);
 index.p.overrides['skill:'+realm]=false;
 assert.equal(at(3.35).dazzleSpirits.length,0);
 index.p.overrides['state:'+graveMod]=false;
 assert.equal(state(at(1.7),'grave').length,0);
 d.battle.dazzleProjection[0][7][3]=16;
 assert.throws(()=>load(d),/dazzleProjection/);
 delete d.battle.dazzleProjection;
 d.battle.links=[];
 d.events=[[50,1.6,'modifier_add','dazzle','windrunner',graveMod,0,5.5,true,grave,15,null],
 [120,4,'modifier_remove','dazzle','windrunner',graveMod,0,0,true,grave,15,null]];
 assert.equal(state(load(d).at(2),'grave').length,1);
}
function audit(dir){
 const result=[];
 for(const id of ids){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,{at,slot,index}=load(d),actor=slot('dazzle');
  const own=d.teams[actor]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad',enemyMask=enemy==='rad'?5:10;
  const key=c=>b.names[c[1]],rowKey=r=>b.names[r[8]],rows=b.dazzleProjection;
  assert.ok(rows?.length>0);
  const times=new Set();
  const matchCasts=b.casts.filter(c=>c[2]===actor&&[poison,grave,wave,projection,realm].includes(key(c)));
  const counts={casts:Object.fromEntries([poison,grave,wave,projection,realm].map(k=>[k,matchCasts.filter(c=>key(c)===k).length])),
   phase:[0,0,0],points:0,touch:0,healWave:0,healGrave:0,damageWave:0,grave:0,hex:0,spiritCasts:0,
   unbound:matchCasts.filter(c=>!!(c[10]&(1<<19))).length};
  for(const row of rows){
   const [from,end,j,body,soul,phase,normal,track]=row;
   assert.equal(j,actor);assert.notEqual(body,soul);assert.equal(normal,12000);
   counts.phase[phase]++;counts.points+=track.length/7;
   for(let i=0;i<track.length;i+=7)times.add(track[i]);
   [from-1,from,from+1,end-1,end].forEach(t=>times.add(t));
  }
  for(const r of b.links.filter(r=>r[3]===actor)){
   if(rowKey(r)===grave)counts.grave++;else if(rowKey(r)===poison&&b.names[r[2]]===hex)counts.hex++;else continue;
   times.add(r[0]);if(r[9]>=0)times.add(r[9]);
  }
  for(const r of b.hits.filter(r=>r[2]===actor)){
   const k=key(r);
   if(k===poison&&r[12]&touch)counts.touch++;
   else if(k===wave&&r[12]&heal)counts.healWave++;
   else if(k===grave&&r[12]&heal)counts.healGrave++;
   else if(k===wave&&r[9]>0)counts.damageWave++;
   else continue;
   times.add(r[0]);
  }
  for(const c of b.casts.filter(c=>c[2]===actor)){
   if(rows.some(r=>r[0]<=c[0]&&c[0]<r[1]&&r[4]===c[5]))counts.spiritCasts++;
   if(matchCasts.includes(c))times.add(c[0]);
  }
  for(const t of times)for(const side of ['all',own,enemy]){
   const s=at(t/1000,side);
   for(const z of s.dazzleSpirits){
    const r=rows.find(r=>r[0]===z.from&&r[4]===z.soul&&r[0]<=t&&t<r[1]);
    assert.ok(r);assert.equal(z.actor,actor);
    if(side===enemy){
     assert.equal(z.phase,0);assert.equal(z.start,null);
     let a=0;while(a+7<r[7].length&&r[7][a+7]<=t)a+=7;
     assert.equal(r[7][a+6]&enemyMask,enemyMask);
     if(z.body)assert.ok(index.known(actor,t,side)&&(r[7][a+3]&enemyMask)===enemyMask);
    }
   }
   for(const m of s.dazzleStates.values())assert.ok(index.alive(m.target,t,side)&&index.known(m.target,t,side));
  }
  if(id===ids[0]){
   let s=at(623.28);const c=s.casts.find(c=>c.key===grave);
   assert.ok(c?.spirit&&c.aim&&Math.hypot(c.point[0]-s.dazzleSpirits[0].body[0],c.point[1]-s.dazzleSpirits[0].body[1])>100);
   assert.equal(state(s,'grave').some(x=>x.target===slot('windrunner')),true);
   assert.equal(state(at(626.46),'grave').some(x=>x.target===slot('windrunner')),false);
   assert.ok(at(625.99).dazzleSpirits.some(z=>z.phase===1));
   assert.ok(state(at(2055.05),'hex').some(x=>x.target===slot('lich')));
   assert.ok(at(2054.68).flights.some(f=>f.key===poison));
  }else{
   const t=id===ids[1]?2153.42:2482.2;
   assert.ok(at(t).dazzleSpirits.some(z=>z.phase===2));
   assert.equal(at(t).casts.filter(c=>c.key===realm).length,1);
  }
  result.push({id,...counts,times:times.size});
 }
 console.log(JSON.stringify(result,null,2));
 return result;
}

function runFromCli(){
 synthetic();if(process.argv[2])audit(process.argv[2]);else console.log('Dazzle synthetic, endpoint privacy, filter and legacy checks passed.');
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
