'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const pre='spirit_breaker_',charge=pre+'charge_of_darkness',bash=pre+'greater_bash',
 net=pre+'nether_strike',pocket=pre+'planar_pocket',run='modifier_'+charge,
 knock='modifier_spiritbreaker_greater_bash_knockback',bound='modifier_'+pocket;
const collect=(s,g,k)=>[...(s[g].values())].filter(r=>r.key===k);
function fixture(){
 const heroNames=['spirit_breaker','silencer','axe','lina'],teams=[2,3,2,3],
  names=[charge,bash,net,pocket,run,knock,bound,'silencer_last_word'],casts=[],links=[],phases=[];
 const c=(t,key,j,to=-1,flags=0)=>{
  casts.push([t,names.indexOf(key),j,to,15,501+j,625+names.indexOf(key),to<0?0:501+to,t,1,
   flags,to>=0?6:0,0,12500+j*200,13000,0,to>=0?3:0,12500+Math.max(0,to)*200,13000,t]);
  return casts.length-1;
 };
 const m=(from,end,target,kind,spell,dur,mask=15)=>links.push([from,target,names.indexOf(kind),0,0,links.length+1,501+target,501,names.indexOf(spell),end,dur,625+names.indexOf(spell),mask]);
 const ch=c(1000,charge,0,1);
 m(1000,3000,0,run,charge,0);
 m(1500,2200,3,knock,bash,700);
 const jump=c(5400,net,0,1);
 phases.push([4400,5400,0,2,501,-1,0,0,0,0,0,1000,0],[5400,5401,0,2,501,1,12500,13000,12750,13000,15,jump,1]);
 phases.push([6500,7000,0,2,501,-1,0,0,0,0,15,1000,0]);
 c(8000,pocket,0,2,4);m(8000,10500,2,bound,pocket,6000);
 c(8400,'silencer_last_word',1,2);c(8400,pocket,0,0,260);
 const frame=(x=12500,mask=15)=>heroNames.map((_,j)=>[j===0?x:12500+j*200,13000,100,100,100,100,1,j===0?mask:15,[],[]]);
 return {id:'9234567890',duration:14,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[[0,0,frame()],[70,2.300,frame(12610,5)],[100,3.3,frame()],[170,5.45,frame(12750)]],
  battle:{version:1,names,casts,links,hits:[],regions:[],flights:[],moves:[],channels:[],globals:[],
   connections:[[1000,3000,ch,502,1,1,2,1000,44,0]],phases,
   paths:[[0,12500,13000,1000,0,0,130,60,0,130,40,0,130,50,0],[],[],[0,13100,13000,1500,0,0,100,24,0,100,24,0,100,0,0]],
   life:heroNames.map(()=>[0,1])}};
}
const {at}=load(fixture());
assert.equal(collect(at(1.2),'connections',charge).length,1);
assert.equal(collect(at(1.2,'dire'),'connections',charge).length,0);
assert.equal(collect(at(2.3,'dire'),'skillTimers',charge).length,0);
assert.equal(collect(at(1.68),'moves',bash).length,1);
assert.equal(collect(at(2),'skillTimers',bash).length,1);
assert.equal(collect(at(2.2),'skillTimers',bash).length,0);
assert.equal(collect(at(4.99),'channels',net).length,1);
assert.equal(collect(at(5.4),'channels',net).length,0);
assert.equal(collect(at(5.4),'moves',net).length,1);
assert.equal(collect(at(5.4,'dire'),'moves',net).length,0);
assert.equal(collect(at(6.6),'channels',net).length,1);
assert.equal(collect(at(7),'moves',net).length,0);
assert.equal(collect(at(8),'skillTimers',pocket).length,1);
assert.equal(collect(at(8.4),'connections',pocket).length,0,'a trigger is insufficient without a received effect');
assert.equal(collect(at(10.5),'skillTimers',pocket).length,0);
if(process.argv[2]){
 const open=id=>{const file=path.join(process.argv[2],id+'.json');return load(JSON.parse(fs.readFileSync(file,'utf8')))};
 const a=open('9165249190'),v=a.slot('windrunner');
 assert.equal(collect(a.at(998.46),'connections',charge)[0]?.target,v);
 assert.equal(collect(a.at(1004.8),'connections',charge)[0]?.target,v);
 assert.ok(collect(a.at(339.65),'moves',bash).some(m=>m.actor===v));
 assert.ok(collect(a.at(340.566),'skillTimers',bash).some(m=>m.target===v));
 assert.ok(!collect(a.at(340.567),'skillTimers',bash).some(m=>m.target===v));
 assert.equal(collect(a.at(479.8),'channels',net).length,1);
 assert.equal(collect(a.at(480.3),'channels',net).length,0);
 const b=open('9165539324');
 const ids=[555.4,556.1,559.3,573.64].map(t=>collect(b.at(t),'connections',charge).map(m=>m.handle));
 assert.ok(ids.every(x=>x.length===1));assert.equal(new Set(ids.flat()).size,4);
 const r=open('9166599844');
 assert.equal(collect(r.at(2316.55),'connections',pocket).length,0);
 assert.equal(collect(r.at(2316.68),'connections',pocket).length,1);
 assert.equal(collect(r.at(2316.68,'rad'),'connections',pocket).length+(collect(r.at(2316.68,'dire'),'connections',pocket).length),1);
 console.log('Spirit Breaker: 3 real recordings, crossing another hero, four pursuit segments, stun, wind-up and confirmed redirected spell');
}
console.log('Spirit Breaker simulated pursuit, movement, control, preparation/cancel, fog and negative trigger passed');
