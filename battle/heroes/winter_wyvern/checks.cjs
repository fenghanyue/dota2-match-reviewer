// node scripts/test-battle-wyvern.cjs [current export directory] [previous directory]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const wy='winter_wyvern',burn=wy+'_arctic_burn',ice=wy+'_cold_embrace',curse=wy+'_winters_curse',ball=wy+'_splinter_blast';
const marks=(s,k)=>Array.from(s.skillTimers.values()).filter(m=>m.key===k);
const flights=s=>Array.from(s.flights).filter(f=>f.key===ball);
const hits=s=>Array.from(s.hits).filter(h=>h.key===ball).map(h=>h.target);
function synthetic(){
 const d={id:1,duration:10,mapBuild:'dota_v7053',heroNames:[wy,'axe','lion'],teams:[2,3,3],events:[],
  frames:[[0,0,[12000,13000,14000].map((x,j)=>[x,15000,100,100,10,10,10,j===2?10:15,[],[]])]],
  battle:{version:1,names:[curse,'modifier_'+curse+'_aura','modifier_'+curse,ball],
   life:[[0,1],[0,1],[0,1,2500,0]],paths:[[],[],[]],regions:[],moves:[],channels:[],globals:[],hits:[],
   casts:[[1000,0,0,1,15,11,55,22,1,1,0,6,0,12000,15000,0],[4000,3,0,1,15,11,56,22,2,1,0,6,0,12000,15000,0]],
   links:[[1000,1,1,0,0,20,22,11,0,2000,3500,55,15,525],[2000,1,1,0,0,20,22,11,0,4200,4000,55,15,525],
    [1000,2,2,0,22,21,33,11,0,3200,3500,55,10],[1100,2,2,0,99,22,33,11,0,3300,3500,55,10]],
   flights:[[4000,4700,3,0,1,1,1,11,22,30,12000,15000,1200,[-4001,12000,15000,700,1000,0],15,1,56,500],
    [4400,4500,3,0,2,1,1,0,33,31,13000,15000,1000,[-4401,13000,15000,100,100,0],10,2,0,500]]}};
 const {at,index,run}=load(d);
 for(const mode of ['default','all']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  assert.equal(at(1.4).curseLines.length,1);
  assert.equal(at(1.4,'rad').curseLines.length,0);
  assert.equal(at(1.4,'dire').curseLines.length,1);
  assert.equal(at(2.5).curseLines.length,0);
  assert.equal(marks(at(2),curse).find(m=>m.target===1).remaining,3000);
  assert.equal(marks(at(1.999),curse).find(m=>m.target===1).remaining,2501);
  assert.equal(marks(at(4.2),curse).length,0);
  assert.equal(flights(at(4.45,'rad')).length,0);
  assert.equal(flights(at(4.5)).length+hits(at(4.5)).length,0);
  index.p.overrides['skill:'+curse]=false;
  index.p.overrides['skill:'+ball]=false;
  assert.equal(at(1.4).curseLines.length+at(1.4).iceRings.length+marks(at(1.4),curse).length,0);
  assert.equal(flights(at(4.15)).length,0);
 }
 require('./tracks.cjs').fixture(load);
}
function real(dir,old){
 const open=(id,folder=dir)=>load(JSON.parse(fs.readFileSync(path.join(folder,id+'.json'))));
 const {at,index}=open(9166189909);
 for(const [t,remaining] of [[100.867,8000],[108.867,null],[1562.167,0],[1567.967,null],[1576.4,0],[1567.967,null],[1562.167,0]]){
  const s=at(t);
  assert.equal(marks(s,burn)[0]?.remaining??null,remaining);
  assert.ok(!s.toggles.some(v=>v.key===burn));
 }
 // Two nonhero orders in the same cast window. The second order
 // targets 7242743, the original projectile follows 11946258.
 for(const side of ['all','rad']){
  assert.equal(flights(at(1388.17,side))[0].targetHandle,11946258);
  assert.equal(flights(at(1388.33,side))[0].target,9);
 }
 assert.equal(flights(at(1388.17,'dire')).length,0);
 index.p.layers.lanes=false;
 assert.equal(flights(at(1388.17,'rad')).length,0);
 index.p.layers.lanes=true;
 assert.equal(flights(at(2772.88))[0].targetHandle,13173965);
 assert.equal(flights(at(2773.5))[0].target,6);
 assert.equal(flights(at(593.132))[0].target,8);
 assert.equal(flights(at(593.133)).length+hits(at(593.133)).length,0);
 assert.equal(flights(at(500.1))[0].target,3);
 const parts=flights(at(500.133));
 assert.deepEqual(parts.map(f=>f.target).sort(),[5,7]);
 assert.ok(parts.every(f=>f.shard&&f.origin.join()==='18532,10930'));
 assert.equal(at(500.2).iceRings[0].radius,500);
 assert.deepEqual(hits(at(500.3)),[5]);
 assert.equal(flights(at(500.3))[0].target,7);
 assert.deepEqual(hits(at(500.433)).sort(),[5,7]);
 for(const [t,n,m] of [[918.567,1,3500],[921.733,2,1834],[921.732,1,335],[921.733,2,1834],[923.567,0,null]]){
  const s=at(t);assert.equal(s.curseLines.length,n);
  assert.equal(marks(s,curse).find(m=>m.target===9)?.remaining??null,m);
 }
 assert.deepEqual(Array.from(at(921.8).curseLines,l=>l.source).sort(),[6,7]);
 assert.equal(marks(at(923.567),curse).length,2);
 assert.equal(marks(at(923.6),curse).length,0);
 assert.equal(marks(at(1374.367),ice)[0].target,2);
 assert.equal(marks(at(1378.367),ice).length,0);
 for(const [key,t] of [[ice,1375],[burn,1563],[curse,921.8]]){
  index.p.overrides['skill:'+key]=false;
  assert.equal(marks(at(t),key).length,0);
 }
 const late=open(9166249957);
 assert.equal(flights(late.at(2151.2))[0].targetHandle,11045315);
 assert.equal(marks(late.at(2777),ice)[0].target,7);
 assert.equal(marks(late.at(2781),ice).length,0);
 assert.equal(late.at(4631.5).iceRings[0].radius,675);
 assert.deepEqual(hits(late.at(4631.267)),[]);
 assert.deepEqual(marks(late.at(4631.767),ball).map(m=>[m.target,m.remaining]),[[3,966]]);
 assert.deepEqual(marks(late.at(4632.333),ball).map(m=>[m.target,m.remaining]).sort(),[[0,1150],[3,400]]);
 assert.deepEqual(marks(late.at(4632.734),ball).map(m=>m.target),[0]);
 if(old)assert.equal(flights(open(9166189909,old).at(500.2)).length,2);
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(...process.argv.slice(2));console.log('Wyvern OK')
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
