// Check the production map query against the optional independent DEM scan.
// node scripts/test-battle-units.cjs replay.json [snapshots.check|-] [treads.log]
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),readline=require('node:readline');
const {load}=require('./battle-tests/player.cjs');
const {specialists}=require('./battle-tests/specialists.cjs');
const {beforeProjection,importedPackets,importedTarget}=require('./battle-tests/flight-layer.cjs');
const registry=specialists('tracks'),checks={},sources=new Map(),checksByMatch=new Map();
for(const [id,rule] of registry.byId){
 if(rule.key){
  assert.equal(registry.byKey.get(rule.key),id);
  sources.set(rule.key,rule);
 }
 for(const [method,fn] of Object.entries(rule.checks||{})){
  assert.ok(!Object.hasOwn(checks,method));
  checks[method]=fn;
 }
 for(const [match,test] of Object.entries(rule.samples||{})){
  if(!checksByMatch.has(match))checksByMatch.set(match,[]);
  checksByMatch.get(match).push(test);
 }
}
const reports=[...registry.byId.values()].filter(rule=>rule.report);
const counted=[...sources.values()].filter(rule=>rule.counters).sort((a,b)=>a.rank-b.rank);
for(const rule of counted){
 assert.ok(Number.isInteger(rule.rank));
 assert.equal(typeof rule.sent,'function');
 assert.equal(typeof rule.selected,'function');
}
function checkTracks(d,model){
 const {index}=model,{tracks,names}=d.creeps;
 assert.ok(index.hasCreeps&&tracks.length>0&&names.length>0);
 const counts=Array(8).fill(0),spans=new Map();
 let samples=0,jumps=0;
 for(const r of tracks){
  const [handle,id,kind,team,end,from]=r;
  counts[kind]++;
  assert.ok(names[id].startsWith('npc_dota_'));
  const list=spans.get(handle)||[];
  list.push(r);spans.set(handle,list);
  let t=from;
  for(let i=5;i<r.length;i+=4){
   samples++;
   if(i>5){t+=Math.abs(r[i]);if(r[i]<0)jumps++}
   assert.ok(t<end&&r[i+3]>=1&&r[i+3]<=100);
  }
  assert.ok(kind<4?[2,3].includes(team):team===4);
 }
 // Query each lifetime independently. A handle can have another lifetime
 // after being controlled or re-entering the game.
 const lookup=(t,h)=>index.unitsAt(t).find(u=>u.handle===h);
 const reversed=tracks.slice().reverse();
 for(const r of reversed){
  const [h,id,kind,team,end,from,x,y,hp]=r;
  const u=lookup(from,h);
  assert.ok(u,d.id+' missing spawn at '+from);
  assert.deepEqual([u.key,u.team,u.kind,u.x,u.y,u.hp],[names[id],team,kind,x,y,hp]);
  assert.ok(lookup(end-1,h));
  const life=spans.get(h);
  if(!life.some(a=>a[4]===from))assert.equal(lookup(from-1,h),undefined);
  if(!life.some(a=>a[5]===end))assert.equal(lookup(end,h),undefined);
 }
 for(const verify of checksByMatch.get(d.id)||[])verify({d,lookup,index,model});
 return {counts,samples,jumps,bytes:Buffer.byteLength(JSON.stringify(d.creeps))};
}
function checkTargets(d,model,onReplacement){
 const {index,run,at}=model;
 const api=run('BattleIndex'),saved=JSON.stringify(index.p);
 for(const g of ['item','skill'])api.select(index.p,g,'all');
 index.p.layers.attacks=true;
 const life=new Map();
 for(const r of d.creeps.tracks){
  if(!life.has(r[0]))life.set(r[0],[]);
  life.get(r[0]).push(r);
 }
 let packets;
 let spells=0,attacks=0,ended=0,other=0;
 const counters={};
 for(const rule of counted)Object.assign(counters,rule.counters);
 const b=d.battle;
 for(const f of b.flights){
  if(f[5]===2||f[0]>=f[1])continue;
  const t=Math.floor((f[0]+f[1])/2),handle=f[8];
  const rule=sources.get(b.names[f[2]]);
  if(rule?.counters)rule.sent(f,counters);
  const r=life.get(handle)?.find(x=>x[5]<=f[0]&&f[0]<x[4]);
  if(!r){other++;continue}
  const scene=at(t/1000);
  // A source can prove a deliberate replacement on the final map. Retain
  // the original, independent checks on its incoming flight and unit ring.
  const replaced=rule?.project?.(d,model,f,t,scene);
  let flights=scene.flights;
  if(replaced===true)flights=beforeProjection(model,t,'all',scene);
  else if(replaced){
   packets??=importedPackets(model);
   assert.equal(packets.data.id,d.id,'player loaded a different replay');
   flights=importedTarget(packets,f,t,scene,rule.key,replaced);
  }
  const visible=flights.filter(q=>q.handle===f[9]&&q.from===f[0]&&q.cast===f[6]);
  assert.equal(visible.length,1,d.id+' flight '+f[9]+' at '+t);
  assert.equal(visible[0].targetHandle,handle);
  if(replaced)onReplacement?.(t,visible[0]);
  const selected=index.unitsAt(t,visible).filter(u=>u.targeted);
  if(r[4]<=t){assert.equal(selected.length,0);ended++;continue}
  assert.equal(selected.length,1);
  assert.equal(selected[0].handle,handle);
  if(rule?.counters)rule.selected(f,counters);
  if(f[5]===1)spells++;else attacks++;
 }
 Object.assign(index.p,JSON.parse(saved));
 return {spells,attacks,ended,other,...counters};
}
async function compare(d,index,file){
 let times=0,units=0,moving=0,missing=0,extra=0,identity=0,health=0,max=0,maxMoving=0,over=0,worst,errors=[];
 const note=(...info)=>{if(errors.length<6)errors.push(info)};
 const lines=readline.createInterface({input:file==='-'?process.stdin:fs.createReadStream(file),crlfDelay:Infinity});
 for await(const line of lines){
  const [clock,...rows]=line.split(' '),t=Number(clock);
  assert.ok(Number.isInteger(t)&&t>=0);
  const mapped=new Map(index.unitsAt(t).map(u=>[u.handle,u]));
  times++;
  for(const cell of rows){
   const [h,key,team,x,y,hp,total,changed,ancient]=cell.split(',');
   const u=mapped.get(+h);
   if(!u){missing++;note('missing',t,h,key);continue}
   mapped.delete(+h);units++;
   const kind=+team===4?(key==='npc_dota_roshan'?6:key==='npc_dota_miniboss'?7:+ancient?5:4):
    key.includes('siege')?3:key.includes('flagbearer')?2:key.includes('ranged')?1:0;
   if(u.key!==key||u.team!==+team||u.kind!==kind){identity++;note('identity',t,h,key,u.key,kind,u.kind)}
   const pct=Math.max(1,Math.min(100,Math.round(Math.fround(Math.fround(+hp*100)/+total))));
   if(u.hp!==pct){health++;note('health',t,h,key,pct,u.hp)}
   const dist=Math.hypot(+x-u.x,+y-u.y);
   if(dist>max){max=dist;worst=[t,+h,key,+x,+y,+u.x.toFixed(2),+u.y.toFixed(2)]}
   if(dist>8)over++;
   if(+changed){
    moving++;maxMoving=Math.max(maxMoving,dist);
    if(dist>8)note('moving',t,h,key,dist);
   }
  }
  extra+=mapped.size;
  if(mapped.size)note('extra',t,[...mapped.keys()].slice(0,5));
 }
 const result={times,units,moving,missing,extra,identity,health,max:+max.toFixed(3),maxMoving:+maxMoving.toFixed(3),over,worst};
 if(errors.length)console.error(d.id,JSON.stringify({result,errors}));
 assert.ok(times>=Math.floor(d.duration)-1&&units>0&&moving>0);
 assert.deepEqual([missing,extra,identity,health],[0,0,0,0]);
 assert.ok(maxMoving<=8);
 return result;
}
async function main(){
 if(process.argv[2]==='--observe-original'){
  return require('./battle-tests/original-units.cjs').recheck(process.argv.slice(3),checkTargets);
 }
 const [file,snapshots,boots]=process.argv.slice(2);
 const input=fs.readFileSync(file),d=JSON.parse(input),model=load(d);
 const proof=checkTracks(d,model);
 proof.build=d.mapBuild;proof.duration=d.duration;proof.size=input.length;
 proof.digest=require('node:crypto').createHash('sha256').update(input).digest('hex');
 proof.targets=checkTargets(d,model);
 for(const rule of reports)if(!rule.input)proof[rule.report]=rule.verify(d,model);
 if(snapshots)proof.raw=await compare(d,model.index,snapshots);
 if(boots)for(const rule of reports)if(rule.input)proof[rule.report]=rule.verify(d,model,boots);
 console.log('PASS',d.id,JSON.stringify(proof));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={checkTracks,compare,checkTargets,...checks};
