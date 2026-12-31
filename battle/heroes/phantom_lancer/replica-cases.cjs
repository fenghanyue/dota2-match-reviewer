'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const hero='phantom_lancer',rank=0;
const pl=hero,lance=pl+'_spirit_lance',rush=pl+'_phantom_edge',doppel=pl+'_doppelwalk',juxta=pl+'_juxtapose';
const has=(rows,key)=>rows.some(r=>r.key===key);
const mark=(s,j,key)=>s.badges.get(j)?.find(m=>m.skill===key);
function switches({index,at,run},t,key,check){
 for(const mode of ['default','all','none']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  if(mode==='none')index.p.overrides['skill:'+key]=true;
  assert.ok(check(at(t)),key+' '+t+' '+mode);
  index.p.overrides['skill:'+key]=false;
  assert.ok(!check(at(t)),key+' off '+t);
  delete index.p.overrides['skill:'+key];
 }
 run("BattleIndex.select(battle.p,'skill','default')");
}
function simulated(){
 const hero=x=>[x,15000,100,100,100,100,1,15,[]];
 const data={id:'123',duration:8,heroNames:['phantom_lancer','chaos_knight'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[hero(10000),hero(10100)]]]};
 const base={version:1,names:['phantom_lancer_juxtapose','chaos_knight_armageddon','ember_spirit_sleight_of_fist'],casts:[],paths:[[-1,10000,15000],[-1,10100,15000]],
  life:[[0,1],[0,1]],moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 assert.equal(load({...data,battle:base}).at(1).replicas.length,0);
 const copies=[[500,1000,0,0,0,31,101,0,76,0,[500,10200,15000,15,700,10210,15000,31,900,10250,15000,5]],
  [1200,1800,0,0,0,31,102,0,76,0,[1200,17000,12000,15+32*72]]];
 const battle={...base,replicas:copies,phases:[[400,650,1,1,52,1,10100,15000,10100,15000,15,1000,0]]};
 const {at,index}=load({...data,battle});
 assert.equal(at(.5).replicas[0].hp,0);
 assert.equal(at(.5,'dire').replicas.length,2);
 assert.equal(index.hero(0,500,'dire'),null);
 assert.equal(at(.7).replicas.length,0);
 assert.equal(at(.9,'dire').replicas.length,0);
 assert.equal(at(1).replicas.length,0);
 assert.equal(at(1.2).replicas[0].serial,102);
 assert.equal(at(.5).replicas[0].serial,101);
 const bad={replicas:[copies[0].slice(0,10).concat([[499,1,1,0]])]};
 assert.throws(()=>load({...data,battle:{...base,...bad}}),/phases|replicas|remnants/);
}
const columns={"PL":0,"toggles":4,"boosts":5,"rush":6,"copies":8};
function replicas(d,m,j,totals){
 const {at,index}=m,b=d.battle,rows=b.replicas.filter(r=>r[3]===j);
 const last=new Map();
 for(const r of [...rows].sort((a,b)=>a[0]-b[0])){
  assert.ok((last.get(r[5])??0)<=r[0],d.id+' overlapping lives '+r[5]);
  last.set(r[5],r[1]);
 }
 totals.copies+=rows.length;
 const own=d.teams[j]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
 for(const r of rows.filter((_,i)=>!(i%Math.ceil(rows.length/12)))){
  const t=r[0]/1000,all=at(t),friendly=at(t,own),other=at(t,enemy);
  const same=u=>u.handle===r[5]&&u.serial===r[6];
  assert.equal(all.replicas.some(same),!(r[10][3]&16));
  assert.equal(friendly.replicas.some(same),all.replicas.some(same));
  assert.ok(!at(r[1]/1000).replicas.some(same));
  for(const copy of other.replicas.filter(u=>u.model===r[2])){
   assert.ok(copy.anonymous&&copy.handle==null&&copy.owner==null&&copy.key==null&&copy.serial==null);
   assert.equal(index.hero(copy.model,r[0],enemy),null);
   assert.ok(!other.badges.has(copy.model));
  }
 }
}
function lancer(d,m,j,totals){
 const {index,at}=m,b=d.battle;totals.PL++;
 totals.toggles+=b.casts.filter(c=>c[2]===j&&b.names[c[1]]===rush).length;
 totals.boosts+=d.events.filter(e=>e[2]==='modifier_add'&&e[5]==='modifier_'+rush+'_boost').length;
 totals.rush+=b.phases.filter(p=>p[2]===j&&b.names[p[3]]===rush).length;
 if(String(d.id)==='9166599844'){
  assert.equal(index.hero(j,1979033,'all'),null);assert.ok(index.hero(j,1980067,'all'));
  assert.ok(!at(1979.2).blinks.some(m=>m.arrival));
  const copies=at(1980.1).replicas.filter(u=>u.key===doppel);
  assert.ok(copies.some(u=>u.variant===0)&&copies.some(u=>u.variant===1));
  switches(m,1980.64,rush,s=>has(s.trails,rush));
  switches(m,1981.34,lance,s=>s.flights.some(f=>f.key===lance&&!f.imitation));
  const hit=at(1981.5);assert.ok(has(hit.hits,lance));
  assert.ok(hit.replicas.some(u=>u.handle===1330261));
 }
 if(String(d.id)==='9166639742'){
  assert.ok(has(at(1265).flights,lance));assert.ok(has(at(1265.3).hits,lance));
  assert.ok(at(1265.35).replicas.some(r=>r.key===lance&&r.handle===8652970&&r.from===1265267));
 }
 if(String(d.id)==='9166799960'){
  switches(m,1706.9,juxta,s=>mark(s,j,juxta));
  assert.ok(!mark(at(1710.9),j,juxta));
  assert.equal(index.hero(j,1706900,'dire'),null);
  assert.ok(at(1706.9,'dire').replicas.some(r=>r.anonymous));
 }
}
function check(d,m,j){
 const totals=Object.fromEntries(Object.keys(columns).map(key=>[key,0]));
 replicas(d,m,j,totals);
 lancer(d,m,j,totals);
 return totals;
}
function finish(totals){
 assert.equal(totals.PL,8,'PL');
 assert.equal(totals.toggles,39,'toggles');
 assert.equal(totals.boosts,1384,'boosts');
}
module.exports={rank,hero,columns,simulated,check,finish};
