'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const snap='modifier_invoker_cold_snap',freeze=snap+'_freeze',ghost='modifier_invoker_ghost_walk_self';
const snapSkill='invoker_cold_snap',ghostSkill='invoker_ghost_walk';
const marks=(m,j,t,side='all')=>m.at(t,side).badges.get(j)||[];
const keys=(m,j,t,side)=>Array.from(marks(m,j,t,side),r=>r.key).filter(k=>[snap,freeze,ghost].includes(k)).sort();
function fixture(){
 const heroNames=['invoker','faceless_void'],teams=[2,3],names=[snap,freeze,ghost,snapSkill,ghostSkill];
 const row=(x)=>[x,13000,100,100,100,100,1,15,[],[]];
 const events=[],links=[];
 function effect(kind,target,from,end,nominal,serial){
  const skill=kind===ghost?ghostSkill:snapSkill;
  const ev=(t,op)=>[Math.round(t*.03),t/1000,'modifier_'+op,heroNames[0],heroNames[target],
   kind,null,nominal,kind===ghost,skill,15,null,0];
  events.push(ev(from,'add'),ev(end,'remove'));
  links.push([from,target,names.indexOf(kind),0,0,serial,501+target,501,names.indexOf(skill),end,1000*nominal,603,15]);
 }
 effect(snap,1,1000,5200,5,1);
 effect(freeze,1,1000,1400,.4,2);
 effect(freeze,1,4600,5000,.4,3);
 effect(ghost,0,6000,8500,10,4);
 events.sort((a,b)=>a[1]-b[1]);
 return {id:'123',duration:14,mapBuild:'dota_v7053',heroNames,teams,
  events,frames:[[100,0,[row(12000),row(14000)]]],battle:{version:1,names,links,paths:[[],[]],life:[[0,1],[0,1]],
  moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],casts:[]}};
}
function synthetic(){
 const d=fixture(),m=load(d);
 const live=(t,side)=>keys(m,1,t,side),g=(t,side)=>keys(m,0,t,side);
 const both=[snap,freeze];
 assert.deepEqual(live(.999),[]);
 assert.deepEqual(live(1),both);
 assert.deepEqual(live(1,'rad'),both);
 assert.deepEqual(live(1,'dire'),both);
 assert.equal(marks(m,1,1)[0].rank,1,'short freeze remains a stun');
 assert.equal(marks(m,1,1)[0].detail,'cold-freeze');
 assert.equal(marks(m,1,1).find(o=>o.key===snap).remaining,'5.0');
 assert.equal(marks(m,1,1.4).find(o=>o.key===snap).remaining,'4.6');
 assert.deepEqual(live(1.4),[snap]);
 assert.deepEqual(live(4.6),both);
 assert.deepEqual(live(5),[snap]);
 assert.deepEqual(live(5.2),[]);
 assert.deepEqual(live(1),both,'seek backwards reconstructs both statuses');
 const desc=m.run('seekTime=1;statusIcons(1)');
 assert.match(desc,/持续减益/);assert.match(desc,/短暂眩晕/);
 assert.deepEqual(g(6),[ghost]);assert.deepEqual(g(6,'rad'),[ghost]);
 assert.deepEqual(g(6,'dire'),[],'revealed enemy still gets no private stealth status');
 assert.deepEqual(g(8.5),[]);assert.deepEqual(g(6),[ghost]);
 const p=m.index.p;
 p.overrides['state:'+snap]=false;
 assert.deepEqual(live(1),[freeze]);
 delete p.overrides['state:'+snap];
 p.overrides['state:'+freeze]=false;
 assert.deepEqual(live(1),[snap]);
 p.layers.states=false;
 assert.deepEqual(g(6),[]);
 const died=fixture();
 died.events.push([209,7,'death','faceless_void','invoker']);
 died.events.sort((a,b)=>a[1]-b[1]);
 died.battle.life[0].push(7000,0,8000,1);
 assert.deepEqual(keys(load(died),0,8),[],'no stale stealth on respawn');
 const fromEntities=fixture();
 fromEntities.events=fromEntities.events.filter(e=>e[5]!==freeze);
 const entityReplay=load(fromEntities);
 assert.deepEqual(keys(entityReplay,1,1),both,'a bounded modifier serial can prove a freeze missing from the event log');
 assert.deepEqual(keys(entityReplay,1,1.4),[snap]);
 assert.deepEqual(keys(entityReplay,1,4.6,'rad'),both);
 for(const l of fromEntities.battle.links)if(l[2]===1)l[12]=0;
 assert.deepEqual(keys(load(fromEntities),1,4.6,'rad'),[snap],'link does not grant opposing visibility');
 const without=fixture();
 without.battle.links=[];
 assert.deepEqual(keys(load(without),1,1),both,'older v1 exports use separate modifier logs');
 delete without.battle;
 assert.doesNotMatch(load(without).run('view="dire";seekTime=6;statusIcons(0)'),/幽灵漫步/);
 console.log('PASS Invoker states · clocks, distinct badges, filters, fog, death, rewind, old exports');
}
function real(d){
 const m=load(d),target=m.slot('faceless_void'),invoker=m.slot('invoker');
 assert.ok(target>=0&&invoker>=0);
 const relevant=(kind,t)=>m.run('statuses.flat()').filter(s=>s.kind===kind&&Math.abs(s.from-t)<.1);
 const exact=(kind,start,end)=>assert.ok(relevant(kind,start).some(s=>s.from===start&&s.end===end),
  JSON.stringify(relevant(kind,start)));
 exact(snap,561.600,565.800);exact(freeze,561.600,562.000);
 exact(freeze,564.867,565.267);exact(ghost,1043.400,1046.700);
 // Check across complete state, after first proc, second proc and removal.
 const has=(kind,t)=>keys(m,target,t).includes(kind);
 for(const [t,a,b] of [[561.6,true,true],[562,true,false],[565,true,true],[565.3,true,false],[565.8,false,false],[561.6,true,true]]){
  assert.equal(has(snap,t),a,String(t));assert.equal(has(freeze,t),b,String(t));
 }
 const side=d.teams[invoker]===2?'rad':'dire',enemy=side==='rad'?'dire':'rad';
 assert.ok(keys(m,invoker,1044,side).includes(ghost));
 assert.ok(!keys(m,invoker,1044,enemy).includes(ghost));
 assert.ok(!keys(m,invoker,1046.75).includes(ghost));
 console.log('PASS 9165034472 · Cold Snap 09:21.600–09:25.800 with two separate procs; Ghost Walk 17:23.400–17:26.700 (death)');
}
synthetic();
if(process.argv[2])real(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
