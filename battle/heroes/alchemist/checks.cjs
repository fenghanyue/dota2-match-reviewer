'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const acid='alchemist_acid_spray',mix='alchemist_unstable_concoction',shot=mix+'_throw',rage='alchemist_chemical_rage',
 mixMod='modifier_'+mix,rageMod='modifier_'+rage,stunned='modifier_stunned';
function fixture(){
 const names=[acid,mix,shot,rage,mixMod,rageMod,stunned],key=k=>names.indexOf(k),
  heroNames=['alchemist','techies','mars'],teams=[2,3,3],casts=[],links=[],hits=[],flights=[],regions=[];
 const cast=(t,k,j=-1)=>{casts.push([t,key(k),0,j,15,101,201+key(k),j<0?0:101+j,t,1,0,j<0?0:6,0,12000,13000,0,j<0?0:2,0,0,t]);return casts.length-1};
 const status=(t,e,j,k,spell,n=e-t)=>links.push([t,j,key(k),0,0,links.length+1,101+j,101,key(spell),e,n,201+key(spell),15]);
 const hit=(t,k,j,id)=>hits.push([t,key(k),0,j,15,12000+150*j,13000,t,101+j,90,0,0,0,id]);
 const a=cast(100,acid);
 regions.push([100,15100,a,302,14500,13000,400,15000,15,7,100,[],[],0,100,1,0,0,100]);
 cast(1000,mix);status(1000,6333,0,mixMod,mix,5500);
 const b=cast(6333,shot,1);hit(6900,shot,1,b);hit(6900,shot,2,b);
 flights.push([6333,6900,key(shot),0,1,1,b,101,102,301,12000,13000,900,[0,12000,13000,567,12150,13000],15,1,201+key(shot)]);
 cast(10000,mix);status(10000,15500,0,mixMod,mix,5500);hit(15500,mix,0,-1);
 const c=cast(16000,rage);status(16200,24800,0,rageMod,rage,30000);
 cast(18000,mix);status(18000,19000,0,mixMod,mix,5500);
 const d=cast(22700,shot,1);
 flights.push([22700,23350,key(shot),0,1,1,d,101,102,302,12000,13000,900,[0,12000,13000,650,12150,13000],15,3,201+key(shot)]);
 const frame=(mask=15)=>heroNames.map((_,j)=>[12000+150*j,13000,100,100,100,100,1,j===0?mask:15,[],[]]);
 return {id:'9234567890',duration:50,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[[0,0,frame()],[41,1.4,frame(5)],[45,1.5,frame()]],battle:{version:1,names,casts,links,hits,flights,regions,
   moves:[],channels:[],globals:[],paths:[[],[],[]],life:[[0,1],[0,1],[0,1]]}};
}
const of=(s,k)=>s.areas.filter(o=>o.key===k);
const {at}=load(fixture());
assert.equal(of(at(.1),acid)[0]?.radius,400);
assert.equal(of(at(3),acid)[0]?.remaining,12100);
assert.equal(of(at(15.1),acid).length,0);
assert.equal(at(.999).channels.length,0);
assert.equal(at(1.4,'dire').channels.length,0);
assert.equal(at(6.1).channels.find(c=>c.alch)?.danger,true);
assert.equal(at(6.333).channels.length,0);
assert.equal(at(6.6).flights.filter(f=>f.key===shot).length,1);
assert.equal(of(at(6.89),shot).length,0);
assert.equal(of(at(6.9),shot).length,1);
assert.equal(of(at(6.9),mix).length,0);
assert.equal(at(6.9).hits.filter(f=>f.key===shot).length,2);
assert.equal(of(at(15.49),mix).length,0);
assert.equal(of(at(15.5),mix)[0]?.self,true);
assert.equal(at(16.19).skillTimers.size,0);
assert.equal(at(16.2).skillTimers.get('0:'+rageMod)?.remaining,30000);
assert.equal(at(24.8).skillTimers.size,0);
assert.equal(at(19).channels.length,0);assert.equal(of(at(19),mix).length,0);
assert.equal(of(at(23.35),shot).length,0);
assert.equal(at(5.9).channels.find(c=>c.alch)?.danger,false);
if(process.argv[2]){
 const replay=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),view=load(replay),b=replay.battle;
 assert.ok(replay.heroNames.includes('alchemist'));assert.ok(b?.links?.length);
 assert.ok(of(view.at(43),acid).some(z=>z.radius===350));
 assert.ok(view.at(166.8).channels.some(c=>c.alch));
 assert.ok(view.at(167.9).channels.some(c=>c.alch&&c.danger));
 assert.ok(!view.at(168.1).channels.some(c=>c.alch));
 assert.ok(view.at(168.4).flights.some(f=>f.key===shot));
 assert.equal(of(view.at(168.60),shot).length,1);
 assert.equal(of(view.at(504.60),mix).length,1);
 console.log('Alchemist real replay',replay.id,': acid, late throw, self detonation');
}
console.log('Alchemist synthetic timing, fog, seek, projectile and early removal passed');
