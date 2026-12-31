// node scripts/test-battle-huskar.cjs [current export directory] [previous directory]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const inner='huskar_inner_fire',leap='huskar_life_break',spear='huskar_burning_spear',mod='modifier_'+spear+'_debuff';
const marks=(scene,k)=>Array.from(scene.skillTimers.values()).filter(m=>m.key===k);
function count(scene,target){
 const found=scene.badges.get(target)?.filter(m=>m.skill===spear)||[];
 assert.ok(found.length<=1);
 return found[0]?.count||0;
}
function synthetic(){
 const events=[],event=(t,type,n,j=1)=>events.push([t*30,t,'modifier_'+type,'huskar',j===1?'axe':'lion',mod,n,9,null,spear,15,null]);
 for(const j of [1,2]){event(1,'stack_event',1,j);event(1,'add',1,j)}
 for(const n of [9,8,7])event(2,'stack_event',n);
 event(3,'stack_event',6);event(4,'remove',0);event(5,'stack_event',1);event(5,'add',1);
 const d={id:1,duration:10,mapBuild:'dota_v7053',heroNames:['huskar','axe','lion'],teams:[2,3,3],events,
  frames:[[0,0,[12000,13000,14000].map(x=>[x,15000,100,100,10,10,10,15,[],[]])]],
  battle:{version:1,names:[spear],life:[[0,1],[0,1],[0,1]],paths:[[],[],[]],casts:[],regions:[],moves:[],
   flights:[],channels:[],hits:[],links:[],globals:[]}};
 const {at,index,run}=load(d);
 for(const mode of ['default','all']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  for(const [t,n] of [[2,7],[1,1],[4,0],[3,6],[2,7],[5,1]]){
   assert.equal(count(at(t),1),n);
   assert.equal(count(at(t),2),1);
  }
  index.p.overrides['skill:'+spear]=false;
  assert.equal(count(at(2),1),0);
 }
}
function real(dir,old){
 const open=(id,folder=dir)=>load(JSON.parse(fs.readFileSync(path.join(folder,id+'.json'))));
 const {at,index}=open(9166249949),hits=(s,k)=>s.hits.filter(h=>h.key===k);
 assert.ok(at(634.4).connections.find(c=>c.key===leap&&c.target===8).trails.some(l=>l.length>1));
 assert.equal(hits(at(634.4),leap).length,0);
 assert.equal(at(634.567).connections.filter(c=>c.key===leap).length,0);
 assert.equal(hits(at(634.567),leap).length,1);
 for(const [t,n] of [[802.5,4],[804.467,9],[804.9,0],[804.899,9],[802.5,4]]){
  assert.equal(count(at(t),9),n);
  assert.equal(hits(at(t),spear).length,0);
 }
 assert.equal(count(at(802.5),7),1);
 assert.equal(at(1030.5).areas.find(a=>a.key===inner).radius,500);
 assert.equal(hits(at(1030.5),inner).length,1);
 assert.equal(at(1030.899).moves.find(m=>m.key===inner).ended,false);
 assert.equal(at(1030.9).moves.find(m=>m.key===inner).ended,true);
 assert.equal(marks(at(1032.766),inner)[0].label,'沉默');
 assert.equal(marks(at(1032.767),inner).length,0);
 index.p.overrides['skill:'+inner]=false;
 assert.equal(marks(at(1031),inner).length,0);
 const b=open(9168299909);
 assert.ok(b.at(2196.1).connections.some(c=>c.key===leap));
 assert.ok(!b.at(2196.233).connections.some(c=>c.key===leap));
 assert.equal(hits(b.at(2196.25),leap).length,0);
 assert.equal(hits(b.at(2216.633),leap)[0].target,3);
 assert.deepEqual(marks(b.at(2216.633),leap).map(m=>[m.label,m.remaining]).sort(),[['减速',5000],['嘲讽',3000]]);
 assert.equal(marks(b.at(2219.633),leap).length,0);
 b.index.p.overrides['skill:'+leap]=false;
 assert.equal(marks(b.at(2217),leap).length,0);
 assert.equal(count(open(9167119976).at(1929.84),5),2);
 const upgraded=open(9169051896).at(2581.04);
 assert.deepEqual([count(upgraded,2),count(upgraded,3)],[1,2]);
 if(old)assert.equal(count(open(9166249949,old).at(804.467),9),9);
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(...process.argv.slice(2));console.log('Huskar OK')
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
