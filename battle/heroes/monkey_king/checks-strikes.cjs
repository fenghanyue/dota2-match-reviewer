// Compare every in-game Boundless Strike against the actual impact and
// order packets. Usage: node scripts/test-battle-strikes.cjs match.json strike.log
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const [file,log]=process.argv.slice(2);
const d=JSON.parse(fs.readFileSync(file)),b=d.battle,k='monkey_king_boundless_strike';
const orders=new Map(),particles=new Map(),contacts=new Map(),result=[];
for(const line of fs.readFileSync(log,'utf8').trim().split('\n')){
 const [kind,...parts]=line.split(' '),[tick,actor,ref,...values]=parts.map(Number);
 assert.ok(parts.length===(kind==='S'?9:5)&&parts.map(Number).every(Number.isFinite),line);
 if(kind==='O'){
  const source=actor+'/'+ref;
  if(!orders.has(source))orders.set(source,[]);
  orders.get(source).push({tick,values});
 }
 else if(tick>=d.startTick&&tick<=d.endTick){
  const key=tick+'/'+actor;
  if(kind==='H'){
   if(!contacts.has(key))contacts.set(key,[]);
   contacts.get(key).push(values);
   continue;
  }
  assert.equal(kind,'S');
  assert.equal(ref,3,line);
  assert.ok(!particles.has(key),line);
  particles.set(key,values);
 }
}
const {index,at}=load(d);
index.p.overrides['skill:'+k]=true;
const areas=new Map();
for(const r of b.regions)if(b.names[b.casts[r[2]][1]]===k){
 assert.ok(!areas.has(r[2]),'duplicate impact '+r[2]);
 areas.set(r[2],r);
}
const error=(x,y,a,b)=>Math.hypot(x+16384-a,y+16384-b);
for(const [i,c] of b.casts.entries()){
 if(b.names[c[1]]!==k)continue;
 const key=c[8]+'/'+c[5],label=d.id+' '+key,mark=particles.get(key);
 const history=orders.get(c[5]+'/'+c[6])||[],candidates=history.filter(o=>o.tick===c[15]);
 assert.equal(candidates.length,1,label);
 const point=candidates[0].values,z=areas.get(i);
 assert.ok(point&&mark&&z&&c[11]===5,label);
 particles.delete(key);
 const [x,y,u,v,radius,facing]=mark;
 const length=Math.hypot(u-x,v-y),distance=Math.hypot(point[0]-x,point[1]-y);
 const offset=direction=>{
  const delta=Math.atan2(v-y,u-x)-direction;
  return Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))*180/Math.PI;
 };
 const gap=([a,b])=>offset(Math.atan2(b-y,a-x));
 const angle=gap(point);
 // Look for an earlier click along the actual staff, independent of
 // the matching heuristic. An angle match alone does not prove intent.
 const prior=angle>1&&history.findLast(o=>o.tick<c[15]&&o.tick>=c[8]-90&&
  Math.hypot(o.values[0]-x,o.values[1]-y)>0&&gap(o.values)<.01);
 const residual=Math.max(error(x,y,z[4],z[5]),error(u,v,z[16],z[17]));
 assert.ok(residual<.01&&Math.abs(length-1100)<.01&&distance>0,label);
 const tick=z[0],own=d.teams[c[2]]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
 assert.ok(tick>=c[0]&&tick===Math.max(c[0],z[22])&&tick===z[1],label);
 assert.deepEqual([z[9],z[13],z[6],z[20],z[21]],[2048|512|8|4|2,3,radius,radius,radius],label);
 const view=(t,side='all')=>at(t/1000,side).areas.find(a=>a.cast===i);
 for(const side of ['all',own]){
  assert.ok(!view(tick-1,side)&&!view(tick+275,side),label);
  for(const ms of [tick,tick+274]){
   const a=view(ms,side);
   assert.ok(a&&a.impact&&a.axis&&a.radius===radius,label);
   assert.deepEqual([...a.point,...a.axis],[z[4],z[5],z[16],z[17]],label);
  }
 }
 assert.ok(!view(tick,enemy)&&!view(tick+274,enemy),label);
 index.p.layers.areas=false;
 assert.ok(!view(tick),label);
 index.p.layers.areas=true;
 index.p.overrides['skill:'+k]=false;
 assert.ok(!view(tick),label);
 index.p.overrides['skill:'+k]=true;
 assert.ok(view(tick),label+' rewind');
 // Distance from each contact centre to the nearest point of the segment.
 // The centre can lie outside the radius when the unit's hull overlaps.
 const distances=(contacts.get(key)||[]).map(([a,b])=>{
  const progress=Math.max(0,Math.min(1,((a-x)*(u-x)+(b-y)*(v-y))/(length*length)));
  return Math.hypot(a-x-progress*(u-x),b-y-progress*(v-y));
 });
 contacts.delete(key);
 result.push([c[8],d.heroNames[c[2]],c[10]&1,(c[10]&4)>>2,c[15],c[0],tick,
  distance.toFixed(3),angle.toFixed(5),prior?prior.tick:'',prior?gap(prior.values).toFixed(5):'',
  length.toFixed(4),radius,z[6],residual.toFixed(5),offset(facing).toFixed(5),
  distances.length,distances.filter(n=>n>radius).length,Math.max(0,...distances.map(n=>n-radius)).toFixed(3)]);
}
assert.equal(particles.size,0,'unpaired raw strikes '+[...particles.keys()].join(' '));
assert.equal(contacts.size,0,'unpaired contact particles '+[...contacts.keys()].join(' '));
assert.ok(result.length>0&&result.length===areas.size,d.id);
console.log('PASS',d.id,JSON.stringify(result));
