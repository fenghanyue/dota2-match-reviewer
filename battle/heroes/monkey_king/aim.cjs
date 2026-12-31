'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const fs=require('node:fs'),path=require('node:path');
const key='monkey_king_boundless_strike',rank=7;
// Match, tick, skill, candidate order (5 point, 6 unit), confirmed hero,
// linear shots, damage recipients in the next 750 ms, prior tick and staff half-width.
const cases=[
 ['9168341861',9362,key,5,null,0,['slark','spirit_breaker'],null,150],
 ['9169499989',50814,key,5,null,0,[],50712,150],
 ['9169239061',149242,key,5,null,0,[],null,150],
 ['9167699957',37956,key,5,null,0,[],null,178],
 ['9169499989',123310,key,5,null,0,[],null,309]
];
function extract(folder,[id,tick,key]){
 const d=JSON.parse(fs.readFileSync(path.join(folder,id+'.json'))),b=d.battle;
 const rows=b.casts.filter(c=>c[8]===tick&&b.names[c[1]]===key);
 assert.equal(rows.length,1,id+' '+tick);
 const c=rows[0],index=b.casts.indexOf(c);
 const flights=b.flights.filter(f=>f[6]===index).map(f=>{
  assert.equal(b.names[f[2]],key);
  return f.map((x,i)=>i===2||i===6?0:x);
 });
 const hits=b.hits.filter(h=>h[1]===c[1]&&h[2]===c[2]&&h[0]>=c[0]&&h[0]<c[0]+750)
  .map(h=>h.map((x,i)=>i===1||i===13&&x===index?0:x));
 const regions=b.regions.filter(z=>z[2]===index).map(z=>z.map((x,i)=>i===2?0:x));
 const {heroNames,teams,mapBuild,duration}=d;
 return {id,heroNames,teams,mapBuild,duration,frames:[],events:[],scores:[0,0],skillUpgrades:[],
  battle:{version:1,names:[key],casts:[c.map((x,i)=>i===1?0:x)],flights,hits,
   regions,channels:[],moves:[],links:[],globals:[],shields:[],life:teams.map(()=>[]),paths:teams.map(()=>[])}};
}
function test([id,tick,key,order,target,count,victims=[],earlier,width],d){
 const b=d.battle,c=b.casts[0],label=id+' '+tick;
 assert.deepEqual([d.id,c[8],b.names[c[1]],c[11],d.heroNames[c[3]]??null,b.flights.length],
  [id,tick,key,order,target,count],label);
 assert.equal(c[16],target?order===6?3:1:0,label);
 const {index,at}=load(d),layer='skill:'+key;
 index.p.overrides[layer]=true;
 const read=(t,side='all')=>at(t/1000,side);
 const show=t=>read(t).casts.find(x=>x.key===key);
 assert.equal(show(c[0]-1),undefined,label);
 assert.deepEqual(show(c[0]).aim,target?c.slice(17,19):null,label);
 {
  assert.equal(b.regions.length,1,label);
  const z=b.regions[0],t=z[0],own=d.teams[c[2]]===2?'rad':'dire',opposite=own==='rad'?'dire':'rad';
  const staff=(ms,side)=>read(ms,side).areas.find(a=>a.key===key);
  assert.deepEqual([z[1],z[6],z[20],z[21]],[t,width,width,width],label);
  assert.ok(Math.abs(Math.hypot(z[16]-z[4],z[17]-z[5])-1100)<.01,label);
  assert.ok(t>=c[0]&&!staff(t-1)&&!staff(t+275)&&!staff(t,opposite),label);
  for(const side of ['all',own])for(const ms of [t,t+274]){
   const a=staff(ms,side);
   assert.ok(a.impact&&a.axis&&a.shape===3,label);
   assert.deepEqual([...a.point,...a.axis,a.radius],[z[4],z[5],z[16],z[17],width],label);
  }
  if(width>150)assert.ok(d.heroNames[c[2]]==='rubick'&&(c[10]&1),label);
  index.p.layers.areas=false;
  assert.ok(!staff(t)&&show(t),label);
  index.p.layers.areas=true;
  // A legacy cast still shows its icon and hits, without a guessed staff.
  const old=structuredClone(d);
  old.battle.regions=[];
  const previous=load(old);
  previous.index.p.overrides[layer]=true;
  const scene=previous.at(t/1000);
  assert.equal(scene.areas.length,0,label);
  assert.deepEqual(scene.hits,read(t).hits,label);
  assert.deepEqual(scene.casts,read(t).casts,label);
 }
 const evidence=Array.from(b.hits,h=>d.heroNames[h[3]]).sort();
 assert.deepEqual(evidence,victims,label);
 for(const hit of b.hits){
  const visible=t=>read(t).hits.some(h=>h.key===key&&h.target===hit[3]);
  assert.ok(!visible(hit[0]-1)&&visible(hit[0])&&!visible(hit[0]+360),label);
 }
 const sample=c[0]+100,original=read(sample);
 index.p.overrides[layer]=false;
 const quiet=read(sample);
 assert.equal(quiet.casts.length+quiet.flights.length+quiet.hits.length+quiet.areas.length,0,label);
 index.p.overrides[layer]=true;
 read(c[0]+1500);
 assert.deepEqual(read(sample),original,label+' rewind');
 if(earlier){
  assert.equal(c[15],earlier,label);
  assert.ok(tick-earlier>90&&tick-earlier<=120,label);
  // Old exports have the same launches but lack the delayed order.
  const old=structuredClone(d),prior=old.battle.casts[0];
  prior[11]=0;prior[15]=-1;prior[16]=target?1:0;
  const legacy=load(old);
  legacy.index.p.overrides[layer]=true;
  assert.deepEqual(legacy.at(sample/1000),original,label+' previous export');
 }
}
module.exports={key,rank,cases,test,extract};
