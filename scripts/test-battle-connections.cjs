// node scripts/test-battle-connections.cjs match.json modifiers.log launches.log
// Check independently observed modifier intervals, including a target switch
// while the old unit's vision modifier is still present in the table.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./battle-tests/player.cjs');
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('connection'),sources=new Map(),scenes=[];
for(const [id,rule] of registry.byId){
 assert.equal(registry.byKey.get(rule.key),id);
 assert.ok(!scenes[rule.rank]);
 sources.set(rule.key,rule);
 scenes[rule.rank]=rule.sample;
}
function check(d,log,packets,open=load){
 const b=d.battle,tracked=b.connections||[],states=[],began=new Map(),markers=new Map();
 for(const line of log.split('\n')){
  if(!line)continue;
  const f=line.split(' ');
  assert.equal(f.length,16);
  const [tick,ms,,,serial,parent,caster,ability,,,,,,x,y]=f.map(Number);
  const key=[f[3],serial,parent,caster,ability].join('/');
  if(f[2]==='start'){
   const s={key:f[3],tick,ms,serial,parent,caster,ability,unit:f[8],x,y,end:Infinity};
   assert.ok(!began.has(key),key);
   states.push(s);began.set(key,s);
  }else if(began.has(key)){
   Object.assign(began.get(key),{end:ms,endX:x,endY:y,endHealth:+f[11]});began.delete(key);
  }
 }
 for(const line of packets.split('\n')){
  if(!line.endsWith('position -'))continue;
  const [tick,ms,id,source,to,ability,speed,kind,x,y]=line.split(' ').map(Number);
  if(source||ability||kind!==1)continue;
  const key=tick+'/'+id;
  assert.ok(!markers.has(key));
  markers.set(key,{tick,ms,id,to,speed,x,y});
 }
 const {index,at,run}=open(d);
 run('BattleIndex').select(index.p,'skill','all');
 const stats={},used=new Set(),last=Math.round(d.duration*1000)+1;
 const key=c=>b.names[c[1]],current=(t,i,side)=>at(t/1000,side).connections.filter(q=>q.cast===i);
 const tracks=new Map();
 for(const u of d.creeps.tracks){
  if(!tracks.has(u[0]))tracks.set(u[0],[]);
  tracks.get(u[0]).push(u);
 }
 const {requireStep}=registry.bind({d,b,states,stats,tracked,tracks,markers,used,last,index,current});
 for(const [i,c] of b.casts.entries()){
  const k=key(c);
  if(sources.has(k))requireStep(k,'cast')(i,c);
 }
 assert.equal(Object.values(stats).reduce((n,r)=>n+r.segments,0),
  tracked.filter(r=>sources.has(key(b.casts[r[2]]))).length);
 return stats;
}

// Keep just the original motion samples around a single cast, with no
// scoreboard, chat, accounts or unrelated events.
const {cutPath}=require('./battle-tests/records.cjs');
function testScenes(folder){
 const fixture=path.join(__dirname,'fixtures/battle/connections.json');
 const samples=folder?scenes.map(r=>sources.get(r[1]).extract(folder,r)):JSON.parse(fs.readFileSync(fixture));
 assert.equal(samples.length,scenes.length);
 for(const [i,{replay:d,states,shots}] of samples.entries()){
  sources.get(scenes[i][1]).test(d,states,shots,check);
 }
 if(folder)fs.writeFileSync(fixture,'[\n'+samples.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n');
 console.log('PASS recorded charge switches, Life Break, Tether, filters and legacy playback');
}
if(require.main===module){
 const [file,mods,shots]=process.argv.slice(2);
 if(!file||file==='--extract')testScenes(mods);
 else{
  const d=JSON.parse(fs.readFileSync(file));
  console.log('PASS',d.id,JSON.stringify(check(d,fs.readFileSync(mods,'utf8'),fs.readFileSync(shots,'utf8'))));
 }
}
module.exports={check,scenes,cutPath};
