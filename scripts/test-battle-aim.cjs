// Orders, confirmed targets, launches and hits can disagree. Exercise each
// independently in the real playback index. Pass --extract DIR to reslice.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./test-battle.cjs');
const file=path.join(__dirname,'fixtures/battle/aim.json');
const spike='lion_impale',strike='monkey_king_boundless_strike';
// Match, tick, skill, candidate order (5 point, 6 unit), confirmed hero,
// linear shots, damage recipients in the next 750 ms, prior tick and staff half-width.
const cases=[
 ['9166249949',9474,spike,6,'huskar',1],
 ['9166249949',12324,spike,5,null,1],
 ['9166249949',91100,spike,6,'razor',3,['razor']],
 ['9166249949',95686,spike,5,null,3],
 ['9169339972',64208,spike,5,'windrunner',1],
 ['9166799984',30032,spike,6,'templar_assassin',1,[],29924],
 ['9166799984',33090,spike,6,'drow_ranger',1,[],32984],
 ['9168341861',9362,strike,5,null,0,['slark','spirit_breaker'],null,150],
 ['9169499989',50814,strike,5,null,0,[],50712,150],
 ['9169239061',149242,strike,5,null,0,[],null,150],
 ['9167699957',37956,strike,5,null,0,[],null,178],
 ['9169499989',123310,strike,5,null,0,[],null,309]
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
 if(key===strike){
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
 for(const f of b.flights){
  const t=f[0]+Math.floor((f[1]-f[0])/2);
  const flight=(ms,side)=>read(ms,side).flights.find(x=>x.handle===f[9]);
  assert.equal(f[5],2,label);
  assert.equal(flight(f[0]-1),undefined,label);
  assert.equal(flight(f[1]),undefined,label);
  for(const side of ['rad','dire'])assert.equal(flight(t,side),undefined,label);
  // A late ground order or a moving target must never steer a launched spike.
  const {head}=flight(t),dt=(t-f[0])/1000;
  const error=Math.hypot(head[0]-f[10]-f[12]*dt,head[1]-f[11]-f[13]*dt);
  assert.ok(error<.01,label+' path '+error);
  assert.equal(new Set(read(t).flights.map(x=>x.handle)).size,count,label);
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
// Check each longer match against every raw input from that same unit.
// AimAudit --orders includes commands the spell matching code never keeps.
function checkOrders(d,raw){
 const b=d.battle,late=b.casts.filter(c=>c[15]>=0&&c[8]-c[15]>90);
 const bySource=new Map(late.map(c=>[c[5],[]])),inputs=new Set(),units=new Set();
 for(const line of raw.trim().split('\n')){
  const row=line.split(' ').map(Number);
  assert.ok(row.length===9&&row.every(Number.isSafeInteger),d.id+' malformed order');
  bySource.get(row[1])?.push(row);
  if(row[3]===5||row[3]===6)inputs.add(row.slice(0,4).join('/'));
  if(row[3]===6)units.add(row.slice(0,5).join('/'));
 }
 const delayed=late.map(c=>{
  const key=b.names[c[1]],label=d.id+' '+key+' '+c[8];
  const orders=bySource.get(c[5]),i=orders.findLastIndex(row=>row[0]<=c[8]);
  assert.ok(i>=0&&c[8]-c[15]<=120&&c[2]>=0&&!key.startsWith('item_'),label);
  const [tick,actor,ability,type,target,count,queue,point,seq]=orders[i];
  assert.deepEqual([tick,actor,ability,type,count,queue],[c[15],c[5],c[6],c[11],1,0],label);
  assert.ok(type===5&&point===1||type===6&&target>0&&target===c[7]&&c[16]===3,label);
  return [key,tick,c[8],c[0],c[8]-tick,actor,ability,seq,type,type===6?target:''];
 });
 // Upgrades can change the available orders. Count what happened at
 // cast time, including all other modes and casts without a candidate.
 const usage=new Map();
 for(const c of b.casts){
  const key=b.names[c[1]],bits=c[10]&6,group=key+'/'+bits;
  if(!usage.has(group))usage.set(group,{key,bits,total:0,point:0,unit:0,other:0,missing:0,raw:0,bound:0,self:0});
  const r=usage.get(group);
  r.total++;
  if(c[11]!==5&&c[11]!==6){
   if(c[11]===0)r.missing++;else r.other++;
   continue;
  }
  if(inputs.has([c[15],c[5],c[6],c[11]].join('/')))r.raw++;
  if(c[11]===5){
   r.point++;r.firstPoint??=c[8];
  }else{
   r.unit++;r.firstUnit??=c[8];
   if(c[16]===3&&units.has([c[15],c[5],c[6],c[11],c[7]].join('/'))){
    r.bound++;
    if(c[7]===c[5])r.self++;
   }
  }
 }
 return {delayed,usage:[...usage.values()]};
}
const [flag,folder,ordersFile]=process.argv.slice(2);
if(flag==='--orders'){
 const d=JSON.parse(fs.readFileSync(folder));
 console.log('PASS',d.id,JSON.stringify(checkOrders(d,fs.readFileSync(ordersFile,'utf8'))));
 return;
}
const slices=flag==='--extract'?cases.map(c=>extract(folder,c)):JSON.parse(fs.readFileSync(file));
assert.equal(slices.length,cases.length);
slices.forEach((d,i)=>test(cases[i],d));
if(flag==='--extract')fs.writeFileSync(file,'[\n'+slices.map(d=>JSON.stringify(d)).join(',\n')+'\n]\n');
console.log('PASS',slices.length,'Earth Spike and Boundless Strike casts, order changes, delayed inputs, legacy playback, flight timing and hits');
