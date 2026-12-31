// node scripts/test-battle-legion.cjs [new export directory] [old export directory]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture}=require('../../../scripts/battle-tests/records.cjs'),{load}=require('../../../scripts/battle-tests/player.cjs');
const lc='legion_commander',duel=lc+'_duel',odds=lc+'_overwhelming_odds',press=lc+'_press_the_attack';
const fight='modifier_'+duel,buff='modifier_'+press,boost=fight+'_damage_boost';
const cues=(s,kind)=>Array.from(s.legion).filter(m=>m.kind===kind);
const get=(s,kind)=>cues(s,kind)[0];
function synthetic(){
 const d=fixture([lc,'axe','lion'],[duel,odds,press,fight,buff]);
 d.teams[2]=2;
 const b=d.battle;
 const cast=(ms,key,target,flags)=>[ms,key,0,target,15,500,600+key,target<0?0:500+target,ms/10,2,flags,
  target<0?5:6,0,12000,13000,ms/10-5,0,0,0,ms];
 const link=(ms,key,target,serial,end,normal)=>[ms,target,3+(key===2?1:0),0,0,serial,
  500+target,500,key,end,normal,600+key,15];
 const reward=(ms,total,type='modifier_stack_event')=>[ms/10,ms/1000,type,lc,lc,boost,total,-1,null,duel,15,null];
 b.casts=[cast(1000,0,1,2),cast(1100,1,-1,4),cast(3700,2,-1,2),cast(8500,0,1,0),cast(14000,0,1,0)];
 b.links=[
  link(1000,0,0,11,3100,4500),link(1020,0,1,12,3000,4500),
  link(3000,2,0,13,3700,5000),link(3700,2,0,13,8700,5000),link(3700,2,2,14,8700,5000),
  link(8500,0,0,15,13000,4500),link(8500,0,1,16,13000,4500),
  link(14000,0,0,17,15000,4500)
 ];
 b.life[2].push(4200,0,4500,1);
 b.regions=[
  [3000,3000,0,500,12000,13000,500,0,15,2318,3000,[],[],0,3000,13,0,0,3000,-1,500,500,3000,3000,-1,2],
  [3700,3700,2,500,12600,13000,500,0,15,2062,3700,[],[],0,3700,13,0,0,3700,-1,500,500,3700,3700,0,2]
 ];
 d.events=[reward(300,70),reward(3000,100,'modifier_add'),reward(3000,100),reward(3000,100)];
 const {at,index,run}=load(d);
 for(const mode of ['default','all']){
  run("for(const g of ['skill','state'])BattleIndex.select(battle.p,g,'"+mode+"')");
  assert.equal(get(at(1.019),'duel'),undefined);
  assert.equal(get(at(1.02),'duel').remaining,4480);
  assert.equal(get(at(1.1),'odds').radius,700);
  assert.equal(get(at(1.6),'odds'),undefined);
  assert.equal(get(at(1.2,'rad'),'duel'),undefined);
  assert.equal(get(at(1.2,'dire'),'duel').target,1);
  assert.equal(get(at(1.8,'rad'),'duel').target,1);
  assert.equal(get(at(2.999),'duel').remaining,2501);
  assert.equal(get(at(3),'duel'),undefined);
  assert.deepEqual(cues(at(3),'winner').map(m=>m.bonus),[30]);
  assert.equal(get(at(3),'pressArea').auto,true);
  assert.equal(get(at(3.649),'press').dispel,true);
  assert.equal(get(at(3.65),'press').dispel,false);
  assert.equal(get(at(3.699),'press').remaining,4301);
  assert.deepEqual(cues(at(3.7),'press').map(m=>m.remaining),[5000,5000]);
  assert.deepEqual(cues(at(3.7),'pressArea').map(m=>m.point[0]),[12600]);
  assert.equal(get(at(3.7,'dire'),'pressArea'),undefined);
  assert.deepEqual(cues(at(4.5),'press').map(m=>m.target),[0]);
  assert.equal(get(at(8.7),'press'),undefined);
  assert.equal(get(at(12.999),'duel').remaining,1);
  assert.equal(at(13).legion.length,0);
  assert.equal(at(14).legion.length,0);
  assert.equal(at(14).casts[0].key,duel);
  index.p.overrides['skill:'+duel]=false;
  assert.equal(get(at(1.1),'duel'),undefined);
  assert.equal(get(at(3),'winner'),undefined);
  assert.ok(get(at(3),'pressArea'));
  index.p.overrides['skill:'+press]=false;
  assert.equal(at(3).legion.length,0);
  index.p.overrides['skill:'+odds]=false;
  assert.equal(at(1.1).legion.length,0);
 }
 run("BattleIndex.select(battle.p,'skill','all')");
 index.p.overrides['state:'+buff]=false;
 assert.equal(get(at(3),'press'),undefined);
 // A shortened opponent timer wins over the nominal LC duration. Early
 // removal without a reward (e.g. separation) ends both cues immediately.
 b.links[6][10]=3375;
 b.links[6][9]=11400;
 b.regions.push([1100,1100,1,500,12000,13000,700,0,5,2063,1100,[],[],0,1100,0]);
 const short=load(d);
 assert.ok(get(short.at(1.1,'rad'),'odds'));
 assert.equal(get(short.at(1.1,'dire'),'odds'),undefined);
 assert.equal(get(short.at(8.5),'duel').remaining,3375);
 assert.equal(get(short.at(11.399),'duel').remaining,476);
 assert.equal(short.at(11.4).legion.length,0);
 b.links[1][12]=10;
 b.links[0][7]=999;
 assert.equal(get(load(d).at(1.1),'duel'),undefined);
 b.links[0][7]=500;
 assert.equal(get(load(d).at(1.1,'rad'),'duel'),undefined);
}
function real(dir,old){
 let checks=0;
 const open=(id,folder=dir)=>{
  const d=JSON.parse(fs.readFileSync(path.resolve(folder,id+'.json')));
  const model=load(d),b=d.battle,actor=model.slot(lc),times=new Set();
  if(folder!==dir)return model;
  const edge=t=>{if(t>0){times.add(t-1);times.add(t)}};
  const skill=c=>c[2]===actor&&[duel,odds,press].includes(b.names[c[1]]);
  for(const c of b.casts)if(skill(c))edge(c[0]);
  for(const z of b.regions)if(skill(b.casts[z[2]])){edge(z[0]);edge(z[0]+500)}
  for(const r of b.links)if(r[3]===actor&&[fight,buff].includes(b.names[r[2]])){edge(r[0]);edge(r[9])}
  for(const t of times){
   const all=model.at(t/1000).legion;
   const tags=all.map(m=>m.kind+':'+m.target);
   assert.equal(new Set(tags).size,tags.length,id+' duplicate at '+t);
   for(const side of ['rad','dire'])for(const cue of model.at(t/1000,side).legion){
    assert.ok(all.some(m=>JSON.stringify(m)===JSON.stringify(cue)),id+' unexpected '+side+' cue at '+t);
    for(const j of [cue.actor,cue.target])if(j!=null)assert.ok(model.index.known(j,t,side),id+' hidden hero at '+t);
   }
  }
  checks+=times.size*3;
  return model;
 };
 const first=open(9165034472);
 const verify=({at,slot})=>{
  assert.equal(get(at(668.799),'duel'),undefined);
  assert.equal(get(at(668.8),'duel').remaining,4000);
  const s=at(669.167);
  assert.equal(get(s,'odds').radius,600);
  assert.equal(get(s,'duel').target,slot('techies'));
  assert.equal(s.areas.filter(z=>z.key===odds).length,0);
  assert.ok(get(at(671.566),'duel'));
  assert.equal(get(at(671.567),'duel'),undefined);
  assert.deepEqual(cues(at(671.567),'winner').map(m=>[m.target,m.bonus]),[[slot(lc),10]]);
  assert.equal(get(at(673),'winner'),undefined);
 };
 verify(first);
 assert.equal(get(first.at(2014.133),'duel').remaining,5750);
 if(old)verify(open(9165034472,old));
 const sniper=open(9166522899);
 // The copied and original duels have independent handles and end
 // separately. Each change replaces the winner's previous caption.
 assert.deepEqual(cues(sniper.at(899.2),'duel').map(m=>m.target).sort(),
  [sniper.slot('snapfire'),sniper.slot('witch_doctor')].sort());
 assert.deepEqual(cues(sniper.at(902.067),'duel').map(m=>m.target),[sniper.slot('witch_doctor')]);
 for(const t of [902067,902467])
  assert.deepEqual(cues(sniper.at(t/1000),'winner').map(m=>[m.from,m.bonus]),[[t,10]]);
 assert.equal(get(sniper.at(902.467),'duel'),undefined);
 const reflected=sniper.at(2369.033);
 assert.equal(cues(reflected,'duel').length,1);
 assert.equal(Array.from(reflected.badges.values()).flat().some(m=>m.key===fight),false);
 assert.ok(reflected.badges.get(sniper.slot('witch_doctor')).some(m=>m.skill==='item_lotus_orb'));
 assert.deepEqual(cues(sniper.at(2372.033),'winner').map(m=>m.bonus),[60]);
 assert.equal(get(sniper.at(1020.667),'duel').target,sniper.slot('sniper'));
 assert.ok(get(sniper.at(1024.199),'duel'));
 assert.equal(get(sniper.at(1024.2),'duel'),undefined);
 assert.deepEqual(cues(sniper.at(1024.2),'winner').map(m=>[m.target,m.bonus]),[[sniper.slot('sniper'),10]]);
 const {at,slot}=open(9168299959);
 assert.ok(get(at(1585.266),'press'));
 assert.equal(get(at(1585.267),'press'),undefined);
 const both=at(1669.133);
 assert.equal(get(at(1666.8),'duel').target,slot('necrolyte'));
 assert.deepEqual(cues(both,'winner').map(m=>[m.target,m.bonus]),[[slot(lc),30]]);
 assert.equal(get(both,'pressArea').auto,true);
 assert.equal(get(both,'press').remaining,5000);
 assert.equal(get(at(1674.133),'press'),undefined);
 assert.equal(get(at(1791.832),'press').remaining,3101);
 assert.deepEqual(cues(at(1791.833),'press').map(m=>m.remaining),[5000]);
 const multi=at(1846.767);
 assert.deepEqual(cues(multi,'pressArea').map(m=>m.radius),[500]);
 assert.deepEqual(cues(multi,'press').map(m=>m.target).sort(),[lc,'witch_doctor','muerta'].map(slot).sort());
 const center=get(multi,'pressArea').point;
 assert.ok(Math.hypot(center[0]-17410.279,center[1]-10184.956)<1);
 const auto=at(2340.367);
 assert.deepEqual(cues(auto,'pressArea').map(m=>m.auto),[true]);
 const point=get(auto,'pressArea').point;
 assert.ok(Math.hypot(point[0]-11167.46,point[1]-19928.88)<1);
 assert.deepEqual(cues(auto,'press').map(m=>m.target).sort(),[slot(lc),slot('muerta')].sort());
 assert.deepEqual(cues(at(2345.366),'press').map(m=>m.remaining),[1,1]);
 assert.equal(cues(at(2345.367),'press').length,0);
 const shard=at(2406.767);
 assert.equal(get(shard,'odds').radius,700);
 assert.equal(shard.casts.concat(shard.hits,shard.areas).filter(c=>c.key===odds).length,0);
 assert.equal(get(at(2407.267),'odds'),undefined);
 assert.deepEqual(cues(at(1669.133),'winner').map(m=>m.bonus),[30]);
 const wind=open(9167091610),blocked=wind.at(1662.3);
 assert.equal(get(wind.at(623.399),'duel').remaining,1);
 assert.equal(wind.at(623.4).legion.length,0);
 assert.ok(blocked.casts.some(c=>c.key===duel));
 assert.equal(get(blocked,'duel'),undefined);
 console.log('Legion Commander: four real matches, '+checks+' boundary views passed');
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(...process.argv.slice(2))
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
