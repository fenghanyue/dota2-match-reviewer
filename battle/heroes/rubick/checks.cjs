// node scripts/test-battle-rubick.cjs [new export directory] [legacy directory]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const lift='rubick_telekinesis',bolt='rubick_fade_bolt',steal='rubick_spell_steal',impale='lion_impale';
const lifted=s=>Array.from(s.skillTimers.values()).filter(m=>m.key===lift);
const gained=s=>Array.from(s.spellSteals,m=>m.key);
const count=(rows,k)=>rows.filter(r=>r.key===k).length;
function synthetic(){
 const visible=[12000,13000,14000].map(x=>[x,15000,100,100,10,10,10,15,[],[]]);
 const d={id:1,duration:10,mapBuild:'dota_v7053',heroNames:['rubick','axe','lion'],teams:[2,3,3],events:[],
  frames:[[0,0,visible]],battle:{version:1,names:[steal,impale,bolt,lift,'axe_berserkers_call'],
   life:[[0,1,2650,0,3200,1],[0,1],[0,1]],paths:[[],[],[]],links:[],flights:[],moves:[],channels:[],globals:[],hits:[],
   casts:[[1000,0,0,2,15,11,55,33,1,1,0,6,0,12000,15000,0],[2200,0,0,2,15,11,55,33,2,1,2,6,0,12000,15000,0],
    [4000,2,0,1,15,11,56,22,3,1,0,6,0,12000,15000,0],[6000,3,0,1,15,11,57,22,4,1,0,6,0,12000,15000,0]],
   spellSteals:[[1300,0,1,111,20,71],[1300,0,4,112,20,71],[2500,1,1,113,21,72]],
   fadeBolts:[[4000,2,11,22,0,1,12000,15000,13000,15000,15,15],
    [4250,2,22,33,1,2,13000,15000,14000,15000,15,10]],
   regions:[[6000,6430,3,22,13000,15000,0,1000,15,9,6000,[],[6200,13000,15500,500],0,6000,89]]}};
 const {at,index,run}=load(structuredClone(d));
 for(const mode of ['default','all']){
  for(const g of ['skill','state'])run("BattleIndex.select(battle.p,'"+g+"','"+mode+"')");
  for(const t of [1.299,1.3,2.06,2.059,1.3,2.5,2.65,3.2]){
   const seen=t>=1.3&&t<2.06||t===2.5;
   for(const side of ['all','rad','dire'])assert.deepEqual(gained(at(t,side)),seen&&side!=='dire'?[impale]:[],String(t)+side);
  }
  assert.equal(at(4.25).fadeBolts.length,2);
  assert.equal(at(4.25,'rad').fadeBolts.length,1);
  assert.equal(at(4.47,'rad').fadeBolts.length,0);
  assert.equal(at(4.72).fadeBolts.length,0);
  assert.equal(lifted(at(6.2))[0].target,1);
  assert.equal(at(6.2).lifts[0].aim.join(),'13000,15500');
  assert.equal(at(6.2,'dire').lifts.length,0);
  assert.equal(at(6.43).lifts.length+lifted(at(6.43)).length,0); // interrupted, no impact evidence
  for(const key of [steal,bolt,lift])index.p.overrides['skill:'+key]=false;
  assert.equal(at(1.4).spellSteals.length+at(4.3).fadeBolts.length+at(6.2).lifts.length+lifted(at(6.2)).length,0);
 }
 for(const [field,col,value] of [['spellSteals',1,2],['spellSteals',2,99],['fadeBolts',10,16],['fadeBolts',3,11]]){
  const bad=structuredClone(d);bad.battle[field][0][col]=value;
  assert.throws(()=>load(bad),new RegExp(field));
 }
 delete d.battle.spellSteals;delete d.battle.fadeBolts;
 assert.deepEqual(gained(load(d).at(1.4)),[]);
}
function real(dir,old){
 const open=(id,base=dir)=>load(JSON.parse(fs.readFileSync(path.join(base,id+'.json'))));
 {
  const {at,index}=open(9165199984);
  for(const [t,target,label] of [[166.933,5,'升空'],[167.899,5,'升空'],[167.9,6,'眩晕'],[168.832,6,'眩晕'],
   [1316.4,1,'升空'],[1416.267,3,'升空'],[1417.4,7,'眩晕'],[2254.733,5,'眩晕']])
   assert.deepEqual(lifted(at(t)).map(m=>[m.target,m.label]),[[target,label]],String(t));
  for(const t of [168.833,1317.5,1418.233,2256.1])assert.equal(lifted(at(t)).length,0);
  assert.equal(lifted(at(1317.25))[0].remaining,250);
  assert.equal(at(167.866).lifts.length,0);
  assert.equal(at(167.867).lifts[0].aim.join(),'22521,12789');
  assert.equal(at(167.867,'dire').lifts.length,0);
  assert.equal(at(167.9).lifts[0].point.join(),'22535.63,12820.717');
  assert.equal(at(168.32).lifts.length,0);
  assert.equal(at(269.9).lifts.length,0);
  assert.equal(at(269.933).lifts[0].radius,322);
  assert.equal(at(269.933).lifts[0].origin,undefined); // no direction and no displacement
  for(const [t,r] of [[167.9,308],[1317.5,334],[1417.4,395],[2254.733,419]]){
   const s=at(t);assert.equal(s.lifts.length,1);assert.equal(s.lifts[0].radius,r);
   assert.equal(count(s.areas,lift)+count(s.hits,lift),0);
  }
  assert.equal(at(2254.5).lifts[0].handle,14469210);
  assert.equal(at(2254.5).lifts[0].remaining,233);
  assert.equal(at(2254.5,'dire').lifts.length,0);
  index.p.layers.lanes=false;
  assert.equal(at(2254.5).lifts.length,0);
  for(const t of [1968,2271.567])assert.deepEqual(gained(at(t)),['broodmother_spin_web']);
 }
 {
  const {at,index,run}=open(9165658871);
  const sequence=[8832461,13632902,2001202,3196747,11814167,4195641,2753961];
  for(const mode of ['default','all']){
   run("BattleIndex.select(battle.p,'skill','"+mode+"')");
   for(const [i,t] of [1654.8,1655.067,1655.333,1655.567,1655.8,1656.067].entries()){
    const s=at(t),hop=s.fadeBolts.find(f=>f.at===Math.round(t*1000));
    assert.deepEqual([hop?.source,hop?.target],sequence.slice(i,i+2),String(t));
    assert.ok(!s.casts.some(c=>c.key===bolt&&c.aim));
    assert.ok(!s.fadeBolts.some(f=>f.source===13632902&&f.target===11814167));
   }
   assert.equal(at(1656.537).fadeBolts.length,0);
   assert.equal(count(at(1655.91).hits,bolt),0);
   for(const side of ['all','rad','dire'])
    assert.ok(at(1655.4,side).fadeBolts.some(f=>f.sourceWild&&f.targetWild&&f.source===2001202&&f.target===3196747));
   assert.equal(count([...at(1657).badges.values()].flat(),'modifier_'+bolt+'_debuff'),0);
  }
  index.p.layers.neutrals=false;
  assert.equal(at(1655.4).fadeBolts.length,0);
  assert.equal(count(at(1655.63).hits,bolt),1);
  index.p.layers.neutrals=true;
  index.p.layers.flights=false;assert.equal(at(1655.4).fadeBolts.length,0);
 }
 {
  const {at,index,run}=open(9166599927);
  assert.equal(count(at(581.49).flights,steal),1);
  assert.equal(count(at(581.49).casts,steal),1);
  for(const t of [581.732,581.733,582.492,582.493,582.6,581.8]){
   for(const side of ['all','rad','dire'])
    assert.deepEqual(gained(at(t,side)),side!=='dire'&&t>=581.733&&t<582.493?[impale]:[],String(t)+side);
  }
  assert.equal(count(at(581.733).flights,steal)+count(at(581.733).casts,steal),0);
  run("BattleIndex.select(battle.p,'state','all')");
  assert.ok(run('statuses.flat().some(s=>s.kind==="modifier_rubick_spell_steal"&&s.from<582.6&&s.end>582.6)'));
  assert.equal(count([...at(582.6).badges.values()].flat(),'modifier_'+steal),0);
  index.p.overrides['skill:'+steal]=false;assert.equal(at(581.84).spellSteals.length,0);
  if(old)assert.deepEqual(gained(open(9166599927,old).at(581.84)),[]);
 }
 {
  const {at,run}=open(9166249957);
  for(const mode of ['default','all']){
   for(const g of ['skill','state'])run("BattleIndex.select(battle.p,'"+g+"','"+mode+"')");
   for(const [t,k] of [[2657.06,'kunkka_ghostship'],[2908.7,'techies_sticky_bomb'],[3113.2,'bane_fiends_grip']]){
    assert.deepEqual(gained(at(t)),[k]);
    assert.deepEqual(gained(at(t+1)),[]);
    assert.equal(count([...at(t+1).badges.values()].flat(),'modifier_'+steal),0);
   }
   for(const t of [3104.95,3115.2])assert.deepEqual(gained(at(t)),[]); // illusion order, then copied modifiers
  }
 }
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(...process.argv.slice(2));console.log('Rubick OK')
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
