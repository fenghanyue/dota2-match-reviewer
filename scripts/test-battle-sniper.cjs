// node scripts/test-battle-sniper.cjs [current exports] [old exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./test-battle.cjs');
const shot='sniper_assassinate',lock='modifier_'+shot,rain='sniper_shrapnel',bomb='sniper_concussive_grenade';
const slow='modifier_'+bomb+'_slow',knock='modifier_knockback';
const by=(rows,k)=>Array.from(rows).filter(x=>x.key===k);
const clocks=(s,k)=>by(s.skillTimers.values(),k);
const aim=s=>[s.aimBars.length,s.crosshairs.length,by(s.flights,shot).length,by(s.hits,shot).length];
const areas=s=>by(s.areas,rain).map(a=>[a.warning,a.remaining,a.radius]);
const modes=(model,fn)=>{
 for(const mode of ['default','all']){
  for(const g of ['state','skill'])model.run("BattleIndex.select(battle.p,'"+g+"','"+mode+"')");
  fn(model.at,model.index);
 }
};
function synthetic(){
 const frame=(time,mask)=>[time*30,time,[12000,13000,14000].map((x,j)=>[x,15000,100,100,10,10,10,j===2?mask:15,[],[]])];
 const sight=(from,end,target,serial)=>[from,target,1,0,0,serial,100+target,100,0,end,4000,99,15,500];
 const cast=(t,k,j,h)=>[t,k,0,j,15,100,99,h,0,1,0,6,0,12000,15000,0,3,0,0,t];
 const hit=t=>[t,2,0,1,15,13000,15000,0,101,20,0,3,0,-1];
 const d={id:1,duration:10,mapBuild:'dota_v7053',heroNames:['sniper','axe','lion'],teams:[2,3,3],
  events:[[105,3.5,'modifier_add','sniper','axe',slow,1,3,null,bomb,15,null]],
  frames:[frame(0,15),frame(2.1,10),frame(2.25,15)],
  battle:{version:1,names:[shot,lock,rain,bomb,slow,knock],life:[[0,1],[0,1],[0,1]],paths:[[],[],[]],
   casts:[cast(1800,0,2,102),cast(3300,3,-1,0),cast(7200,0,-1,404)],moves:[],channels:[],globals:[],
   hits:[hit(3000),hit(4000),hit(5000)],
   flights:[[1800,2400,0,0,2,1,0,100,102,22,12000,15000,2500,[-1801,12000,15000,200,500,0,200,500,0],15,1,99]],
   links:[sight(1000,1100,1,11),sight(1150,1300,1,12),sight(1300,2400,2,13)],
   regions:[[6700,7600,2,404,14500,15000,0,500,15,9,6700,[7100,14501,15000,10],[],0,6700,14,0,0,6700,-1,0,0,6700,7600,0,1]]}};
 modes(load(d),(at,index)=>{
  for(const [t,want] of [[1.05,1],[1.1,0],[1.2,1],[1.3,2],[1.25,1]])
   assert.equal(at(t).crosshairs[0]?.target??0,want);
  assert.deepEqual(aim(at(1.75,'dire')),[1,0,0,0]);
  assert.deepEqual(aim(at(1.8,'rad')),[0,1,1,0]);
  assert.deepEqual(aim(at(2.15,'rad')),[0,0,0,0]);
  assert.deepEqual(aim(at(2.3,'rad')),[0,1,0,0]);
  assert.deepEqual(aim(at(2.15)),[0,1,1,0]);
  assert.deepEqual(aim(at(2.4)),[0,0,0,0]); // disjointed, no damage
  assert.equal(clocks(at(3.6),bomb).length,0); // slow without the disarm bit
  assert.equal(by(at(3.05).hits,rain).length,1);
  assert.equal(by(at(4.05).hits,rain).length,0);
  assert.equal(by(at(5.05).hits,rain).length,0);
  assert.equal(at(6.9,'rad').crosshairs[0].handle,404);
  assert.equal(at(7.15,'rad').crosshairs.length,0);
  assert.equal(at(7.1,'dire').crosshairs.length,0);
  assert.equal(at(7.15).crosshairs[0].point[0],14501);
  index.p.overrides['skill:'+shot]=false;
  assert.deepEqual(aim(at(1.35)),[0,0,0,0]);
  assert.deepEqual(aim(at(1.9)),[0,0,0,0]);
 });
}
function prototype(model){
 modes(model,(at,index)=>{
  for(const [t,expected] of [[508.767,[[true,1233,0]]],[510,[[false,10067,475]]],
   [514.233,[[false,5834,475],[true,1234,0]]],[515.467,[[false,4600,475],[false,10066,475]]],
   [519.333,[[false,734,475],[false,6200,475],[false,10134,475]]],
   [520.067,[[false,5466,475],[false,9400,475]]],[525.533,[[false,3934,475]]],
   [529.467,[]],[516,[[false,4067,475],[false,9533,475]]]])
   assert.deepEqual(areas(at(t)),expected);
  assert.equal(new Set(by(at(516).areas,rain).map(a=>a.cast)).size,2);
  for(const [t,expected] of [[417.933,[1,1,0,0]],[419.933,[0,1,1,0]],[420.467,[0,0,0,1]],
   [1167.267,[1,1,0,0]],[1167.767,[0,1,0,0]],[1167.8,[0,1,1,0]],[1168.6,[0,0,0,1]],
   [1183.8,[1,1,0,0]],[1184,[0,0,0,0]],[1183.9,[1,1,0,0]]])assert.deepEqual(aim(at(t)),expected,String(t));
  assert.equal(at(418.933).aimBars[0].normal,2000);
  assert.equal(at(1167.517).aimBars[0].normal,500);
  assert.ok(index.known(7,418933,'rad'));
  assert.deepEqual(aim(at(418.933,'rad')),[1,0,0,0]);
  assert.deepEqual(aim(at(418.933,'dire')),[1,1,0,0]);
  assert.equal(at(1167.517,'rad').aimBars.length,0);
  assert.equal(at(1167.767).casts.find(c=>c.key===shot).aim,null);
  for(const [t,left] of [[1168.6,1000],[1169.599,1],[1169.6,0],[1168.61,990]])
   assert.deepEqual(clocks(at(t),shot).map(x=>x.remaining),left?[left]:[]);
  assert.ok(!index.alive(3,1184000));
  index.p.overrides['skill:'+rain]=false;
  index.p.overrides['skill:'+shot]=false;
  assert.deepEqual(areas(at(516)),[]);
  assert.deepEqual(aim(at(418.933)),[0,0,0,0]);
  assert.equal(clocks(at(1168.6),shot).length,0);
 });
}
function shard(model){
 modes(model,(at,index)=>{
  for(const t of [1311.5,1311.933,1312])assert.ok(index.alive(0,t*1000)&&index.alive(5,t*1000));
  assert.deepEqual(aim(at(1311.5)),[1,1,0,0]);
  assert.deepEqual(aim(at(1311.933)),[0,0,0,0]);
  assert.deepEqual(aim(at(1312.5)),[0,0,0,0]);
  assert.deepEqual(areas(at(3090.534)),[[true,66,0],[true,399,0],[true,733,0]]);
  assert.equal(areas(at(3090.535)).length,0);
  for(const [t,n] of [[1086.632,0],[1086.633,1],[1086.766,1],[1086.767,0]])
   assert.equal(by(at(t).flights,bomb).length,n,String(t));
  const impact=by(at(1086.767).areas,bomb);
  assert.equal(impact.length,1);
  assert.equal(impact[0].radius,375);
  assert.deepEqual(Array.from(impact[0].point,Math.round),[20518,15156]);
  assert.equal(by(at(1087.2).areas,bomb).length,0);
  const land=by(at(1087.2).moves,bomb).sort((a,b)=>a.actor-b.actor);
  assert.deepEqual(land.map(m=>[m.actor,m.handle,m.ally,m.ended,...m.origin,...m.dest]),[
   [2,1017186,false,true,20714,14905,21006,14531],
   [5,13469136,true,true,20274,15512,20027,15871]]);
  assert.ok(!by(at(1087.166).moves,bomb).find(m=>m.actor===2).ended);
  assert.ok(by(at(1087.167).moves,bomb).find(m=>m.actor===2).ended);
  for(const [t,left] of [[1086.767,3000],[1089.766,1],[1089.767,0],[1087.167,2600]])
   assert.deepEqual(clocks(at(t),bomb).map(m=>[m.target,m.label,m.remaining]),left?[[2,'缴械',left]]:[]);
  assert.equal(by(at(1086.72,'rad').flights,bomb).length,0);
  assert.equal(by(at(1086.72,'dire').flights,bomb).length,1);
  assert.equal(by(at(1086.99,'rad').moves,bomb).length,0);
  index.p.overrides['skill:'+bomb]=false;
  for(const key of ['areas','flights','moves','hits'])assert.equal(by(at(1086.99)[key],bomb).length,0);
  assert.equal(clocks(at(1087.2),bomb).length,0);
 });
}
function real(dir,old){
 const open=(id,folder=dir)=>load(JSON.parse(fs.readFileSync(path.join(folder,id+'.json'))));
 prototype(open(9165034472));
 shard(open(9166522850));
 if(old){
  const legacy=open(9165034472,old);
  assert.equal(legacy.at(418.933).aimBars.length,0);
  assert.equal(by(legacy.at(420.2).flights,shot).length,1);
  assert.equal(areas(legacy.at(516)).length,2);
  assert.equal(clocks(open(9166522850,old).at(1088),bomb).length,0);
 }
}
module.exports={synthetic};
if(require.main===module){synthetic();if(process.argv[2])real(...process.argv.slice(2));console.log('Sniper OK')}
