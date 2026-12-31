'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const bear='lone_druid_spirit_bear',back=bear+'_return',entangle='lone_druid_entangle',
 roar='lone_druid_savage_roar',roarBear=roar+'_bear',form='lone_druid_true_form';
const state=(s,key)=>[...s.druidStates.values()].filter(m=>m.key===key);
const areas=(s,key)=>Array.from(s.areas).filter(z=>z.key===key);
function synthetic(){
 const names=['item_diffusal_blade','npc_dota_lone_druid_bear1'];
 const d={id:1,duration:10,mapBuild:'dota_v7055',heroNames:['lone_druid','lion'],teams:[2,3],
  frames:[[0,0,[[12100,14500,500,500,50,100,1,13,[],[]],[12700,14500,500,500,50,100,1,15,[],[]]]]],
  events:[[30,1,'modifier_add','lone_druid','lone_druid','modifier_'+form,0,25,null,form,13,null],
   [60,2,'modifier_remove','lone_druid','lone_druid','modifier_'+form,0,25,null,form,13,null],
   [90,3,'modifier_add','lone_druid','lone_druid','modifier_'+form,0,25,null,form,13,null],
   [120,4,'death','lion','lone_druid',null,null,null,null,null,15,null]],
  battle:{version:1,names,paths:[[],[]],life:[[0,1,4000,0,5500,1],[0,1]],links:[],regions:[],flights:[],
   hits:[],channels:[],moves:[],globals:[],
   casts:[[1000,0,-1,1,15,55,80,100,30,1,0,6,0,12000,13000,30,3,12700,14500,1000,-1,-1,-1,1,0]],
   spiritBears:[[0,1800,0,55,[0,12000,13000,13,1000,12000,13000,15,1300,12500,13000,13],[0,100,1200,70]],
    [2000,7000,0,55,[2000,13200,13000,15],[2000,100]]]}};
 const {at}=load(d);
 assert.equal(at(.5,'dire').spiritBear,null);
 assert.deepEqual([...at(1,'dire').casts[0].point],[12000,13000],'bear visible while owner is hidden');
 assert.equal(at(1.4,'dire').casts.length,0);
 assert.equal(at(1.4).spiritBear.hp,70);
 assert.equal(at(1.8).spiritBear,null);
 assert.equal(at(2).spiritBear.hp,100);
 assert.equal(at(2).casts.length,0,'old item cue must not follow a reused handle');
 assert.equal(state(at(1.5),form)[0].remaining,24500);
 assert.equal(state(at(2),form).length,0);
 assert.equal(state(at(3.5),form)[0].remaining,24500);
 assert.equal(state(at(5.6),form).length,0,'death ends form before respawn');
 const r=d.battle.spiritBears[0];
 for(const [col,i,bad] of [[4,3,16],[4,0,5],[5,1,101],[5,2,1800]]){
  const old=r[col][i];r[col][i]=bad;
  assert.throws(()=>load(d),/spiritBears/);r[col][i]=old;
 }
 delete d.battle.spiritBears;
 assert.equal(load(d).at(.5).spiritBear,null);
 console.log('PASS Lone Druid synthetic visibility, reuse, early removal, death, validation, legacy');
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
 for(const id of process.argv[2]?['9165559999','9168599941']:[]){
  const d=JSON.parse(fs.readFileSync(path.join(process.argv[2],id+'.json'))),b=d.battle;
  const {at,run,index,slot}=load(d),p=index.p,owner=slot('lone_druid'),own=d.teams[owner]===2?'rad':'dire';
  const skill=r=>b.names[b.casts[r[2]][1]],jumps=b.moves.filter(r=>skill(r)===back);
  const intervals=b.spiritBears,casts=b.casts.filter(c=>[roar,roarBear].includes(b.names[c[1]]));
  assert.equal(intervals[0][0],0);assert.ok(intervals[0][4].length);
  for(const [from,end,j,handle,,hp] of intervals){
   assert.equal(j,owner);
   for(const time of [from,end-1]){
    const u=at(time/1000).spiritBear;
    assert.equal(u.handle,handle);assert.equal(u.from,from);
    assert.equal(at(time/1000,own).spiritBear.hp,u.hp);
   }
   assert.equal(at(from/1000).spiritBear.hp,hp[1]);
   assert.notEqual(at(end/1000).spiritBear?.from,from);
  }
  for(const r of b.channels.filter(r=>skill(r)===back)){
   assert.equal(at((r[0]+r[1])/2000).channels.find(c=>c.key===back).normal,3000);
   assert.ok(!at(r[1]/1000).channels.some(c=>c.key===back));
  }
  for(const r of jumps){
   const u=at(r[0]/1000),jump=u.moves.find(m=>m.key===back);
   assert.deepEqual([...jump.origin,...jump.dest],r.slice(4,8));
   assert.deepEqual([...jump.dest],[...u.spiritBear.point].map(Math.round));
   assert.ok(!at(r[0]/1000,own==='rad'?'dire':'rad').moves.some(m=>m.key===back));
  }
  const roars=b.regions.filter(z=>[roar,roarBear].includes(skill(z)));
  assert.equal(new Set(roars.map(r=>r[2])).size,casts.length);
  for(const z of roars){
   const m=areas(at(z[0]/1000),skill(z)).find(m=>m.owner===z[3]);
   assert.deepEqual([...m.point],z.slice(4,6));assert.equal(m.radius,z[6]);
  }
  if(id==='9165559999'){
   const first=at(43).spiritBear;
   assert.deepEqual([...first.point,first.hp],[16490,16421,88]);
   assert.equal(at(140.867).spiritBear,null);
   assert.deepEqual([...at(164.533).spiritBear.point].map(Math.round),[17736,17212]);
   assert.equal(areas(at(89.7),entangle)[0].radius,350);
   assert.equal(state(at(89.7),entangle).length,0,'counter alone');
   // The status names the hero as its owner in both cases. Match the
   // actual attack separately to cover the two ways of completing stacks.
   for(const [t,unit,target,ms] of [[127.8,'npc_dota_lone_druid_bear1','ember_spirit',1200],[597.667,'lone_druid','lich',2000]]){
    assert.ok(d.events.some(r=>r[1]===t&&r[2]==='damage'&&r[3]===unit&&r[4]===target&&r[5]===null));
    const root=state(at(t),entangle).find(m=>m.target===slot(target));
    assert.equal(root.remaining,ms);
   }
   assert.equal(state(at(497.667),form).length,0);
   assert.equal(state(at(499.6),form)[0].remaining,25000);
   assert.equal(state(at(524.6),form).length,0);
   const item=at(790.45).casts.find(c=>c.key==='item_diffusal_blade');
   assert.equal(item.bearer,'熊灵');assert.deepEqual([...item.point],[...at(790.45).spiritBear.point]);
   assert.deepEqual(areas(at(815.12),roarBear).map(z=>z.radius),[350,350]);
   assert.ok(!at(815.12,'rad').areas.some(z=>z.key===roarBear));
   assert.equal(at(827.967).channels.find(c=>c.key===back).elapsed,0);
   assert.equal(at(829.667).spiritBear,null);assert.ok(!at(829.667).moves.some(m=>m.key===back));
   assert.equal(areas(at(1393.8),roar).length,1);
   assert.deepEqual(areas(at(2472.4),roar).map(z=>z.radius),[475,475]);
   assert.equal(jumps.length,1);
   p.layers.items=false;assert.ok(!at(790.45).casts.some(c=>c.item));p.layers.items=true;
   p.overrides['skill:'+roarBear]=false;assert.equal(areas(at(815.12),roarBear).length,0);
  }else{
   assert.equal(jumps.length,3);
   assert.deepEqual([...at(12.6).moves.find(m=>m.key===back).origin],[17125,13582]);
   assert.equal(areas(at(1355.6),entangle)[0].radius,450);
   assert.equal(state(at(1355.6),entangle)[0].target,slot('lion'));
   const s=at(2548.88),fear=state(s,roar);
   assert.equal(fear.length,1);assert.equal(fear[0].target,slot('troll_warlord'));
   assert.equal(fear[0].remaining,1387);
   assert.equal(state(at(2550.267),roar).length,0);
   assert.deepEqual(areas(s,roar).map(z=>[...z.point].map(Math.round)),[[19036,18633],[18968,18547]]);
   assert.equal(state(at(2831.867),form)[0].remaining,30000);
   p.layers.states=false;assert.equal(at(2548.88).druidStates.size,0);p.layers.states=true;
   p.layers.flights=false;assert.ok(!at(12.6).moves.some(m=>m.key===back));p.layers.flights=true;
   p.overrides['skill:'+roar]=false;assert.equal(areas(at(2548.88),roar).length,0);
   assert.equal(state(at(2548.88),roar).length,0);
  }
  const t=id==='9165559999'?43:12.7;
  p.overrides['skill:'+bear]=false;assert.ok(!at(t).spiritBear);
  for(const g of ['skill','item','state'])run('BattleIndex').select(p,g,'all');
  const before=at(t).spiritBear;at(t+30);assert.deepEqual(at(t).spiritBear,before);
  p.layers.areas=false;assert.ok(!at(t).spiritBear);
  console.log('PASS',id,'lifetimes',intervals.length,'roar casts / circles',casts.length,roars.length,'returns',jumps.length);
 }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
