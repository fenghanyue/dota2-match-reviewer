// Match launches one-to-one with actual packets and active lane or jungle tracks.
// node scripts/test-battle-projectiles.cjs replay.json launches.log
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('packets'),rules=new Map(),effects=new Map(),watchers=[],finals=[];
for(const [id,rule] of registry.byId){
 assert.equal(registry.byKey.get(rule.key),id);
 rules.set(rule.key,rule);
 if(rule.watch)watchers.push(rule);
 if(rule.finish)finals.push(rule);
 if(rule.effect){
  if(!effects.has(rule.origin))effects.set(rule.origin,[]);
  effects.get(rule.origin).push(rule.effect);
 }
}
function effect(r){
 for(const read of effects.get(r.origin)||[]){
  const key=read(r);
  if(key)return key;
 }
}
function check(d,lines){
 const life=new Map();
 for(const track of d.creeps.tracks){
  if(!life.has(track[0]))life.set(track[0],[]);
  life.get(track[0]).push(track);
 }
 const member=(handle,t)=>life.get(handle)?.find(r=>r[5]<=t&&t<r[4]);
 // A projectile ID can be reused later in the match. Include both entity
 // handles with their serial numbers, speed, ability and attack flag.
 const signature=(id,from,to,ability,speed,type)=>[id,from,to,ability,speed,type].join('/');
 const ordered=[...rules.values()].filter(rule=>rule.damage).sort((a,b)=>a.rank-b.rank);
 const raw=new Map(),markers=new Map(),damage=Object.fromEntries(ordered.map(rule=>[rule.key,[0,0]])),resources={};
 const special={},counters={},outputs={},sessions=new Map();
 for(const rule of ordered)Object.assign(counters,rule.counters);
 for(const rule of rules.values())if(rule.initialize){
  const rows=rule.initialize();
  sessions.set(rule,rows);
  Object.assign(outputs,rows);
 }
 const stats={shots:0,spells:0,attacks:0,connections:0,removed:0,curves:0,...counters,endings:Array(7).fill(0),
  damage,resources,special,...outputs,errors:[],missing:[],maxTime:0,maxPosition:0};
 for(const s of lines.split('\n')){
  if(!s)continue;
  const fields=s.split(' ');
  if(fields[0]==='damage'){
   damage[fields[1]][+fields[2]]++;
   continue;
  }
  assert.equal(fields.length,12);
  const [tick,ms,id,from,to,ability,speed,type,x,y]=fields.map(Number),[origin,particle]=fields.slice(10);
  const key=signature(id,from,to,ability,speed,type);
  if(!raw.has(key))raw.set(key,[]);
  const r={tick,ms,from,to,id,type,speed,particle,ability,origin,x,y};
  for(const rule of watchers)rule.watch(r,sessions.get(rule));
  raw.get(key).push(r);
  if(!from&&!ability&&type===1&&origin==='position'&&particle==='-'){
   const idKey=tick+'/'+id;
   assert.ok(!markers.has(idKey),d.id+' duplicate movement packet '+idKey);
   markers.set(idKey,r);
  }
  const k=effect(r);
  if(k)rules.get(k).observe(d,r,special);
 }
 const b=d.battle;
 // A position message can track a charging hero or a tether pull. Keep
 // those messages in the denominator, separate from ranged projectiles.
 for(const segment of b.connections||[]){
  if(!segment[8])continue;
  const r=markers.get(segment[7]+'/'+segment[8]);
  assert.ok(r&&!r.used&&r.to===segment[3],d.id+' movement marker '+segment[8]);
  r.used=true;
  if(member(r.to,r.ms)){r.track=true;stats.connections++}
 }
 for(const f of b.flights){
  if(f[5]===2||f[0]>=f[1])continue;
  const track=member(f[8],f[0]);
  const k=b.names[f[2]],key=signature(f[9],f[7],f[8],f[16],f[12],f[5]);
  if(!track&&!rules.get(k)?.untracked)continue;
  if(f[12]===0&&f[17]===2){if(track)stats.curves++;continue}
  const rows=raw.get(key)||[];
  const choices=rows.filter(r=>!r.used&&Math.abs(r.ms-f[0])<=70);
  if(choices.length!==1){
   stats.errors.push([f[0],key,k,choices.length,rows[0]?.ms]);continue;
  }
  const [r]=choices;r.used=true;r.track=track;
  const rule=rules.get(k);
  rule?.paired?.(d,r,f,track,sessions.get(rule));
  const skill=effect(r);
  if(skill)rules.get(skill).pair(d,b,k,r,f,track,special);
  if(!track)continue;
  stats.maxTime=Math.max(stats.maxTime,Math.abs(r.ms-f[0]));
  stats.maxPosition=Math.max(stats.maxPosition,Math.hypot(r.x-f[10],r.y-f[11]));
  assert.ok(f[15]>=1&&f[15]<=5,d.id+' termination '+f[15]);
  stats.endings[f[15]]++;
  if(f[5]===0)stats.attacks++;else stats.spells++;
  if(track[4]<=Math.floor((f[0]+f[1])/2))stats.removed++;
  rules.get(k)?.tracked?.(stats,resources,r);
 }
 for(const rows of raw.values())for(const r of rows){
  if(r.used){if(r.track)stats.shots++;continue}
  const skill=effect(r);
  if(skill)special[skill].missing.push([r.tick,r.ms,r.id]);
  if(!member(r.to,r.ms))continue;
  stats.shots++;
  stats.missing.push([r.tick,r.ms,r.id,r.from,r.to,r.type,r.speed,r.particle]);
 }
 stats.maxPosition=+stats.maxPosition.toFixed(3);
 for(const rule of finals)rule.finish(d,sessions.get(rule));
 for(const [key,row] of Object.entries(special))rules.get(key).verify(row);
 assert.equal(stats.shots,stats.spells+stats.attacks+stats.connections+stats.missing.length);
 return stats;
}
if(require.main===module){
 const [file,source]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file));
 const result=check(d,fs.readFileSync(source,'utf8'));
 console.log('PASS',d.id,JSON.stringify(result));
}
module.exports={check};
