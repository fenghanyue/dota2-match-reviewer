// node scripts/test-battle-leshrac.cjs [directory of compact exports]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const hero='leshrac',earth='leshrac_split_earth',edict='leshrac_diabolic_edict',
 storm='leshrac_lightning_storm',nova='leshrac_pulse_nova',nihil='leshrac_greater_lightning_storm';
const aura=(s,key)=>s.leshAuras.find(a=>a.key===key);
const ground=s=>Array.from(s.splitEarth,r=>[r.radius,r.impact]);
const stunned=(s,j)=>s.badges.get(j)?.find(b=>b.skill===earth);
const disarmed=s=>[...s.skillTimers.values()].filter(a=>a.key===nihil&&a.label==='缴械').map(a=>a.target).sort();
const active=s=>s.toggles.some(t=>t.key===nova);
function switches({at,index,run},time,key,test){
 for(const mode of ['default','all','none']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  if(mode==='none')index.p.overrides['skill:'+key]=true;
  assert.ok(test(at(time)),key+' '+mode);
  index.p.overrides['skill:'+key]=false;
  assert.ok(!test(at(time)),key+' off '+mode);
  delete index.p.overrides['skill:'+key];
 }
 run("BattleIndex.select(battle.p,'skill','default')");
}
function synthetic(){
 const unit=x=>[x,15000,100,100,100,100,1,15,[]];
 const data={id:'123',mapBuild:'dota_v7053',duration:8,heroNames:[hero,'viper'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[unit(10000),unit(10100)]]]};
 const cast=t=>[t,0,0,-1,5,101,301,0,1,1,4,5,0,10000,15000,0,0,0,0,t];
 const base={version:1,names:[earth,edict,storm,nihil],casts:[cast(1000),cast(2000)],
  paths:[[-1,10000,15000,-3101,11000,15000],[-1,10100,15000]],life:[[0,1,2500,0,3100,1],[0,1]],
  moves:[],flights:[],globals:[[2500,0,0,10020,15000,75]],channels:[],regions:[],hits:[],links:[]};
 assert.equal(load({...data,battle:base}).at(1.1).splitEarth.length,0);
 const zone=(cast,x,start,end,radius,secondary=0)=>[start,end,cast,123+cast,x,15500,radius,350,15,207|secondary,end,
   [],[end,x,15500,radius],0,start,123+cast,0,0,start];
 const battle={...base,regions:[zone(0,10800,1000,1350,200),zone(0,10800,1350,6350,245,256),zone(1,10900,2000,2350,220)],
  phases:[[500,700,0,0,101,0,0,0,0,0,5,700,0],[2000,6000,0,1,101,0,0,0,0,0,5,4000,500],
   [2000,2500,0,3,101,0,0,0,0,0,5,4000,600],[2100,2101,0,2,102,1,10000,15000,10100,15000,5,101,1]]};
 const {at}=load({...data,battle});
 assert.equal(at(.6).earthWindup.elapsed,100);
 assert.equal(at(.7).earthWindup,undefined);
 assert.deepEqual(ground(at(.71)),[]);
 assert.deepEqual(ground(at(1.1,'rad')),[[200,false]]);
 assert.deepEqual(ground(at(1.1,'dire')),[]);
 assert.deepEqual(ground(at(2.1,'dire')),[[245,false]]);
 assert.deepEqual(ground(at(2.1)),[[245,false],[220,false]]);
 assert.equal(at(2.1).stormBolts.length,1);
 assert.equal(at(2.1,'dire').stormBolts.length,0);
 assert.equal(at(2.32).stormBolts.length,0);
 assert.equal(at(2.1).leshAuras.length,2);
 assert.equal(at(2.1,'dire').leshAuras.length,0);
 assert.equal(at(2.5).leshAuras.length,1);
 for(const t of [2.5,3.3,5.9,2.6]){
  const a=aura(at(t),edict);
  assert.ok(a.frozen);
  assert.deepEqual(Array.from(a.point),[10020,15000]);
  assert.equal(a.remaining,6000-t*1000);
 }
 assert.equal(at(6).leshAuras.length,0);
 assert.ok(!aura(at(2.4),edict).frozen);
 assert.deepEqual(ground(at(6.35)),[[245,true]]);
 assert.deepEqual(ground(at(6.625)),[]);
 console.log('PASS Leshrac cancellation, overlapping casts, visibility, buyback, seek and legacy rows');
}
module.exports={synthetic};
// Cross-check the phase counts against casts, original particles and logs.
const expected={
 9169526277:{casts:[9,20,47,149,0],on:79,off:70,cancels:2,repeats:4,bolts:197,automatic:40},
 9167599490:{casts:[28,32,70,169,2],on:90,off:79,cancels:4,repeats:0,bolts:187,automatic:0},
 9170099985:{casts:[19,26,82,77,3],on:43,off:34,cancels:3,repeats:0,bolts:249,automatic:0}
};
function real(d,id){
 const check=expected[id];
 const m=load(d),{at,slot}=m,b=d.battle,j=slot(hero);
 const phases=k=>b.phases.filter(r=>r[2]===j&&b.names[r[3]]===k);
 const casts=k=>b.casts.filter(r=>r[2]===j&&b.names[r[1]]===k);
 const count=k=>d.events.filter(e=>e[2]==='ability'&&e[3]===hero&&e[5]===k).length;
 const zones=b.regions.filter(r=>b.casts[r[2]][2]===j&&b.names[b.casts[r[2]][1]]===earth);
 const bolts=phases(storm),bursts=zones.filter(z=>z[9]&256);
 const totals=[earth,edict,storm,nova,nihil].map(count);
 for(const key of [earth,edict,storm,nova,nihil])assert.equal(casts(key).length,count(key),key);
 assert.equal(phases(earth).filter(p=>p[12]).length,count(earth));
 assert.deepEqual(totals,check.casts);
 assert.equal(casts(nova).filter(c=>c[10]&8).length,check.on);
 assert.equal(casts(nova).filter(c=>c[10]&16).length,check.off);
 assert.equal(phases(earth).filter(p=>!p[12]).length,check.cancels);
 assert.equal(zones.length-bursts.length,count(earth));
 assert.equal(new Set(zones.map(z=>z[2])).size,count(earth));
 assert.equal(bursts.length,check.repeats);
 for(const z of zones){
  assert.ok(z[6]>0&&z[20]>0&&z[10]===z[1]&&z[12][0]===z[10]&&z[12][3]===Math.round(z[20]));
  const repeat=!!(z[9]&256),start=z[0]/1000;
  assert.ok(at(start).splitEarth.some(a=>a.from===z[0]&&a.warning&&a.radius===z[6]));
  assert.ok(at(z[1]/1000).splitEarth.some(a=>a.from===z[1]&&a.impact&&a.radius===z[12][3]));
  const enemy=at(start,d.teams[j]===2?'dire':'rad');
  assert.equal(enemy.splitEarth.some(a=>a.from===z[0]&&a.warning),repeat);
  assert.ok(!enemy.splitEarth.some(a=>'actor' in a||'target' in a));
 }
 for(const key of [edict,nihil]){
  const mod=key===edict?'modifier_'+key:'modifier_leshrac_decrepify_aura';
  const starts=d.events.filter(e=>e[1]>=0&&e[2]==='modifier_add'&&e[3]===hero&&e[4]===hero&&e[5]===mod);
  assert.equal(phases(key).filter(p=>p[0]>0).length,starts.length);
  for(const p of phases(key)){
   if(p[0]!==0)assert.ok(starts.some(e=>Math.round(e[1]*1000)===p[0]));
   assert.ok(p[12]>0);
   const s=at(p[0]/1000);
   assert.equal(aura(s,key)?.radius,p[12]);
   assert.ok(!s.areas.some(a=>a.key===key));
  }
 }
 assert.equal(bolts.length,check.bolts);
 assert.equal(bolts.filter(p=>p[12]===j+1).length,count(storm));
 assert.equal(bolts.filter(p=>p[12]&16).length,check.automatic);
 assert.equal(new Set(bolts.map(p=>p[0]+':'+p[4])).size,bolts.length);
 for(const p of bolts){
  const s=at(p[0]/1000),segment=s.stormBolts.find(v=>v.from===p[0]&&v.handle===p[4]);
  assert.ok(segment);
  assert.ok(!s.hits.some(h=>h.key===storm&&h.at===p[0]&&h.target===p[5]));
  if(segment.previous!==j){
   const prior=bolts.filter(q=>q[4]===p[11]&&p[0]-q[0]>=180&&p[0]-q[0]<=320);
   assert.ok(prior.some(q=>q[8]===p[6]&&q[9]===p[7]&&(p[12]&16)===(q[12]&16)));
  }
 }
 if(id===9169526277){
  assert.equal(aura(at(0),edict)?.remaining,4167);
  assert.ok(!aura(at(4.167),edict));
  assert.ok(!at(337.7).stormBolts.length); // CP0 misses its previous CP1
  assert.ok(!at(2358.3).stormBolts.length); // manual + talent overlap
  assert.equal(at(2358.367).stormBolts[0]?.automatic,false);
  assert.ok(at(1552.1).earthWindup);assert.ok(!at(1552.433).earthWindup);
  assert.deepEqual(ground(at(1552.5)),[]);
  assert.ok(at(2461.7).earthWindup);
  assert.deepEqual(ground(at(2461.967)),[[369,false]]);
  assert.deepEqual(ground(at(2462.1,'dire')),[]);
  assert.deepEqual(ground(at(2462.334)),[[369,true],[414,false]]);
  assert.deepEqual(ground(at(2467.334)),[[414,true],[459,false]]);
  assert.deepEqual(ground(at(2469,'dire')),[[459,false]]);
  assert.deepEqual(ground(at(2472.334)),[[459,true]]);
  assert.deepEqual(ground(at(2472.61)),[]);
  assert.deepEqual(zones.filter(z=>z[0]>=2461967&&z[0]<=2467334).map(z=>z[20]),[368.7,413.7,458.7]);
  const troll=slot('troll_warlord'),tide=slot('tidehunter'),marci=slot('marci');
  assert.equal(stunned(at(2462.334),troll)?.remaining,'1.8');
  assert.ok(!stunned(at(2463.567),troll));
  assert.ok(!stunned(at(2467.334),tide));
  assert.ok(!stunned(at(2472.334),marci));
  assert.ok(b.links.some(r=>r[1]===marci&&b.names[r[2]]==='modifier_black_king_bar_immune'&&r[0]<=2472334&&r[9]>2472334));
  for(const [t,target] of [[2462.334,troll],[2467.334,tide],[2472.334,marci]])
   assert.ok(at(t).hits.some(a=>a.key===earth&&a.target===target));
  assert.equal(at(148.033).stormBolts[0].previous,slot('shadow_shaman'));
  assert.deepEqual([148.033,148.3,148.533].map(t=>at(t).stormBolts[0].handle),[34873,4474951,12699749]);
  assert.equal(at(2670.533).stormBolts[0].automatic,true);
  switches(m,2462.334,earth,s=>s.splitEarth.length||stunned(s,troll));
 }else if(id===9167599490){
  for(const t of [1492.233,1654.6])assert.deepEqual(ground(at(t)),[[210,false]]);
  assert.deepEqual(ground(at(1833.967)),[[297,false]]);
  assert.deepEqual(ground(at(1834.333)),[[300,true]]);
  for(const [t,flag] of [[386.033,8],[389.1,16],[390.8,8]])assert.equal(at(t).casts.find(a=>a.key===nova)?.toggle,flag);
  assert.equal(at(390.9).casts.find(a=>a.key===nova&&!a.superseded)?.toggle,16);
  assert.ok(active(at(387.1))&&!active(at(389.1))&&!active(at(390.9)));
  assert.ok(active(at(745.6))&&!active(at(750.3)));
  assert.equal(aura(at(745.333),edict).radius,482);
  for(const t of [750.467,750.667]){
   const s=at(t),a=aura(s,edict);
   assert.ok(a.frozen);assert.deepEqual(Array.from(a.point),[16166,16011]);
   assert.equal(a.remaining,753333-Math.round(t*1000));
   assert.ok(d.events.some(e=>e[1]===t&&e[2]==='damage'&&e[4]==='lich'&&e[5]===edict));
   assert.ok(!s.hits.some(h=>h.key===edict||h.key===nova));
  }
  assert.ok(!aura(at(753.333),edict));
  assert.ok(!aura(at(750.29),edict).frozen);
  assert.equal(at(1652.9).stormBolts.length,0);
  const heroes=[j,slot('viper'),slot('lycan'),slot('winter_wyvern')];
  for(const [i,t] of [1653.167,1653.4,1653.667].entries()){
   const arcs=at(t).stormBolts;
   assert.equal(arcs.length,1);
   assert.deepEqual([arcs[0].previous,arcs[0].target,arcs[0].automatic],[heroes[i],heroes[i+1],false]);
  }
  assert.deepEqual([1653.9,1654.167,1654.4].map(t=>at(t).stormBolts[0].handle),[8456605,3146742,10389081]);
  assert.equal(aura(at(2308.2),nihil).radius,651);
  assert.equal(aura(at(2308.2),edict).radius,551);
  assert.deepEqual(disarmed(at(2308.2)),[slot('arc_warden'),slot('viper')]);
  assert.deepEqual(disarmed(at(2308.667)),[slot('viper')]);
  assert.deepEqual(disarmed(at(2308.767)),[slot('arc_warden'),slot('viper')]);
  assert.ok(disarmed(at(2310.267)).includes(slot('lich')));
  assert.ok(!aura(at(2312.2),nihil));
  assert.deepEqual(disarmed(at(2312.267)),[]);
  switches(m,750.467,edict,s=>aura(s,edict));
  switches(m,1653.4,storm,s=>s.stormBolts.length);
  switches(m,387.1,nova,active);
  switches(m,2308.2,nihil,s=>aura(s,nihil)||disarmed(s).length);
 }else{
  const empty=d.frames.find(f=>f[1]===917.633)[2][j];
  assert.equal(empty[2],537);assert.equal(empty[4],0);
  assert.ok(active(at(917.632))&&!active(at(917.633)));
  assert.ok(!at(917.633).casts.some(c=>c.key===nova));
  assert.equal(aura(at(2363.9),nihil).radius,655);
  const lc=slot('legion_commander');
  assert.ok(b.links.some(r=>r[1]===lc&&b.names[r[2]]==='modifier_black_king_bar_immune'&&r[0]<=2363900&&r[9]>2363900));
  assert.deepEqual(disarmed(at(2363.9)),[]);
  assert.deepEqual(disarmed(at(2392.733)),[lc]);
  assert.deepEqual(disarmed(at(2533.467)),[slot('necrolyte')]);
  assert.ok(b.globals.some(r=>r[0]===2534334&&r[1]===0&&r[2]===lc));
  assert.deepEqual(disarmed(at(2534.334)),[slot('necrolyte')]);
  assert.deepEqual(disarmed(at(2534.4)),[slot('necrolyte')]);
  assert.ok(!aura(at(2367.9),nihil));
  assert.deepEqual(disarmed(at(2367.967)),[]);
 }
 console.log('PASS',id,'casts',totals.join('/'),'warnings',zones.length,'lightning',bolts.length,
  'non-roster',bolts.filter(p=>p[5]===-1).length,'automatic',bolts.filter(p=>p[12]&16).length);
}

function runFromCli(){
 synthetic();
  if(process.argv[2])for(const id of [9169526277,9167599490,9170099985])
   real(JSON.parse(fs.readFileSync(path.join(process.argv[2],id+'.json'),'utf8')),id);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
