// node scripts/test-battle-sniper.cjs [current exports] [old exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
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
 const stun=(t,type,life)=>[t*30,t,'modifier_'+type,'sniper','axe','modifier_stunned',1,life,null,shot,15,null];
 const d={id:1,duration:10,mapBuild:'dota_v7053',heroNames:['sniper','axe','lion'],teams:[2,3,3],
  events:[[105,3.5,'modifier_add','sniper','axe',slow,1,3,null,bomb,15,null],
   stun(5.2,'add',.8),stun(6,'remove',0),stun(8,'add',1.2),stun(8.5,'remove',0)],
  frames:[frame(0,15),frame(2.1,10),frame(2.25,15)],
  battle:{version:1,names:[shot,lock,rain,bomb,slow,knock],life:[[0,1],[0,1],[0,1]],paths:[[],[],[]],
   casts:[cast(1800,0,2,102),cast(3300,3,-1,0),cast(7200,0,-1,404),cast(7500,2,-1,0)],
   moves:[],channels:[],globals:[],
   hits:[hit(3000),hit(4000),hit(5000),[5200,0,0,1,15,13000,15000,0,101,120,0,3,0,-1],
    [5200,0,0,1,15,13000,15000,0,101,180,0,3,0,-1]],
   flights:[[1800,2400,0,0,2,1,0,100,102,22,12000,15000,2500,[-1801,12000,15000,200,500,0,200,500,0],15,1,99]],
   links:[sight(1000,1100,1,11),sight(1150,1300,1,12),sight(1300,2400,2,13)],
   regions:[[6700,7600,2,404,14500,15000,0,500,15,9,6700,[7100,14501,15000,10],[],0,6700,14,0,0,6700,-1,0,0,6700,7600,0,1],
    [7500,10001,3,405,13000,15000,400,11300,15,20559,8700,[],[],0,7500,15,0,0,8700,0,400,400,7500,10001,0]]}};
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
  assert.equal(by(at(5.2).hits,shot).length,1);
  assert.deepEqual(clocks(at(5.2),shot).map(m=>m.remaining),[800]);
  assert.deepEqual(clocks(at(8),shot).map(m=>m.remaining),[1200]);
  assert.equal(clocks(at(8.5),shot).length,0);
  assert.deepEqual(areas(at(10)),[[false,8800,400]]);
  assert.deepEqual(areas(at(10.001)),[]);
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
function pair(model){
 modes(model,(at,index)=>{
  const target=['antimage','obsidian_destroyer'].map(model.slot);
  assert.equal(by(at(2387.934).flights,bomb).length,1);
  assert.equal(by(at(2387.967).areas,bomb).length,1);
  const moves=by(at(2388.16).moves,bomb).filter(m=>!m.ally);
  assert.deepEqual(moves.map(m=>m.actor).sort(),target.sort());
  assert.equal(new Set(moves.map(m=>m.handle)).size,2);
  assert.equal(new Set(moves.map(m=>m.dest.join())).size,2);
  assert.equal(new Set(moves.map(m=>m.cast)).size,1);
  const landed=by(at(2388.434).moves,bomb).filter(m=>!m.ally).sort((a,b)=>a.actor-b.actor);
  assert.deepEqual(landed.map(m=>[m.handle,...m.origin,...m.dest,m.ended]),[
   [5293374,21568,12500,21216,12182,true],[5391757,21759,12607,21638,12148,true]]);
  assert.deepEqual(clocks(at(2387.967),bomb).map(m=>m.remaining),[3300,3300]);
  assert.equal(clocks(at(2391.267),bomb).length,0);
  index.p.overrides['skill:'+bomb]=false;
  assert.equal(by(at(2388.16).moves,bomb).length,0);
 });
}
function copies(model){
 const owner=3211616,clones=[3278972,4770041,8832271,14567371];
 const ids=rows=>Array.from(rows,m=>m.handle).sort((a,b)=>a-b);
 modes(model,(at,index)=>{
  const mark=at(2106.3).crosshairs[0];
  assert.equal(mark.handle,3278972);
  assert.equal(mark.target,-1);
  assert.equal(at(2106.3,'dire').crosshairs.length,0);
  assert.equal(by(at(2107.5).flights,shot)[0].targetHandle,mark.handle);
  assert.equal(by(at(2772.23).areas,bomb).length,1);
  for(const t of [2772.23,2772.42,2772.23]){
   const s=at(t),push=by(s.moves,bomb).filter(m=>!m.ally);
   assert.deepEqual(ids(push),[owner,...clones]);
   assert.equal(new Set(push.map(m=>m.cast)).size,1);
   assert.equal(new Set(push.map(m=>m.dest.join())).size,5);
   assert.deepEqual(ids(s.copyDisarms),clones);
   assert.deepEqual(clocks(s,bomb).map(m=>m.target),[8]);
   assert.equal(by(s.hits,bomb).length,0);
  }
  const landed=by(at(2772.42).moves,bomb).map(m=>[m.handle,...m.dest]).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(landed,[[owner,19081,22154],[3278972,19232,21829],[4770041,19187,21935],
   [8832271,18841,22348],[14567371,18881,22282]]);
  assert.equal(clocks(at(2774.532),bomb).length,1);
  assert.equal(clocks(at(2774.533),bomb).length,0);
  assert.deepEqual(ids(at(2774.533).copyDisarms),clones);
  assert.equal(at(2774.534).copyDisarms.length,0);
  assert.equal(clocks(at(2774.534),bomb).length,0);
  index.p.overrides['skill:'+bomb]=false;
  assert.equal(at(2772.23).copyDisarms.length,0);
  assert.equal(by(at(2772.23).moves,bomb).length,0);
 });
}
function real(dir,old){
 const open=(id,folder=dir)=>load(JSON.parse(fs.readFileSync(path.join(folder,id+'.json'))));
 prototype(open(9165034472));
 shard(open(9166522850));
 pair(open(9169499976));
 copies(open(9169499895));
 if(old){
  const legacy=open(9165034472,old);
  assert.equal(legacy.at(418.933).aimBars.length,0);
  assert.equal(by(legacy.at(420.2).flights,shot).length,1);
  assert.equal(areas(legacy.at(516)).length,2);
  assert.equal(clocks(open(9166522850,old).at(1088),bomb).length,0);
 }
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(...process.argv.slice(2));console.log('Sniper OK')
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
